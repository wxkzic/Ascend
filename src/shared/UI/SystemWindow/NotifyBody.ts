// src/shared/UI/SystemWindow/NotifyBody.ts
// Body content per notification kind. Layout numbers: docs/ui/notification.md "Layout per kind".
import { Assets } from "../Assets";
import { esc, fixedImage, frame, make } from "../Builder";
import { Colors, Ease, Hex, Strokes, TextRole, TextRoles, Time, tween } from "../Theme";
import { RichLine } from "./RichLine";
import { boxBacking, label } from "./Text";
import type { ClassNotify, QuestNotify, RewardsNotify } from "./Types";
import type { NotificationState } from "./Types";

export interface BodyResult {
	/** Lines to type, in reading order. */
	readonly lines: RichLine[];
	/** Line holding "[timer]", if any. */
	readonly timer?: RichLine;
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
		const rich = new RichLine(l, text);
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
			isNew ? Strokes.Gain : role.stroke,
		);
		b.lines.push(new RichLine(l, `[${esc(text)}]`));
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
	b.line(TextRoles.GoalHeading, "<u>GOAL</u>");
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

function buildRewards(b: BodyBuilder, n: RewardsNotify) {
	for (const l of n.lines) b.line(TextRoles.Body, l);
	b.gap(17);
	const group = b.box(375);
	boxBacking(group);
	make("UIPadding", {
		PaddingTop: new UDim(0, 12),
		PaddingBottom: new UDim(0, 12),
		PaddingLeft: new UDim(0, 26),
		PaddingRight: new UDim(0, 26),
		Parent: group,
	});
	make("UIListLayout", { Padding: new UDim(0, 8), SortOrder: Enum.SortOrder.LayoutOrder, Parent: group });
	n.items.forEach((item, i) => {
		const row = frame({
			Size: UDim2.fromScale(1, 0),
			AutomaticSize: Enum.AutomaticSize.Y,
			LayoutOrder: i,
			ZIndex: 1,
			Parent: group,
		});
		boxBacking(row);
		make("UIPadding", {
			PaddingLeft: new UDim(0, 17),
			PaddingRight: new UDim(0, 17),
			PaddingTop: new UDim(0, 2),
			PaddingBottom: new UDim(0, 2),
			Parent: row,
		});
		b.line(TextRoles.Body, `${i + 1}. ${item}`, row, { TextXAlignment: Enum.TextXAlignment.Left, ZIndex: 2 });
	});
	b.gap(17);
	b.line(TextRoles.Body, n.ask);
}

/** Level-up lines: up to 4; from the 5th, line 4 ends with ×(count − 3). */
export function levelUpLines(count: number): string[] {
	const out: string[] = [];
	const k = math.min(count, 4);
	for (let i = 0; i < k; i++) out.push("<b><i>Leveled up!</i></b>");
	if (count > 4) out[3] += ` <font color="${Hex.Gain}">×${count - 3}</font>`;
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
		case "rewards":
			buildRewards(b, data);
			break;
		case "levelup":
			fillLevelUp(body, n.count, false);
			return { lines: [] };
		default:
			for (const l of data.lines) b.line(TextRoles.Body, l);
	}
	return { lines: b.lines, timer: b.lines.find((l) => l.hasTimer) };
}
