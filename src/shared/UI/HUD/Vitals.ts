// src/shared/UI/HUD/Vitals.ts
// HP and MP bars side by side at the bottom centre, and the EXP line on the screen edge.
// Spec: docs/ui/hud.md §2.1, §2.2, §3.1 (mockup v0.17 .hbar).
// Layers per bar, back to front: track art → glass → fill glow → fill (Frame + UIGradient, highlight, shade) → text.
import { formatNumber } from "shared/StatFormulas";
import { Assets } from "../Assets";
import { hSliceImage, HSlice, make } from "../Builder";
import { Effects } from "../Effects";
import { MenuDebug } from "../Menu/MenuDebug";
import { fill, Strings } from "../Strings";
import { Ease, tween, VitalColors } from "../Theme";
import { hudText, setText } from "./HudParts";
import { HudColors, HudText } from "./HudTheme";

const S = Strings.HUD;
/** Bar boxes in Row (spec §2.1): HP x 423, MP x 643, both y 166, 214 × 17. */
const HP_X = 423;
const MP_X = 643;
const BAR_Y = 166;
const BAR_W = 214;
const BAR_H = 17;
const FILL_W = BAR_W - 2;
const FILL_H = BAR_H - 2;
/** .hbar span: padding 0 .5em of its 9.8 px font, inside the 1 px line → 5.9 from the track edge. */
const TEXT_IN = 1 + 0.5 * 9.8;
const LOW = 0.3;
const FILL_TIME = 0.3;
const EXP_TIME = 0.4;
const PULSE = 0.5;
const LOW_GLOW_T = 0.3;
/** Glass in HUD_BarHP.png: (3, 11, 26) at alpha 158/255. A Frame on top brings the track to TrackAlpha. */
const ART_GLASS_ALPHA = 158 / 255;
const GLASS_T = (1 - VitalColors.TrackAlpha) / (1 - ART_GLASS_ALPHA);

interface BarColors {
	readonly from: Color3;
	readonly to: Color3;
	readonly glow: Color3;
	/** Glow ImageTransparency (1 − the box-shadow alpha). */
	readonly glowT: number;
	/** Top 1 px highlight BackgroundTransparency. */
	readonly highlightT: number;
}

/** Mockup v0.17 .hbar i / .hbar.mp i. */
const HP_COLORS: BarColors = { from: VitalColors.HpFrom, to: VitalColors.HpTo, glow: VitalColors.HpGlow, glowT: 0.6, highlightT: 0.65 };
const MP_COLORS: BarColors = { from: VitalColors.MpFrom, to: VitalColors.MpTo, glow: VitalColors.MpGlow, glowT: 0.55, highlightT: 0.7 };
const SHADE_T = 0.8;

/** Tint every strip of a horizontal slice. */
function tint(hs: HSlice, color: Color3, transparency: number) {
	for (const s of hs.strips) {
		s.ImageColor3 = color;
		s.ImageTransparency = transparency;
	}
}

const gradient = (a: Color3, b: Color3) => new ColorSequence(a, b);

class Bar {
	private readonly fill: Frame;
	private readonly gradient: UIGradient;
	private readonly inset: Frame[];
	private readonly glow: HSlice;
	private readonly glowPad: number;
	private readonly value: TextLabel;
	private low = false;
	private pulses: Tween[] = [];
	private fraction = -1;

