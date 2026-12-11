// src/shared/UI/Menu/Bar.ts
// Capsule bar: track image + gradient fill + glow. One Size tween per change (fill and glow share
// a holder). Spec: docs/ui/status.md section 2 "Capsule bars".
import { Assets, UIImage } from "../Assets";
import { frame, hSliceImage, make } from "../Builder";
import { Colors, Ease, Time, tween, VitalColors } from "../Theme";
import { MenuDebug } from "./MenuDebug";

export interface BarStyle {
	readonly track: UIImage;
	readonly glow: UIImage;
	/** Element (track) height: 14 or 10. */
	readonly height: number;
	readonly from: Color3;
	readonly to: Color3;
	readonly glowColor: Color3;
	readonly glowTransparency: number;
}

export const BarStyles = {
	HP: {
		track: Assets.Menu.BarTrack,
		glow: Assets.Menu.BarGlow,
		height: 14,
		// Mockup v0.17 .pill i: teal, glow 0 0 .6em rgba(40,220,200,.6).
		from: VitalColors.HpFrom,
		to: VitalColors.HpTo,
		glowColor: VitalColors.HpGlow,
		glowTransparency: 0.4,
	},
	MP: {
		track: Assets.Menu.BarTrack,
		glow: Assets.Menu.BarGlow,
		height: 14,
		// Mockup v0.17 .pill.mp i: royal blue, glow 0 0 .6em rgba(70,110,255,.6).
		from: VitalColors.MpFrom,
		to: VitalColors.MpTo,
		glowColor: VitalColors.MpGlow,
		glowTransparency: 0.4,
	},
	EXP: {
		track: Assets.Menu.BarTrackThin,
		glow: Assets.Menu.BarGlowThin,
		height: 10,
		from: VitalColors.ExpFrom,
		to: VitalColors.ExpTo,
		glowColor: Colors.Gain,
		glowTransparency: 0.3,
	},
} as const satisfies Record<string, BarStyle>;

/** The fill sits this far inside the track element on every side. */
const INSET = 3;

export class CapsuleBar {
	/** Element box (track width × height); position it in the parent. */
	readonly element: Frame;
	private readonly holder: Frame;
	private readonly glow: Frame;
	private readonly fillH: number;
	/** Glow caps need this much fill width, or the slice would overlap. */
	private readonly glowMin: number;
	private tw?: Tween;
	private fraction = -1;

	constructor(
		readonly name: string,
		readonly style: BarStyle,
		readonly width: number,
	) {
		const h = style.height;
		this.fillH = h - INSET * 2;
		this.element = frame({ Name: name, Size: UDim2.fromOffset(width, h) });

		const tp = style.track.pad ?? 12;
		const track = hSliceImage(style.track, {
			Name: "Track",
			Position: UDim2.fromOffset(-tp, -tp),
			Parent: this.element,
		});
		track.frame.Size = UDim2.fromOffset(width + tp * 2, style.track.px.Y / style.track.scale);
		for (const s of track.strips) MenuDebug.image(`${name}.Track.${s.Name}`, s, style.track);

		this.holder = frame({
			Name: "Fill",
			Position: UDim2.fromOffset(INSET, INSET),
			Size: UDim2.fromOffset(0, this.fillH),
			Visible: false,
			ZIndex: 2,
			Parent: this.element,
		});
		const gp = style.glow.pad ?? 14;
		const glow = hSliceImage(style.glow, { Name: "Glow", Position: UDim2.fromOffset(-gp, -gp), Parent: this.holder });
		glow.frame.Size = new UDim2(1, gp * 2, 0, style.glow.px.Y / style.glow.scale);
		for (const s of glow.strips) {
			s.ImageColor3 = style.glowColor;
			s.ImageTransparency = style.glowTransparency;
			s.ZIndex = 1;
			MenuDebug.image(`${name}.Glow.${s.Name}`, s, style.glow);
		}
		this.glow = glow.frame;
		const slice = style.glow.slice ?? new Rect(0, 0, style.glow.px.X, style.glow.px.Y);
		this.glowMin = (slice.Min.X + style.glow.px.X - slice.Max.X) / style.glow.scale - gp * 2;

		make(
			"Frame",
			{
				Name: "Gradient",
				BackgroundColor3: new Color3(1, 1, 1),
				BorderSizePixel: 0,
				Size: UDim2.fromScale(1, 1),
				ZIndex: 3,
				Parent: this.holder,
			},
			[
				make("UICorner", { CornerRadius: new UDim(1, 0) }),
				make("UIGradient", { Color: new ColorSequence(style.from, style.to) }),
			],
		);
	}

	/** Set the fill fraction (0–1). Tweens over 0.5 s unless `instant`. */
	set(fraction: number, instant = false): void {
		const f = math.clamp(fraction, 0, 1);
		if (f === this.fraction) return;
		this.fraction = f;
		this.tw?.Cancel();
		if (f <= 0) {
			this.holder.Visible = false;
			this.holder.Size = UDim2.fromOffset(0, this.fillH);
			return;
		}
		const w = math.max(this.fillH, math.round((this.width - INSET * 2) * f));
		const wasHidden = !this.holder.Visible;
		this.holder.Visible = true;
		// Below the glow's cap width the slice would fold over itself: no glow there.
		this.glow.Visible = w >= this.glowMin;
		const target = UDim2.fromOffset(w, this.fillH);
		if (instant) {
			this.holder.Size = target;
			return;
		}
		// Grows from its minimum (a dot) when it was empty.
		if (wasHidden) this.holder.Size = UDim2.fromOffset(this.fillH, this.fillH);
		this.tw = tween(this.holder, Ease.quadOut(Time.barFill), { Size: target });
	}
}
