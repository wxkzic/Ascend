// src/shared/UI/Status/StatusSide.ts
// Status side column: DETAILS (derived values with ▲ previews while points are pending) and the
// selected stat's card. Positions: docs/ui/status.md section 3 "Side column".
import { fill, Strings } from "../Strings";
import { Colors, Glows, strokeTag, TextRoles } from "../Theme";
import { Derived, formatNumber } from "shared/StatFormulas";
import { MenuDebug } from "../Menu/MenuDebug";
import { DetailCard, heading, menuText, MenuText, sectionBox } from "../Menu/Parts";
import type { StatusModel } from "./StatusModel";
import { STAT_ICONS } from "./StatusStats";

const S = Strings.Status;
const R = S.detailRows;
const PITCH = 22.5;
/** ▲ preview at 0.85 × the 13 px value text. */
const PREVIEW_SIZE = math.round(TextRoles.DetailValue.size * 0.85);

type DetailKey = Exclude<keyof Derived, "pdr" | "mdr">;
const ROWS: [DetailKey, string, string][] = [
	["maxHp", R.maxHp, ""],
	["maxMp", R.maxMp, ""],
	["attack", R.attack, ""],
	["defence", R.defence, ""],
	["crit", R.crit, "%"],
	["attackSpeed", R.attackSpeed, "%"],
	["mpRegen", R.mpRegen, "/s"],
];

function preview(diff: number): string {
	const t = fill(S.detailUp, { n: formatNumber(diff) });
	return ` <font size="${PREVIEW_SIZE}" color="#${Colors.GainSoft.ToHex()}">${strokeTag(Glows.Green, t)}</font>`;
}

export class StatusSide {
	private readonly values = new Map<DetailKey, MenuText>();
	private readonly damage: MenuText;
	private readonly card: DetailCard;

	constructor(side: ScrollingFrame) {
		const details = sectionBox("Details", { Size: UDim2.fromOffset(260, 222), LayoutOrder: 1, Parent: side });
		MenuDebug.box("details", details, side, [2, 2, 260, 222]);
		heading(S.details, { Position: UDim2.fromOffset(15, 11), Size: UDim2.fromOffset(229, 18), Parent: details });

		const row = (i: number, label: string) => {
			const y = math.round(34 + i * PITCH);
			menuText(TextRoles.Detail, {
				Position: UDim2.fromOffset(15, y),
				Size: UDim2.fromOffset(229, 20),
				TextXAlignment: Enum.TextXAlignment.Left,
				TextTransparency: 0.15,
				Parent: details,
			}).setPlain(label);
			return menuText(TextRoles.DetailValue, {
				Position: UDim2.fromOffset(15, y),
				Size: UDim2.fromOffset(229, 20),
				TextXAlignment: Enum.TextXAlignment.Right,
				RichText: true,
				Parent: details,
			});
		};
		ROWS.forEach(([key, label], i) => this.values.set(key, row(i, label)));
		this.damage = row(ROWS.size(), R.damageTaken);
		MenuDebug.box("details list", this.damage.label, details, [15, math.round(34 + 7 * PITCH), 229, 20]);

		this.card = new DetailCard("StatCard", new Vector2(260, 123), 35);
		this.card.box.LayoutOrder = 2;
		this.card.box.Parent = side;
		MenuDebug.box("stat card", this.card.box, side, [2, 234, 260, 123]);
		MenuDebug.image("StatCard.Icon", this.card.icon, STAT_ICONS.STR);
	}

	update(m: StatusModel): void {
		const now = m.derived(false);
		const after = m.derived(true);
		for (const [key, , suffix] of ROWS) {
			const a = now[key];
			const b = after[key];
			const diff = math.round((b - a) * 10) / 10;
			this.values.get(key)!.set(`${formatNumber(a)}${suffix}${diff !== 0 ? preview(diff) : ""}`);
		}
		this.damage.setPlain(fill(S.damageTaken, { a: formatNumber(now.pdr), b: formatNumber(now.mdr) }));

		const k = m.selected;
		const info = S.stats[k];
		this.card.setIcon(STAT_ICONS[k]);
		this.card.name.setPlain(info.name);
		const gear = m.snap.gear[k];
		const pending = m.pending[k];
		this.card.setMeta([
			fill(S.metaBase, { n: m.snap.base[k] }),
			gear > 0 ? fill(S.metaGear, { n: gear }) : "",
			pending > 0 ? fill(S.metaPending, { n: pending }) : "",
		]);
		this.card.description.setPlain(info.desc);
	}
}
