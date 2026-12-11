// src/shared/UI/HUD/Vitals.ts
// HP / MP bars, the level line and the EXP line on the screen edge. Spec: docs/ui/hud.md §2.1, §2.2, §3.
// Layers per bar, back to front: track art → fill glow → fill (Frame + UIGradient) → text.
import { formatNumber } from "shared/StatFormulas";
import { Assets, UIImage } from "../Assets";
import { frame, hSliceImage, HSlice, make } from "../Builder";
import { Effects } from "../Effects";
import { MenuDebug } from "../Menu/MenuDebug";
import { fill, Strings } from "../Strings";
import { Ease, tween } from "../Theme";
import { hudText, setText } from "./HudParts";
import { HudColors, HudText } from "./HudTheme";

const S = Strings.HUD;
const BAR_X = 206;
const BAR_W = 280;
const FILL_W = BAR_W - 2;
const TEXT_IN = 6;
const LOW = 0.3;
const FILL_TIME = 0.3;
const EXP_TIME = 0.4;
const PULSE = 0.5;
const GLOW_T = 0.4;
const LOW_GLOW_T = 0.3;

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
	private readonly glow: HSlice;
	private readonly glowPad: number;
	private readonly value: TextLabel;
	private low = false;
	private pulses: Tween[] = [];
	private fraction = -1;

	constructor(
		row: Frame,
		name: string,
		y: number,
		h: number,
		track: UIImage,
		glow: UIImage,
		private readonly colors: [Color3, Color3],
	) {
		const pad = track.pad ?? 0;
		const t = hSliceImage(track, {
			Name: `${name}Track`,
			Position: UDim2.fromOffset(BAR_X - pad, y - pad),
			Size: UDim2.fromOffset(BAR_W + pad * 2, track.px.Y / track.scale),
			ZIndex: 1,
			Parent: row,
		});
		this.glowPad = glow.pad ?? 0;
		this.glow = hSliceImage(glow, {
			Name: `${name}FillGlow`,
			Position: UDim2.fromOffset(BAR_X + 1 - this.glowPad, y + 1 - this.glowPad),
			ZIndex: 2,
			Parent: row,
		});
		tint(this.glow, HudColors.FillGlow, GLOW_T);
		this.gradient = make("UIGradient", { Color: gradient(colors[0], colors[1]) });
		this.fill = make(
			"Frame",
			{
				Name: `${name}Fill`,
				BackgroundColor3: HudColors.White,
				BorderSizePixel: 0,
				Position: UDim2.fromOffset(BAR_X + 1, y + 1),
				Size: UDim2.fromOffset(FILL_W, h - 2),
				ZIndex: 3,
				Parent: row,
			},
			[this.gradient],
		);
		const text = (role: typeof HudText.BarLabel, align: Enum.TextXAlignment, textName: string) =>
			hudText(role, {
				Name: textName,
				Position: UDim2.fromOffset(BAR_X + TEXT_IN, y),
				Size: UDim2.fromOffset(BAR_W - TEXT_IN * 2, h),
				TextXAlignment: align,
				TextColor3: HudColors.White,
				ZIndex: 4,
				Parent: row,
			});
		text(HudText.BarLabel, Enum.TextXAlignment.Left, `${name}Label`).Text = name === "HP" ? S.hp : S.mp;
		this.value = text(HudText.BarValue, Enum.TextXAlignment.Right, `${name}Value`);
		MenuDebug.box(`${name} track`, t.frame, row, [BAR_X - pad, y - pad, BAR_W + pad * 2, h + pad * 2]);
		MenuDebug.box(`${name} fill (full)`, this.fill, row, [BAR_X + 1, y + 1, FILL_W, h - 2]);
	}

	set(cur: number, max: number, lowCheck: boolean): void {
		const f = max > 0 ? math.clamp(cur / max, 0, 1) : 0;
		setText(this.value, fill(S.ratio, { a: formatNumber(math.floor(cur)), b: formatNumber(max) }));
		if (lowCheck) this.setLow(f < LOW);
		if (f === this.fraction) return;
		const first = this.fraction < 0;
		this.fraction = f;
		const w = FILL_W * f;
		const size = UDim2.fromOffset(w, this.fill.Size.Y.Offset);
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

	/** Low HP: red gradient + red glow, pulsing (Full effects only). */
	setLow(on: boolean, force = false): void {
		if (on === this.low && !force) return;
		this.low = on;
		for (const p of this.pulses) p.Cancel();
		this.pulses = [];
		this.gradient.Color = on ? gradient(HudColors.LowFrom, HudColors.LowTo) : gradient(this.colors[0], this.colors[1]);
		const glowT = on ? LOW_GLOW_T : GLOW_T;
		tint(this.glow, on ? HudColors.LowGlow : HudColors.FillGlow, glowT);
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
	private readonly level: TextLabel;
	private readonly title: TextLabel;
	private readonly expFill: Frame;
	private readonly expGlow: HSlice;
	private expFraction = -1;

	constructor(row: Frame, expLine: Frame) {
		const H = Assets.HUD;
		this.hp = new Bar(row, "HP", 148, 17, H.BarHP, H.FillGlowHP, [HudColors.HpFrom, HudColors.HpTo]);
		this.mp = new Bar(row, "MP", 170, 13, H.BarMP, H.FillGlowMP, [HudColors.MpFrom, HudColors.MpTo]);

		const line = frame({ Name: "LevelLine", Position: UDim2.fromOffset(BAR_X, 125), Size: UDim2.fromOffset(BAR_W, 18), Parent: row }, [
			make("UIListLayout", {
				FillDirection: Enum.FillDirection.Horizontal,
				Padding: new UDim(0, 7),
				VerticalAlignment: Enum.VerticalAlignment.Center,
				SortOrder: Enum.SortOrder.LayoutOrder,
			}),
		]);
		const part = (role: typeof HudText.Level, order: number, t: number) =>
			hudText(role, {
				AutomaticSize: Enum.AutomaticSize.X,
				Size: UDim2.fromOffset(0, 18),
				TextColor3: HudColors.Text,
				TextTransparency: t,
				LayoutOrder: order,
				Parent: line,
			});
		this.level = part(HudText.Level, 1, 0);
		this.title = part(HudText.LevelTitle, 2, 0.25);
		MenuDebug.box("level line", line, row, [BAR_X, 125, BAR_W, 18]);

		// EXP: 3 px track on the screen edge, green fill, glow behind it.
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

	setLevel(level: number, title: string): void {
		setText(this.level, fill(S.level, { n: level }));
		setText(this.title, title);
	}

	setExp(exp: number, expMax: number): void {
		const f = expMax > 0 ? math.clamp(exp / expMax, 0, 1) : 0;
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