	constructor(
		row: Frame,
		name: "HP" | "MP",
		x: number,
		private readonly colors: BarColors,
	) {
		const H = Assets.HUD;
		// Both bars use the 17 px HP art now (same height); BarMP / FillGlowMP stay for the phone layout.
		const track = H.BarHP;
		const pad = track.pad ?? 0;
		const t = hSliceImage(track, {
			Name: `${name}Track`,
			Position: UDim2.fromOffset(x - pad, BAR_Y - pad),
			Size: UDim2.fromOffset(BAR_W + pad * 2, track.px.Y / track.scale),
			ZIndex: 1,
			Parent: row,
		});
		make("Frame", {
			Name: `${name}Glass`,
			BackgroundColor3: VitalColors.Track,
			BackgroundTransparency: GLASS_T,
			BorderSizePixel: 0,
			Position: UDim2.fromOffset(x + 1, BAR_Y + 1),
			Size: UDim2.fromOffset(FILL_W, FILL_H),
			ZIndex: 2,
			Parent: row,
		});
		const glow = H.FillGlowHP;
		this.glowPad = glow.pad ?? 0;
		this.glow = hSliceImage(glow, {
			Name: `${name}FillGlow`,
			Position: UDim2.fromOffset(x + 1 - this.glowPad, BAR_Y + 1 - this.glowPad),
			ZIndex: 3,
			Parent: row,
		});
		this.gradient = make("UIGradient", { Color: gradient(colors.from, colors.to) });
		const highlight = make("Frame", {
			Name: "Highlight",
			BackgroundColor3: VitalColors.Highlight,
			BackgroundTransparency: colors.highlightT,
			BorderSizePixel: 0,
			Size: new UDim2(1, 0, 0, 1),
		});
		const shade = make("Frame", {
			Name: "Shade",
			AnchorPoint: new Vector2(0, 1),
			Position: UDim2.fromScale(0, 1),
			BackgroundColor3: VitalColors.Shade,
			BackgroundTransparency: SHADE_T,
			BorderSizePixel: 0,
			Size: new UDim2(1, 0, 0, 2),
		});
		this.inset = [highlight, shade];
		this.fill = make(
			"Frame",
			{
				Name: `${name}Fill`,
				BackgroundColor3: HudColors.White,
				BorderSizePixel: 0,
				Position: UDim2.fromOffset(x + 1, BAR_Y + 1),
				Size: UDim2.fromOffset(FILL_W, FILL_H),
				ZIndex: 4,
				Parent: row,
			},
			[this.gradient, highlight, shade],
		);
		const text = (role: typeof HudText.BarLabel, align: Enum.TextXAlignment, textName: string) =>
			hudText(role, {
				Name: textName,
				Position: UDim2.fromOffset(x + TEXT_IN, BAR_Y),
				Size: UDim2.fromOffset(BAR_W - TEXT_IN * 2, BAR_H),
				TextXAlignment: align,
				TextColor3: HudColors.White,
				ZIndex: 5,
				Parent: row,
			});
		const label = text(HudText.BarLabel, Enum.TextXAlignment.Left, `${name}Label`);
		label.Text = name === "HP" ? S.hp : S.mp;
		this.value = text(HudText.BarValue, Enum.TextXAlignment.Right, `${name}Value`);
		const textBox = [x + TEXT_IN, BAR_Y - HudText.BarLabel.raise, BAR_W - TEXT_IN * 2, BAR_H] as const;
		MenuDebug.box(`${name} text (inset ${TEXT_IN}, raised ${string.format("%.2f", HudText.BarLabel.raise)})`, label, row, textBox);
		this.setLow(false, true);
		MenuDebug.box(`${name} track`, t.frame, row, [x - pad, BAR_Y - pad, BAR_W + pad * 2, BAR_H + pad * 2]);
		MenuDebug.box(`${name} fill (full)`, this.fill, row, [x + 1, BAR_Y + 1, FILL_W, FILL_H]);
	}

	set(cur: number, max: number, lowCheck: boolean): void {
		const f = max > 0 ? math.clamp(cur / max, 0, 1) : 0;
		setText(this.value, fill(S.ratio, { a: formatNumber(math.floor(cur)), b: formatNumber(max) }));
		if (lowCheck) this.setLow(f < LOW);
		if (f === this.fraction) return;
		const first = this.fraction < 0;
		this.fraction = f;
		const w = FILL_W * f;
		const size = UDim2.fromOffset(w, FILL_H);
		// Caps of the glow art are 20 px each: never draw it narrower than both caps.
		const glowSize = UDim2.fromOffset(math.max(w + this.glowPad * 2, 40), this.glow.frame.Size.Y.Offset);
		this.fill.Visible = f > 0;
		this.glow.frame.Visible = f > 0;
		if (first) {
			this.fill.Size = size;
			this.glow.frame.Size = glowSize;
			return;
		}
		tween(this.fill, Ease.quadOut(FILL_TIME), { Size: size });
		tween(this.glow.frame, Ease.quadOut(FILL_TIME), { Size: glowSize });
	}

