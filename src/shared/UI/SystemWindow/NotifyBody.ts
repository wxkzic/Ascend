// src/shared/UI/SystemWindow/NotifyBody.ts
// Body content per notification kind. Layout numbers: docs/ui/notification.md "Layout per kind".
import { Assets } from "../Assets";
import { esc, fixedImage, frame, make } from "../Builder";
import { Strings } from "../Strings";
import { Colors, Ease, glowText, Glows, TextRole, TextRoles, Time, tween } from "../Theme";
import { UILog } from "../Log";
import { RichLine } from "./RichLine";
import { Screen } from "./Screen";
import { boxBacking, label } from "./Text";
import type { ClassNotify, QuestNotify, RewardsNotify } from "./Types";
import type { NotificationState } from "./Types";

export interface BodyResult {
	/** Lines to type, in reading order. */
	readonly lines: RichLine[];
	/** Line holding "[timer]", if any. */
	readonly timer?: RichLine;
	/**
	 * Resize the body's own scrolling list (rewards) so the body fits `room` design px, given the body's
	 * current laid-out height. Returns the body height after the resize. Idempotent: grows back when room allows.
	 */
	readonly fitBody?: (room: number, bodyH: number) => number;
}

class BodyBuilder {
	private order = 0;
	readonly lines: RichLine[] = [];

	constructor(readonly body: Instance) {}

	next(): number {
		return ++this.order;
	}

	gap(h: number) {
		frame({ Size: new UDim2(1, 0, 0, h), LayoutOrder: this.next(), Parent: this.body });
	}

	/** Typed RichText line. */
	line(
		role: TextRole,
		text: string,
		parent: Instance = this.body,
		props: Partial<WritableInstanceProperties<TextLabel>> = {},
	) {
		const l = label(role, "", { LayoutOrder: this.next(), Parent: parent, ...props });
		const rich = new RichLine(l, text, role.glow);
		this.lines.push(rich);
		return rich;
	}

	/** Fixed-width centred box with a `.bx` backing. */
	box(width: number, props: Partial<WritableInstanceProperties<Frame>> = {}) {
		const f = frame({
			Size: UDim2.fromOffset(width, 0),
			AutomaticSize: Enum.AutomaticSize.Y,
			LayoutOrder: this.next(),
			Parent: this.body,
			...props,
		});
		return f;
	}
}

function buildClass(b: BodyBuilder, n: ClassNotify) {
	for (const l of n.lines) b.line(TextRoles.Body, l);
	b.gap(9);
	const field = (text: string, isNew: boolean) => {
		const f = b.box(303, { Size: UDim2.fromOffset(303, 40), AutomaticSize: Enum.AutomaticSize.None });
		boxBacking(f, isNew ? Assets.Notification.FieldNew : Assets.Shared.Box);
		const role = isNew ? TextRoles.BodyBold : TextRoles.Body;
		// New class: green word with its own green glow (mockup .fc), no blue base glow.
		const glow = isNew ? undefined : role.glow;
		const l = label(
			role,
			"",
			{
				Size: UDim2.fromScale(1, 1),
				AutomaticSize: Enum.AutomaticSize.None,
				LineHeight: 1,
				TextColor3: isNew ? Colors.Gain : Colors.Text,
				ZIndex: 2,
				Parent: f,
			},
			glow,
		);
		const shown = `[${esc(text)}]`;
		b.lines.push(new RichLine(l, isNew ? glowText(Glows.Green, shown) : shown, glow));
	};
	field(n.from, false);
	const chev = frame({ Size: UDim2.fromOffset(78, 34), LayoutOrder: b.next(), Parent: b.body });
	fixedImage(Assets.Notification.Chevron, {
		AnchorPoint: new Vector2(0.5, 0.5),
		Position: UDim2.fromScale(0.5, 0.5),
		Size: UDim2.fromOffset(78, 64),
		Parent: chev,
	});
	field(n.to, true);
}

