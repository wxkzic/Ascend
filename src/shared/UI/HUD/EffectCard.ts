// src/shared/UI/HUD/EffectCard.ts
// Short System card when an effect lands (docs/ui/hud.md §5.3). The CanvasGroup is only for its fade;
// it is the card box grown by the frame art's pad 12 so the glow isn't clipped. Open: a clipping holder
// widens from the centre while the group fades in. Close: fade out and 8 px up, then destroy.
import { TextService } from "@rbxts/services";
import { Assets } from "../Assets";
import { frame, make, sliceImage } from "../Builder";
import { Effects } from "../Effects";
import { fill, Strings } from "../Strings";
import { Ease, tween } from "../Theme";
import { hudText, secondsText, setText } from "./HudParts";
import { HudColors, HudText } from "./HudTheme";
import type { EffectKind } from "./EffectChip";

export const CARD_W = 291;
const PAD = Assets.HUD.CardFrame.pad ?? 12;
const INNER_X = 13;
const INNER_W = 265;
const BAR_Y = 37;
const BAR_H = 33;
const BAR_TEXT_IN = 14;
const DESC_Y = 74;
const LINE = 17;
const BOTTOM = 10;
const OPEN = 0.22;
const CLOSE = 0.22;
const DIM_TIME = 0.3;

const linesCache = new Map<string, number>();

/** Wrapped description lines at the card's width (TextService, cached; yields the first time). */
export function descriptionLines(text: string): number {
	if (text === "") return 0;
	const cached = linesCache.get(text);
	if (cached !== undefined) return cached;
	const role = HudText.CardDesc;
	const params = new Instance("GetTextBoundsParams");
	params.Text = text;
	params.Font = role.font;
	params.Size = role.size;
	params.Width = INNER_W;
	const [ok, bounds] = pcall(() => TextService.GetTextBoundsAsync(params));
	const lines = ok ? math.max(1, math.round(bounds.Y / role.size)) : 1;
	linesCache.set(text, lines);
	return lines;
}

export interface CardSpec {
	readonly kind: EffectKind;
	readonly name: string;
	readonly level: string;
	readonly desc: string;
	readonly lines: number;
}

export class EffectCard {
	readonly item: Frame;
	closing = false;
	private readonly holder: Frame;
	private readonly group: CanvasGroup;
	private readonly seconds: TextLabel;
	private readonly nameLabel: TextLabel;
	private readonly drain: Frame;
	private drainTween?: Tween;

