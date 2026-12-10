// src/shared/UI/Status/StatusStats.ts
// Stats section (five rows with + / −, Available Stat Points) and the action bar.
// Positions: docs/ui/status.md section 3 "Stats section" / "Action bar".
import { Assets, UIImage } from "../Assets";
import { frame, make } from "../Builder";
import { fill, Strings } from "../Strings";
import { Colors, Glows, TextRole, TextRoles } from "../Theme";
import { StatKey } from "shared/StatFormulas";
import { menuButton, MenuButton, squareButton, SquareButton } from "../Menu/Buttons";
import { MenuDebug } from "../Menu/MenuDebug";
import { glyphIcon, menuText, MenuText, sectionBox, selectBacking } from "../Menu/Parts";
import type { StatusModel } from "./StatusModel";
import { glowNumber, text } from "./StatusTop";

const S = Strings.Status;
/** Stat points caption: gap below the number line and caption line pitch (CSS line-height 1.3 × 10.24). */
const AP_GAP = 6;
const AP_LINE = 13.3;

export const STAT_ICONS: Record<StatKey, UIImage> = {
	STR: Assets.Status.IconSTR,
	VIT: Assets.Status.IconVIT,
	AGI: Assets.Status.IconAGI,
	INT: Assets.Status.IconINT,
	PER: Assets.Status.IconPER,
};

/** Row order and grid cell: row 1 STR · VIT, row 2 AGI · INT, row 3 PER. */
const LAYOUT: [StatKey, number, number][] = [
	["STR", 17, 12],
	["VIT", 284, 12],
	["AGI", 17, 63],
	["INT", 284, 63],
	["PER", 17, 114],
];

export interface StatsActions {
	readonly select: (k: StatKey) => void;
	readonly add: (k: StatKey) => void;
	readonly remove: (k: StatKey) => void;
	readonly reset: () => void;
	readonly confirm: () => void;
	readonly resetAll: () => void;
}

interface Row {
	readonly selectImg: ImageLabel;
	readonly value: MenuText;
	readonly gear: MenuText;
	readonly pending: MenuText;
	readonly minus: SquareButton;
	readonly plus: SquareButton;
}

export class StatusStats {
	private readonly rows = new Map<StatKey, Row>();
	private readonly setAp: (t: string) => void;
	private readonly resetAllBtn: MenuButton;
	private readonly resetBtn: MenuButton;
	private readonly confirmBtn: MenuButton;
	private readonly note: MenuText;

	constructor(main: Frame, act: StatsActions) {
		const sec = sectionBox("Stats", { Position: UDim2.fromOffset(0, 194), Size: UDim2.fromOffset(672, 171), Parent: main });
		MenuDebug.box("stats", sec, main, [0, 194, 672, 171]);
		for (const [k, x, y] of LAYOUT) this.rows.set(k, this.row(sec, k, x, y, act));

		// Available Stat Points (mockup .apbox CSS line boxes): number 45, gap, two caption lines of 13.3, centred
		// in the 171 section. Gap = CSS .35em (3.6) + 2.4 so the caption clears the number (requested).
		const apY = (171 - (45 + AP_GAP + AP_LINE * 2)) / 2;
		this.setAp = glowNumber("ap", sec, TextRoles.ApNumber, [551, apY, 104, 45], new Vector2(80, 70), 0.6, false);
		// One label per line (centred under the number, tracked .06em like the mockup; wrapped text can't be tracked).
		S.availablePoints.forEach((line, i) =>
			text(TextRoles.ApCaption, sec, [551, apY + 45 + AP_GAP + i * AP_LINE, 104, AP_LINE], {}, `ap caption ${i + 1}`).setPlain(line),
		);

		const bar = frame({ Name: "ActionBar", Position: UDim2.fromOffset(0, 378), Size: UDim2.fromOffset(672, 38), Parent: main });
		MenuDebug.box("action bar", bar, main, [0, 378, 672, 38]);
		this.resetAllBtn = this.button(bar, "ResetAll", "danger", S.resetAll, [0, 2, 116, 34], () => act.resetAll(), true);
		this.resetBtn = this.button(bar, "Reset", "secondary", S.reset, [216, 0, 114, 38], () => act.reset(), false);
		this.confirmBtn = this.button(bar, "Confirm", "primary", S.confirm, [341, 0, 114, 38], () => act.confirm(), false);
		this.note = menuText(TextRoles.Note, {
			AnchorPoint: new Vector2(1, 0),
			Position: UDim2.fromOffset(672, 0),
			Size: UDim2.fromOffset(200, 38),
			TextXAlignment: Enum.TextXAlignment.Right,
			TextTransparency: 0.15,
			Parent: bar,
		});
	}