function buildQuest(b: BodyBuilder, n: QuestNotify) {
	b.line(TextRoles.Small, n.sub);
	b.gap(10);
	b.line(TextRoles.GoalHeading, Strings.Quest.goalHeading);
	b.gap(4);
	for (const g of n.goals) {
		const row = b.box(289, { Size: UDim2.fromOffset(289, 31), AutomaticSize: Enum.AutomaticSize.None });
		const done = g.have >= g.need;
		b.line(TextRoles.Goal, esc(g.name), row, {
			Size: new UDim2(1, -108, 1, 0),
			AutomaticSize: Enum.AutomaticSize.None,
			TextXAlignment: Enum.TextXAlignment.Left,
			TextWrapped: false,
			TextTruncate: Enum.TextTruncate.AtEnd,
			LineHeight: 1,
		});
		b.line(TextRoles.Goal, `[${g.have}/${g.need}]`, row, {
			AnchorPoint: new Vector2(1, 0),
			Position: new UDim2(1, -31, 0, 0),
			Size: UDim2.fromOffset(72, 31),
			AutomaticSize: Enum.AutomaticSize.None,
			TextXAlignment: Enum.TextXAlignment.Right,
			TextWrapped: false,
			LineHeight: 1,
		});
		const slot = frame({
			AnchorPoint: new Vector2(1, 0.5),
			Position: UDim2.fromScale(1, 0.5),
			Size: UDim2.fromOffset(18, 18),
			Parent: row,
		});
		const icon = done ? Assets.Notification.IconCheck : Assets.Notification.IconBox;
		const size = done ? 26 : 21;
		fixedImage(icon, {
			AnchorPoint: new Vector2(0.5, 0.5),
			Position: UDim2.fromScale(0.5, 0.5),
			Size: UDim2.fromOffset(size, size),
			Parent: slot,
		});
	}
	if (n.warn !== undefined) {
		b.gap(17);
		b.line(TextRoles.Small, n.warn);
	}
}

// Rewards list (mockup .grp / .row, 18 px em): group 375 wide, padding 12 / 26, rows 8 apart with 8 inside the
// padding, row padding 2 / 17. Rows are one Body line (pitch 35) tall. Height fits the rows up to REWARD_MAX_ROWS,
// then the list scrolls. When the window would be taller than the screen allows, the list shows fewer whole
// rows (down to REWARD_MIN_ROWS) so the lines above and below stay visible and only the list scrolls.
// No AutomaticSize and no UIListLayout next to a `.bx` backing: the layout would treat the backing as a row
// and the backing's size feeds back into the auto height.
const REWARD_W = 375;
const REWARD_PAD_X = 26;
const REWARD_PAD_Y = 12 + 8;
const REWARD_ROW_H = 35 + 2 * 2;
const REWARD_GAP = 8;
const REWARD_MAX_ROWS = 5;
const REWARD_MIN_ROWS = 2;

const rewardListH = (rows: number) =>
	REWARD_PAD_Y * 2 + rows * REWARD_ROW_H + math.max(rows - 1, 0) * REWARD_GAP;

function buildRewards(b: BodyBuilder, n: RewardsNotify): BodyResult["fitBody"] {
	for (const l of n.lines) b.line(TextRoles.Body, l);
	b.gap(17);
	const count = n.items.size();
	const group = b.box(REWARD_W, { Name: "Rewards", AutomaticSize: Enum.AutomaticSize.None });
	boxBacking(group);
	// Full group size so row backings (pad 24) aren't clipped at the sides; the padding insets the rows.
	const list = make("ScrollingFrame", {
		Name: "List",
		BackgroundTransparency: 1,
		BorderSizePixel: 0,
		Size: UDim2.fromScale(1, 1),
		CanvasSize: UDim2.fromOffset(0, rewardListH(count)),
		ScrollingDirection: Enum.ScrollingDirection.Y,
		ScrollBarImageColor3: Colors.GlowCyan,
		ScrollBarImageTransparency: 0.6,
		ZIndex: 1,
		Parent: group,
	});
	let shown = -1;
	const show = (rows: number) => {
		if (rows === shown) return;
		shown = rows;
		const scrolls = count > rows;
		group.Size = UDim2.fromOffset(REWARD_W, rewardListH(rows));
		list.ScrollingEnabled = scrolls;
		list.ScrollBarThickness = scrolls ? 4 : 0;
		if (!scrolls) list.CanvasPosition = Vector2.zero;
		UILog.debug(`rewards: showing ${rows} of ${count} rows${scrolls ? " (list scrolls)" : ""}`);
	};
	const most = math.min(count, REWARD_MAX_ROWS);
	show(most);
	make("UIPadding", {
		PaddingTop: new UDim(0, REWARD_PAD_Y),
		PaddingBottom: new UDim(0, REWARD_PAD_Y),
		PaddingLeft: new UDim(0, REWARD_PAD_X),
		PaddingRight: new UDim(0, REWARD_PAD_X),
		Parent: list,
	});
	make("UIListLayout", { Padding: new UDim(0, REWARD_GAP), SortOrder: Enum.SortOrder.LayoutOrder, Parent: list });
	const rows: Frame[] = [];
	n.items.forEach((item, i) => {
		const row = frame({
			Name: `Row${i + 1}`,
			Size: new UDim2(1, 0, 0, REWARD_ROW_H),
			LayoutOrder: i,
			ZIndex: 1,
			Parent: list,
		});
		boxBacking(row);
		b.line(TextRoles.Body, `${i + 1}. ${item}`, row, {
			Position: UDim2.fromOffset(17, 2),
			Size: new UDim2(1, -34, 1, -4),
			AutomaticSize: Enum.AutomaticSize.None,
			TextXAlignment: Enum.TextXAlignment.Left,
			TextWrapped: false,
			TextTruncate: Enum.TextTruncate.AtEnd,
			ZIndex: 2,
		});
		rows.push(row);
	});
	b.gap(17);
	b.line(TextRoles.Body, n.ask);
	if (UILog.isDebug()) task.delay(0.8, () => logRewards(group, list, rows));

	const fewest = math.min(REWARD_MIN_ROWS, most);
	return (room, bodyH) => {
		// Everything in the body except the list, from the same laid-out state as bodyH.
		const other = bodyH - group.AbsoluteSize.Y / Screen.scale();
		let visible = most;
		while (visible > fewest && other + rewardListH(visible) > room) visible--;
		show(visible);
		return other + rewardListH(visible);
	};
}