	constructor(column: Frame, order: number, private readonly spec: CardSpec) {
		const S = Strings.HUD;
		const h = spec.lines > 0 ? DESC_Y + LINE * spec.lines + BOTTOM : BAR_Y + BAR_H + BOTTOM;
		const outer = new Vector2(CARD_W + PAD * 2, h + PAD * 2);
		this.item = frame({ Name: "EffectCard", Size: UDim2.fromOffset(CARD_W, h), LayoutOrder: order, Parent: column });
		this.holder = frame({
			Name: "Holder",
			ClipsDescendants: true,
			AnchorPoint: new Vector2(0.5, 0.5),
			Position: UDim2.fromScale(0.5, 0.5),
			Size: UDim2.fromOffset(outer.X, outer.Y),
			Parent: this.item,
		});
		this.group = make("CanvasGroup", {
			Name: "Card",
			BackgroundTransparency: 1,
			BorderSizePixel: 0,
			AnchorPoint: new Vector2(0.5, 0.5),
			Position: UDim2.fromScale(0.5, 0.5),
			Size: UDim2.fromOffset(outer.X, outer.Y),
			GroupTransparency: 1,
			Parent: this.holder,
		});
		// Card-box coordinates inside the group start at (PAD, PAD).
		const at = (x: number, y: number) => UDim2.fromOffset(PAD + x, PAD + y);
		make(
			"Frame",
			{
				Name: "Fill",
				BackgroundColor3: HudColors.White,
				BorderSizePixel: 0,
				Position: at(1, 1),
				Size: UDim2.fromOffset(CARD_W - 2, h - 2),
				ZIndex: 1,
				Parent: this.group,
			},
			[
				make("UIGradient", {
					Rotation: 90,
					Color: new ColorSequence(HudColors.CardFillTop, HudColors.CardFillBottom),
					Transparency: new NumberSequence(0.4, 0.34),
				}),
			],
		);
		sliceImage(Assets.HUD.CardFrame, { Name: "Frame", Size: UDim2.fromOffset(outer.X, outer.Y), ZIndex: 2, Parent: this.group });

		const text = (role: typeof HudText.CardLabel, props: Partial<WritableInstanceProperties<TextLabel>>) =>
			hudText(role, { TextColor3: HudColors.CardText, ZIndex: 4, Parent: this.group, ...props });
		text(HudText.CardLabel, {
			Name: "Label",
			Position: at(INNER_X, 9),
			Size: UDim2.fromOffset(INNER_W, 24),
			TextXAlignment: Enum.TextXAlignment.Left,
			TextYAlignment: Enum.TextYAlignment.Bottom,
			Text: spec.kind === "buff" ? S.buff : S.debuff,
		});
		this.seconds = text(HudText.CardSeconds, {
			Name: "Seconds",
			Position: at(INNER_X, 9),
			Size: UDim2.fromOffset(INNER_W, 24),
			TextXAlignment: Enum.TextXAlignment.Right,
			TextYAlignment: Enum.TextYAlignment.Bottom,
			TextTransparency: 0.2,
		});

		const bar = make("Frame", {
			Name: "Bar",
			BackgroundColor3: HudColors.CardBar,
			BackgroundTransparency: 0.83,
			BorderSizePixel: 0,
			ClipsDescendants: true,
			Position: at(INNER_X, BAR_Y),
			Size: UDim2.fromOffset(INNER_W, BAR_H),
			ZIndex: 3,
			Parent: this.group,
		});
		const buff = spec.kind === "buff";
		this.drain = make("Frame", {
			Name: "Drain",
			BackgroundColor3: buff ? HudColors.CardDrainBuff : HudColors.CardDrainDebuff,
			BackgroundTransparency: buff ? 0.8 : 0.7,
			BorderSizePixel: 0,
			Size: UDim2.fromScale(1, 1),
			ZIndex: 3,
			Parent: bar,
		});
		const barText = (align: Enum.TextXAlignment, name: string, value: string) =>
			text(HudText.CardBar, {
				Name: name,
				Position: at(INNER_X + BAR_TEXT_IN, BAR_Y),
				Size: UDim2.fromOffset(INNER_W - BAR_TEXT_IN * 2, BAR_H),
				TextXAlignment: align,
				TextTruncate: Enum.TextTruncate.AtEnd,
				Text: value,
			});
		this.nameLabel = barText(Enum.TextXAlignment.Left, "Name", spec.name);
		barText(Enum.TextXAlignment.Right, "Level", spec.level);
		if (spec.lines > 0)
			text(HudText.CardDesc, {
				Name: "Description",
				Position: at(INNER_X, DESC_Y),
				Size: UDim2.fromOffset(INNER_W, LINE * spec.lines),
				TextWrapped: true,
				TextXAlignment: Enum.TextXAlignment.Left,
				TextColor3: HudColors.CardDesc,
				Text: spec.desc,
			});
	}

	setStacks(n: number): void {
		const suffix = n > 1 ? fill(Strings.HUD.stacksAfterName, { n }) : "";
		setText(this.nameLabel, this.spec.name + suffix);
	}

	setSeconds(remaining: number): void {
		setText(this.seconds, secondsText(remaining, false));
	}

	/** Light-bar drain 1 → 0 over the remaining time (restarted on refresh). */
	restartDrain(remaining: number): void {
		this.drainTween?.Cancel();
		this.drain.Size = UDim2.fromScale(1, 1);
		this.drainTween = tween(this.drain, Ease.linear(math.max(remaining, 0)), { Size: UDim2.fromScale(0, 1) });
	}

	/** Widen from the centre (Full) while fading 0.7 → `rest`, 0.22 s Quint Out. */
	open(rest: number): void {
		const info = Ease.quintOut(OPEN);
		this.group.GroupTransparency = 0.7;
		tween(this.group, info, { GroupTransparency: rest });
		if (Effects.get() !== "Full") return;
		const full = this.holder.Size;
		this.holder.Size = UDim2.fromOffset(0, full.Y.Offset);
		tween(this.holder, info, { Size: full });
	}

	/** Dim target changed (HUD dimmed: 0.45). */
	setRest(rest: number): void {
		if (!this.closing) tween(this.group, Ease.quadOut(DIM_TIME), { GroupTransparency: rest });
	}

	/** Fade out and 8 px up, 0.22 s Quad In, then destroy. */
	close(): void {
		if (this.closing) return;
		this.closing = true;
		this.drainTween?.Cancel();
		const info = Ease.quadIn(CLOSE);
		tween(this.holder, info, { Position: new UDim2(0.5, 0, 0.5, -8) });
		tween(this.group, info, { GroupTransparency: 1 }).Completed.Once(() => this.item.Destroy());
	}
}