	/** Low HP: red gradient + red glow, no highlight / shade, pulsing (Full effects only). */
	setLow(on: boolean, force = false): void {
		if (on === this.low && !force) return;
		this.low = on;
		for (const p of this.pulses) p.Cancel();
		this.pulses = [];
		const c = this.colors;
		this.gradient.Color = on ? gradient(VitalColors.LowFrom, VitalColors.LowTo) : gradient(c.from, c.to);
		const glowT = on ? LOW_GLOW_T : c.glowT;
		tint(this.glow, on ? VitalColors.LowGlow : c.glow, glowT);
		for (const f of this.inset) f.Visible = !on;
		this.fill.BackgroundTransparency = 0;
		if (!on || Effects.get() !== "Full") return;
		// Mockup `lowp`: opacity 1 ↔ .6 on the fill and its glow. One looping tween per instance.
		this.pulses.push(tween(this.fill, Ease.sinePingPong(PULSE), { BackgroundTransparency: 0.4 }));
		for (const s of this.glow.strips)
			this.pulses.push(tween(s, Ease.sinePingPong(PULSE), { ImageTransparency: 1 - (1 - glowT) * 0.6 }));
	}

	refreshEffects(): void {
		this.setLow(this.low, true);
	}
}

export class Vitals {
	private readonly hp: Bar;
	private readonly mp: Bar;
	private readonly expFill: Frame;
	private readonly expGlow: HSlice;
	private expFraction = -1;

	constructor(row: Frame, expLine: Frame) {
		this.hp = new Bar(row, "HP", HP_X, HP_COLORS);
		this.mp = new Bar(row, "MP", MP_X, MP_COLORS);

		// EXP: 3 px track on the screen edge, green fill, glow behind it.
		const H = Assets.HUD;
		this.expGlow = hSliceImage(H.ExpGlow, {
			Name: "ExpGlow",
			Position: UDim2.fromOffset(-(H.ExpGlow.pad ?? 0), -(H.ExpGlow.pad ?? 0)),
			ZIndex: 1,
			Visible: false,
			Parent: expLine,
		});
		tint(this.expGlow, HudColors.Exp, 0);
		this.expFill = make("Frame", {
			Name: "ExpFill",
			BackgroundColor3: HudColors.Exp,
			BorderSizePixel: 0,
			Size: UDim2.fromScale(0, 1),
			ZIndex: 2,
			Visible: false,
			Parent: expLine,
		});
		Effects.onChanged(() => this.hp.refreshEffects());
	}

	setVitals(hp: number, hpMax: number, mp: number, mpMax: number): void {
		this.hp.set(hp, hpMax, true);
		this.mp.set(mp, mpMax, false);
	}

	/** EXP line fraction (0–1). */
	setExp(f: number): void {
		if (f === this.expFraction) return;
		const first = this.expFraction < 0;
		this.expFraction = f;
		const pad = Assets.HUD.ExpGlow.pad ?? 0;
		const size = UDim2.fromScale(f, 1);
		const glowSize = new UDim2(f, pad * 2, 0, this.expGlow.frame.Size.Y.Offset);
		this.expFill.Visible = f > 0;
		this.expGlow.frame.Visible = f > 0;
		if (first) {
			this.expFill.Size = size;
			this.expGlow.frame.Size = glowSize;
			return;
		}
		tween(this.expFill, Ease.quadOut(EXP_TIME), { Size: size });
		tween(this.expGlow.frame, Ease.quadOut(EXP_TIME), { Size: glowSize });
	}
}