/** Debug: live boxes of the rewards list in design px, centre offset against the body. */
function logRewards(group: Frame, list: ScrollingFrame, rows: Frame[]) {
	const body = group.Parent;
	if (!body || !body.IsA("GuiObject")) return;
	const k = Screen.scale();
	const f1 = (v: number) => string.format("%.1f", v / k);
	const centre = (g: GuiObject) => g.AbsolutePosition.X + g.AbsoluteSize.X / 2;
	UILog.debug(
		`rewards: group ${f1(group.AbsoluteSize.X)}x${f1(group.AbsoluteSize.Y)} centre offset ${f1(centre(group) - centre(body))} px · ${rows.size()} rows · canvas ${f1(list.AbsoluteCanvasSize.Y)} · scrolls ${list.ScrollingEnabled}`,
	);
	for (const r of rows) {
		UILog.debug(
			`  ${r.Name}: y ${f1(r.AbsolutePosition.Y - group.AbsolutePosition.Y)} ${f1(r.AbsoluteSize.X)}x${f1(r.AbsoluteSize.Y)} centre offset ${f1(centre(r) - centre(body))} px`,
		);
	}
}

/** Level-up lines: up to 4; from the 5th, line 4 ends with ×(count − 3). */
export function levelUpLines(count: number): string[] {
	const out: string[] = [];
	const k = math.min(count, 4);
	for (let i = 0; i < k; i++) out.push(Strings.LevelUp.line);
	if (count > 4) out[3] += ` ${glowText(Glows.Green, `×${count - 3}`)}`;
	return out;
}

/** Fill the level-up body; `pop` animates the newest line (scale 1.3 → 1, Back Out). */
export function fillLevelUp(body: Instance, count: number, pop: boolean): void {
	for (const c of body.GetChildren()) if (c.IsA("GuiObject")) c.Destroy();
	const lines = levelUpLines(count);
	lines.forEach((text, i) => {
		const l = label(TextRoles.LevelUp, text, { LayoutOrder: i, Parent: body });
		if (pop && i === lines.size() - 1) {
			const s = make("UIScale", { Scale: 1.3, Parent: l });
			l.TextTransparency = 1;
			tween(s, Ease.backOut(Time.levelUpPop), { Scale: 1 });
			tween(l, Ease.out(Time.levelUpPop), { TextTransparency: 0 });
		}
	});
}

export function buildBody(body: Instance, n: NotificationState): BodyResult {
	for (const c of body.GetChildren()) if (c.IsA("GuiObject")) c.Destroy();
	const b = new BodyBuilder(body);
	const data = n.data;
	switch (data.kind) {
		case "class":
			buildClass(b, data);
			break;
		case "quest":
			buildQuest(b, data);
			break;
		case "rewards": {
			const fitBody = buildRewards(b, data);
			return { lines: b.lines, timer: b.lines.find((l) => l.hasTimer), fitBody };
		}
		case "levelup":
			fillLevelUp(body, n.count, false);
			return { lines: [] };
		default:
			for (const l of data.lines) b.line(TextRoles.Body, l);
	}
	return { lines: b.lines, timer: b.lines.find((l) => l.hasTimer) };
}