	private button(
		bar: Frame,
		name: string,
		kind: "primary" | "secondary" | "danger",
		label: string,
		box: [number, number, number, number],
		onClick: () => void,
		small: boolean,
	): MenuButton {
		const b = menuButton(name, kind, label, small ? TextRoles.DangerButton : TextRoles.MenuButton, new Vector2(box[2], box[3]), onClick);
		b.button.Position = UDim2.fromOffset(box[0], box[1]);
		b.button.Parent = bar;
		MenuDebug.box(name, b.button, bar, box);
		return b;
	}

	private row(sec: Frame, k: StatKey, x: number, y: number, act: StatsActions): Row {
		const row = frame({ Name: `Row_${k}`, Position: UDim2.fromOffset(x, y), Size: UDim2.fromOffset(248, 45), Parent: sec });
		MenuDebug.box(`row ${k}`, row, sec, [x, y, 248, 45]);
		const selectImg = selectBacking(row, `row ${k}`);

		const name = make("TextButton", {
			Name: "Name",
			BackgroundTransparency: 1,
			AutoButtonColor: false,
			Text: "",
			Position: UDim2.fromOffset(7, 3),
			Size: UDim2.fromOffset(163, 40),
			ZIndex: 2,
			Parent: row,
		});
		name.Activated.Connect(() => act.select(k));
		make("UIListLayout", {
			FillDirection: Enum.FillDirection.Horizontal,
			VerticalAlignment: Enum.VerticalAlignment.Center,
			Padding: new UDim(0, 8),
			SortOrder: Enum.SortOrder.LayoutOrder,
			Parent: name,
		});
		// Icon occupies its 22 px glyph box in the list; the art (34) overflows it, centred.
		const iconBox = frame({ Name: "Icon", Size: UDim2.fromOffset(22, 22), LayoutOrder: 1, Parent: name });
		const img = glyphIcon(STAT_ICONS[k], 22, { Position: UDim2.fromScale(0.5, 0.5), ZIndex: 2, Parent: iconBox });
		MenuDebug.image(`row ${k}.Icon`, img, STAT_ICONS[k]);
		const auto = (role: TextRole, order: number) =>
			menuText(role, {
				Size: UDim2.fromOffset(0, role.size),
				AutomaticSize: Enum.AutomaticSize.X,
				LayoutOrder: order,
				ZIndex: 2,
				Parent: name,
			});
		auto(TextRoles.StatKey, 2).setPlain(fill(S.statKey, { k }));
		const value = auto(TextRoles.StatValue, 3);
		const gear = auto(TextRoles.GearChip, 4);
		gear.setStyle(Colors.GainSoft, Glows.Green);
		const pending = auto(TextRoles.PendingChip, 5);
		pending.setStyle(Colors.Pending, Glows.Pending);

		const minus = squareButton("Minus", S.minus, () => act.remove(k));
		minus.button.Position = UDim2.fromOffset(175, 7);
		minus.button.Parent = row;
		const plus = squareButton("Plus", S.plus, () => act.add(k));
		plus.button.Position = UDim2.fromOffset(211, 7);
		plus.button.Parent = row;
		return { selectImg, value, gear, pending, minus, plus };
	}

	update(m: StatusModel): void {
		const s = m.snap;
		for (const [k, r] of this.rows) {
			r.selectImg.Visible = m.selected === k;
			r.value.setPlain(tostring(m.total(k)));
			const g = s.gear[k];
			r.gear.label.Visible = g > 0;
			r.gear.setPlain(fill(S.gearChip, { n: g }));
			const p = m.pending[k];
			r.pending.label.Visible = p > 0;
			r.pending.setPlain(fill(S.pendingChip, { n: p }));
			r.minus.setEnabled(m.canRemove(k));
			r.plus.setEnabled(m.canAdd());
		}
		const left = m.left();
		this.setAp(tostring(left));
		const ps = m.pendingSum();
		this.resetBtn.setEnabled(!m.waiting && ps > 0);
		this.confirmBtn.setEnabled(!m.waiting && ps > 0);
		this.resetAllBtn.setEnabled(!m.waiting && s.allocated > 0);
		const note =
			ps > 0
				? ps === 1
					? S.notePendingOne
					: fill(S.notePendingMany, { n: ps })
				: left > 0
					? left === 1
						? S.noteSpendOne
						: fill(S.noteSpendMany, { n: left })
					: S.noteNone;
		this.note.setPlain(note);
	}
}
