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

/**
 * Text glow, faking the mockup's blurred text-shadow (Roblox text has no blur): a stroke in the glow
 * colour, mostly transparent. Plain labels get it as a UIStroke; RichText labels get it as a rich-text
 * <stroke> around the whole text, so a coloured word's own <stroke> (glowText) replaces it and coloured
 * words never get the blue glow.
 */
export interface TextGlow {
	readonly color: Color3;
	readonly thickness: number;
	readonly transparency: number;
}

export const Glows = {
	/** Mockup .tt: 0 0 .22em rgba(150,225,255,1), 0 0 .7em rgba(40,140,255,.85), 0 0 1.6em rgba(40,120,255,.45). */
	Title: { color: Colors.GlowCyan, thickness: 1, transparency: 0.82 },
	/** Mockup .bd/.sb: 0 0 .22em rgba(130,215,255,.95), 0 0 .75em rgba(40,140,255,.6). */
	Body: { color: Colors.GlowCyan, thickness: 1, transparency: 0.9 },
	/** textGlowRed. Mockup .fc --c:#FF3D5E: 0 0 .35em c@85%, 0 0 1em c@45%. */
	Red: { color: Colors.Danger, thickness: 2, transparency: 0.75 },
	/** textGlowGreen. Mockup .fc --c:#3DFF7A: 0 0 .35em c@85%, 0 0 1em c@45%. */
	Green: { color: Colors.Gain, thickness: 2, transparency: 0.75 },
} as const satisfies Record<string, TextGlow>;

/** Rich-text stroke tag for a glow around `text` (no colour change). */
export function strokeTag(g: TextGlow, text: string): string {
	return `<stroke color="#${g.color.ToHex()}" joins="round" thickness="${g.thickness}" transparency="${g.transparency}">${text}</stroke>`;
}

/** A word in the glow's colour with a same-colour glow: strokeTag inside <font color>. */
export function glowText(g: TextGlow, text: string): string {
	return `<font color="#${g.color.ToHex()}">${strokeTag(g, text)}</font>`;
}

const MONTSERRAT = "rbxasset://fonts/families/Montserrat.json";

export function montserrat(weight: Enum.FontWeight, italic = false): Font {
	return new Font(MONTSERRAT, weight, italic ? Enum.FontStyle.Italic : Enum.FontStyle.Normal);
}

export interface TextRole {
	readonly font: Font;
	readonly size: number;
	/** TextLabel.LineHeight, tuned so the line pitch matches the mockup. */
	readonly lineHeight: number;
	readonly glow: TextGlow;
}

const role = (weight: Enum.FontWeight, size: number, pitch: number, glow: TextGlow, italic = false): TextRole => ({
	font: montserrat(weight, italic),
	size,
	lineHeight: pitch / size,
	glow,
});

export const TextRoles = {
	Title: role(Enum.FontWeight.SemiBold, 22, 22, Glows.Title),
	Body: role(Enum.FontWeight.Medium, 18, 35, Glows.Body),
	BodyBold: role(Enum.FontWeight.Bold, 18, 35, Glows.Body),
	Button: role(Enum.FontWeight.SemiBold, 20, 20, Glows.Body),
	Small: role(Enum.FontWeight.Medium, 15, 28, Glows.Body),
	Goal: role(Enum.FontWeight.Medium, 16, 31, Glows.Body),
	GoalHeading: role(Enum.FontWeight.Bold, 20, 33, Glows.Body),
	LevelUp: role(Enum.FontWeight.Bold, 25, 44, Glows.Body, true),
	Badge: role(Enum.FontWeight.Medium, 14, 14, Glows.Body),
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
