// src/shared/UI/Theme.ts
// Colours, fonts, text roles and tween timings for every System window. Spec: docs/ui/notification.md
import { TweenService } from "@rbxts/services";

export const Colors = {
	Text: Color3.fromHex("#EEFAFF"),
	Line: Color3.fromHex("#E1F5FF"),
	GlowCyan: Color3.fromHex("#5CC8FF"),
	FrameBlue: Color3.fromHex("#2D7DFF"),
	SlabRim: Color3.fromHex("#3F7DFF"),
	PanelGlass: Color3.fromHex("#03080F"),
	BackGlass: Color3.fromHex("#0A2E82"),
	Danger: Color3.fromHex("#FF3D5E"),
	Gain: Color3.fromHex("#3DFF7A"),
	FringeRed: Color3.fromHex("#FF325A"),
	FringeCyan: Color3.fromHex("#32E6FF"),
	Glyph: Color3.fromHex("#A8ECFF"),
	Readout: Color3.fromHex("#96D7FF"),
} as const;

/** Hex strings for RichText `<font color="...">`. */
export const Hex = {
	Danger: "#FF3D5E",
	Gain: "#3DFF7A",
	Glyph: "#A8ECFF",
} as const;

export interface StrokeStyle {
	readonly color: Color3;
	readonly thickness: number;
	readonly transparency: number;
}

export const Strokes = {
	Title: { color: Colors.GlowCyan, thickness: 1.5, transparency: 0.55 },
	Body: { color: Colors.GlowCyan, thickness: 1, transparency: 0.65 },
	Gain: { color: Colors.Gain, thickness: 1, transparency: 0.6 },
	Danger: { color: Colors.Danger, thickness: 1, transparency: 0.6 },
} as const satisfies Record<string, StrokeStyle>;

const MONTSERRAT = "rbxasset://fonts/families/Montserrat.json";

export function montserrat(weight: Enum.FontWeight, italic = false): Font {
	return new Font(MONTSERRAT, weight, italic ? Enum.FontStyle.Italic : Enum.FontStyle.Normal);
}

export interface TextRole {
	readonly font: Font;
	readonly size: number;
	/** TextLabel.LineHeight, tuned so the line pitch matches the mockup. */
	readonly lineHeight: number;
	readonly stroke: StrokeStyle;
}

const role = (weight: Enum.FontWeight, size: number, pitch: number, stroke: StrokeStyle, italic = false): TextRole => ({
	font: montserrat(weight, italic),
	size,
	lineHeight: pitch / size,
	stroke,
});

export const TextRoles = {
	Title: role(Enum.FontWeight.SemiBold, 22, 22, Strokes.Title),
	Body: role(Enum.FontWeight.Medium, 18, 35, Strokes.Body),
	BodyBold: role(Enum.FontWeight.Bold, 18, 35, Strokes.Body),
	Button: role(Enum.FontWeight.SemiBold, 20, 20, Strokes.Body),
	Small: role(Enum.FontWeight.Medium, 15, 28, Strokes.Body),
	Goal: role(Enum.FontWeight.Medium, 16, 31, Strokes.Body),
	GoalHeading: role(Enum.FontWeight.Bold, 20, 33, Strokes.Body),
	LevelUp: role(Enum.FontWeight.Bold, 25, 44, Strokes.Body, true),
	Badge: role(Enum.FontWeight.Medium, 14, 14, Strokes.Body),
} as const satisfies Record<string, TextRole>;

/** Decode scramble glyphs (Montserrat has no block or Greek glyphs). */
export const GLYPHS = "<>/\\|=+*#%01";

/** Seconds. Quart Out unless noted. */
export const Time = {
	barsDraw: 0.2,
	barsSplitAt: 0.17,
	barsSplit: 0.3,
	flickerAt: 0.33,
	flicker: 0.26,
	plainFade: 0.2,
	contentStart: 0.52,
	typeTick: 0.016,
	closeSplit: 0.19,
	closeBarsAt: 0.15,
	closeBars: 0.17,
	closeFade: 0.12,
	closeTotal: 0.33,
	autoCloseLevelUp: 2.6,
	autoCloseInfo: 3.2,
	nextInQueue: 0.09,
	hover: 0.12,
	press: 0.08,
	worldDim: 0.3,
	idleGlitchMin: 4.5,
	idleGlitchMax: 10.5,
	idleGlitchLenMin: 0.07,
	idleGlitchLenMax: 0.15,
	openGlitch: 0.045,
	openGlitchWindow: 0.62,
	mergeGlitch: 0.11,
	barPulsePeriod: 2.8,
	barPulseRun: 1.06,
	scanSweepPeriod: 4.2,
	idleBobPeriod: 8.2,
	penaltyFlash: 1,
	levelUpPop: 0.35,
	menuFold: 0.24,
} as const;

export const Ease = {
	out: (t: number) => new TweenInfo(t, Enum.EasingStyle.Quart, Enum.EasingDirection.Out),
	linear: (t: number) => new TweenInfo(t, Enum.EasingStyle.Linear),
	quadOut: (t: number) => new TweenInfo(t, Enum.EasingStyle.Quad, Enum.EasingDirection.Out),
	backOut: (t: number) => new TweenInfo(t, Enum.EasingStyle.Back, Enum.EasingDirection.Out),
} as const;

/** Create and play a tween. */
export function tween<T extends Instance>(
	inst: T,
	info: TweenInfo,
	props: Partial<ExtractMembers<T, Tweenable>>,
): Tween {
	const tw = TweenService.Create(inst, info, props);
	tw.Play();
	return tw;
}
