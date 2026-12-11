// src/shared/UI/HUD/EffectChip.ts
// One status-effect chip in the tray (docs/ui/hud.md §4.2): 32 × 32 chip art + tinted icon, drain line,
// stack count and seconds below, in a 32 × 47 grid cell. Appear / expire / pulse are single tweens.
import { Assets, UIImage } from "../Assets";
import { fixedImage, frame, make } from "../Builder";
import { Effects } from "../Effects";
import { fill, Strings } from "../Strings";
import { Ease, tween } from "../Theme";
import { hudText, secondsText, setText } from "./HudParts";
import { HudColors, HudText } from "./HudTheme";

export type EffectKind = "buff" | "debuff";
export type EffectIcon = "poison" | "burn" | "slow" | "weak" | "haste" | "shield";

const H = Assets.HUD;
const ICONS: Record<EffectIcon, UIImage> = {
	poison: H.EffectPoison,
	burn: H.EffectBurn,
	slow: H.EffectSlow,
	weak: H.EffectWeak,
	haste: H.EffectHaste,
	shield: H.EffectShield,
};
/** Unknown icon names fall back to the shield. */
export const iconFor = (icon: string): UIImage => ICONS[icon as EffectIcon] ?? H.EffectShield;
export const tintFor = (kind: EffectKind) => (kind === "buff" ? HudColors.Buff : HudColors.Debuff);

const CHIP = 32;
const DRAIN_W = 30;
/** .chip .n: right .18em, top .02em of its 8.68 px font, from the padding box (inside the 1 px line). */
const STACKS_RIGHT = 1 + 0.18 * 8.68;
const STACKS_TOP = 1 + 0.02 * 8.68;
/** .chip .s: top 100% of the padding box (just under the bottom line), 0.3em of its 9.24 px font wider each side. */
const SECONDS_TOP = CHIP - 1;
const SECONDS_OUT = 0.3 * 9.24 - 1;
const APPEAR = 0.18;
const EXPIRE = 0.2;
const PULSE = 0.4;

export class EffectChip {
	readonly cell: Frame;
	private readonly scale: UIScale;
	private readonly pulseImg: ImageLabel;
	private readonly drain: Frame;
	private readonly stacks: TextLabel;
	private readonly seconds: TextLabel;
	private readonly images: ImageLabel[];
	private readonly texts: TextLabel[];
	private drainTween?: Tween;

	constructor(tray: Frame, order: number, kind: EffectKind, icon: string) {
		const tint = tintFor(kind);
		this.cell = frame({ Name: "Chip", Size: UDim2.fromOffset(CHIP, 47), LayoutOrder: order, Parent: tray });
		// Inner box centred on the chip, so UIScale scales about the chip's centre.
		const box = frame({
			Name: "Box",
			AnchorPoint: new Vector2(0.5, 0.5),
			Position: UDim2.fromOffset(CHIP / 2, CHIP / 2),
			Size: UDim2.fromOffset(CHIP, CHIP),
			Parent: this.cell,
		});
		this.scale = make("UIScale", { Parent: box });
		const pad = H.Chip.pad ?? 0;
		const art = fixedImage(H.Chip, { Name: "Art", Position: UDim2.fromOffset(-pad, -pad), ZIndex: 1, Parent: box });
		const glyph = fixedImage(iconFor(icon), {
			Name: "Icon",
			AnchorPoint: new Vector2(0.5, 0.5),
			Position: UDim2.fromScale(0.5, 0.5),
			ImageColor3: tint,
			ZIndex: 2,
			Parent: box,
		});
		this.drain = make("Frame", {
			Name: "Drain",
			BackgroundColor3: tint,
			BorderSizePixel: 0,
			Position: UDim2.fromOffset(1, 30),
			Size: UDim2.fromOffset(DRAIN_W, 2),
			ZIndex: 3,
			Parent: box,
		});
		this.stacks = hudText(HudText.Stacks, {
			Name: "Stacks",
			AnchorPoint: new Vector2(1, 0),
			Position: UDim2.fromOffset(CHIP - STACKS_RIGHT, STACKS_TOP),
			Size: UDim2.fromOffset(CHIP - STACKS_RIGHT * 2, HudText.Stacks.box),
			TextXAlignment: Enum.TextXAlignment.Right,
			TextColor3: HudColors.ChipText,
			ZIndex: 4,
			Parent: box,
		});
		this.seconds = hudText(HudText.ChipSeconds, {
			Name: "Seconds",
			Position: UDim2.fromOffset(-SECONDS_OUT, SECONDS_TOP),
			Size: UDim2.fromOffset(CHIP + SECONDS_OUT * 2, HudText.ChipSeconds.box),
			TextColor3: HudColors.ChipSeconds,
			ZIndex: 4,
			Parent: box,
		});
		const pulsePad = H.ChipPulse.pad ?? 0;
		this.pulseImg = fixedImage(H.ChipPulse, {
			Name: "Pulse",
			Position: UDim2.fromOffset(-pulsePad, -pulsePad),
			ImageTransparency: 1,
			ZIndex: 5,
			Parent: box,
		});
		this.images = [art, glyph];
		this.texts = [this.stacks, this.seconds];
	}

	setStacks(n: number): void {
		setText(this.stacks, n > 1 ? fill(Strings.HUD.stacks, { n }) : "");
	}

	setSeconds(remaining: number): void {
		setText(this.seconds, secondsText(remaining, true));
	}

	/** Drain line 30 → 0 over the remaining time (restarted on refresh). */
	restartDrain(remaining: number): void {
		this.drainTween?.Cancel();
		this.drain.Size = UDim2.fromOffset(DRAIN_W, 2);
		this.drainTween = tween(this.drain, Ease.linear(math.max(remaining, 0)), { Size: UDim2.fromOffset(0, 2) });
	}

	pulse(): void {
		if (Effects.get() === "Off") return;
		this.pulseImg.ImageTransparency = 0;
		tween(this.pulseImg, Ease.quadOut(PULSE), { ImageTransparency: 1 });
	}

	/** Scale 0.6 → 1 (Full only) and fade in, 0.18 s Quint Out. */
	appear(): void {
		const info = Ease.quintOut(APPEAR);
		this.fade(1, 0, info);
		if (Effects.get() === "Full") {
			this.scale.Scale = 0.6;
			tween(this.scale, info, { Scale: 1 });
		}
	}

	/** Scale → 0.7 (Full only) and fade out, 0.2 s, then destroy. */
	expire(): void {
		this.drainTween?.Cancel();
		const info = Ease.quadOut(EXPIRE);
		if (Effects.get() === "Full") tween(this.scale, info, { Scale: 0.7 });
		this.fade(0, 1, info).Completed.Once(() => this.cell.Destroy());
	}

	private fade(from: number, to: number, info: TweenInfo): Tween {
		for (const i of this.images) i.ImageTransparency = from;
		for (const t of this.texts) t.TextTransparency = from;
		this.drain.BackgroundTransparency = from;
		for (const i of this.images) tween(i, info, { ImageTransparency: to });
		for (const t of this.texts) tween(t, info, { TextTransparency: to });
		return tween(this.drain, info, { BackgroundTransparency: to });
	}
}
