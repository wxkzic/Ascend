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
	// Menu windows (docs/ui/status.md)
	GainSoft: Color3.fromHex("#5DFF8F"),
	Pending: Color3.fromHex("#FFE08A"),
	DangerSoft: Color3.fromHex("#FF7D96"),
	Detail: Color3.fromHex("#D6EFFF"),
	TabText: Color3.fromHex("#CFEAFF"),
	White: Color3.fromHex("#FFFFFF"),
	SquareBg: Color3.fromHex("#02060C"),
	SquareHover: Color3.fromHex("#46AAFF"),
	// Crisp `.bx` boxes drawn with UIStroke (close button, Reset all stats). Mockup .bx / .rall.
	/** `.bx` corner marks (::after): #CFEFFF at 55 %. */
	Bracket: Color3.fromHex("#CFEFFF"),
	/** `.bx` background gradient, top (rgba(40,100,170,.16)) → bottom (rgba(2,6,12,.5)). */
	BoxFillTop: Color3.fromRGB(40, 100, 170),
	BoxFillBottom: Color3.fromRGB(2, 6, 12),
	/** `.rall` border: rgba(255,140,160,.55). */
	DangerLine: Color3.fromHex("#FF8CA0"),
} as const;

/**
 * HP / MP / EXP bar colours, shared by the combat HUD bars (hud.md §3.1) and the Status window's capsule
 * bars (status.md §2). Mockup v0.17 `.hbar` / `.pill`: teal HP, royal-blue MP, no fade to white, each glow
 * in its own colour. Transparencies stay with each bar (the HUD and the Status glows differ).
 */
export const VitalColors = {
	HpFrom: Color3.fromHex("#0FAE9F"),
	HpTo: Color3.fromHex("#38DCC8"),
	HpGlow: Color3.fromRGB(40, 220, 200),
	MpFrom: Color3.fromHex("#2B4FE0"),
	MpTo: Color3.fromHex("#5B7FFF"),
	MpGlow: Color3.fromRGB(70, 110, 255),
	/** Low HP (< 30 %): stays red and pulsing. */
	LowFrom: Color3.fromHex("#FF3D5E"),
	LowTo: Color3.fromHex("#FF9FB0"),
	LowGlow: Color3.fromHex("#FF3D5E"),
	ExpFrom: Color3.fromHex("#3DFF7A"),
	ExpTo: Color3.fromHex("#C9FFD9"),
	/** HUD dark track rgba(2,7,18,.86). */
	Track: Color3.fromRGB(2, 7, 18),
	TrackAlpha: 0.86,
	/** Fill top highlight (inset 0 1px 0 white) and bottom shade (inset 0 -2px 0 black). */
	Highlight: Color3.fromRGB(255, 255, 255),
	Shade: Color3.fromRGB(0, 0, 0),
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
	/** Pending stat points (menu). */
	Pending: { color: Color3.fromHex("#FFC850"), thickness: 1, transparency: 0.5 },
	/** HUD identity block level (mockup .hid .lv text-shadow): UIStroke #5CC8FF, 1 px, 0.7. */
	HudLevel: { color: Colors.GlowCyan, thickness: 1, transparency: 0.7 },
	/** HUD bar text: black UIStroke 0.5. */
	HudBar: { color: Color3.fromHex("#000000"), thickness: 1, transparency: 0.5 },
	/** HUD cooldown seconds: black UIStroke 0.4. */
	HudCooldown: { color: Color3.fromHex("#000000"), thickness: 1, transparency: 0.4 },
	/** HUD effect card text: UIStroke #82D7FF, 1 px, 0.75. */
	HudCard: { color: Color3.fromHex("#82D7FF"), thickness: 1, transparency: 0.75 },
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
	/** CSS letter-spacing in em, applied by MenuText.setPlain with thin / hair spaces (single-line text only). */
	readonly tracking?: number;
}

/**
 * Roblox sizes text by its LINE (TextSize = ascent + descent), CSS by its em. Montserrat's line is
 * 1.219 em (hhea 968 + 251 per 1000, Roblox's own font files), so TextSize 12 draws ~9.8 px glyphs
 * where CSS 12px draws 12 px. Menu roles take the mockup's CSS px and multiply by this, so glyphs and
 * text widths match the mockup. Verified in-game by checkTextScale() (Text.ts) on join.
 */
export const LINE_PER_EM = 1.219;
/** Smallest TextSize a menu label may use: ~9.8 px glyphs at 720p, ~14.8 px at 1080p (UIScale 1.5). */
export const MIN_TEXT_SIZE = 12;

/**
 * Montserrat draws low in Roblox: measured against the mockup (docs/ui/ref/hud-game.png, status-game.png),
 * text in a centred box lands ~1.5-2 design px below where CSS puts it. The offset is about the same at every
 * size (12 px labels and the Status window's 58 px level number sit equally low), so it is one fixed amount,
 * not a fraction of the em. Every System window, menu and HUD label is drawn this many design px higher than
 * its box (SystemWindow/Text.raiseText, HUD/HudParts.hudText).
 */
export const MONTSERRAT_RAISE = 1.5;

/** TextSize for a mockup CSS font-size in px (never below MIN_TEXT_SIZE). */
export const cssTextSize = (px: number) => math.max(MIN_TEXT_SIZE, math.round(px * LINE_PER_EM));

/**
 * Menu role from the mockup (docs/ui/mockup.html at the PC menu font, 16 px): CSS font-size `px`,
 * CSS line pitch `pitchPx` (default: one line, LineHeight 1), CSS letter-spacing `tracking` em.
 * Weight = the CSS font-weight (Montserrat 400 Regular · 500 Medium · 600 SemiBold · 700 Bold), except
 * the values marked "Bold (CSS 600)": the mockup's text-shadow thickens 600 so it reads as bold.
 *
 * Vertical centring: Montserrat's line box is ascent 0.968 + descent 0.251 em (Roblox's font files) and the
 * cap / digit / "×" ink is centred in it to within 0.0085 em, as in CSS. In-game the ink still lands a fixed
 * ~1.5 design px low at every size; MONTSERRAT_RAISE corrects that for every label (see below).
 */
const cssRole = (weight: Enum.FontWeight, px: number, opts: { pitchPx?: number; tracking?: number; glow?: TextGlow } = {}): TextRole => {
	const size = cssTextSize(px);
	return {
		font: montserrat(weight),
		size,
		lineHeight: opts.pitchPx !== undefined ? opts.pitchPx / size : 1,
		glow: opts.glow ?? Glows.Body,
		tracking: opts.tracking,
	};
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
	// ===== Menu windows: mockup CSS px (PC menu font 16 px) → TextSize via cssRole. docs/ui/status.md "Text". =====
	MenuTitle: cssRole(Enum.FontWeight.SemiBold, 20, { glow: Glows.Title }),
	Tab: cssRole(Enum.FontWeight.SemiBold, 12.48, { tracking: 0.12 }),
	/** Section heading (.h3): Bold (CSS 600), .16em. */
	Heading: cssRole(Enum.FontWeight.Bold, 12, { tracking: 0.16 }),
	LevelLabel: cssRole(Enum.FontWeight.SemiBold, 12.48, { tracking: 0.32 }),
	LevelNumber: cssRole(Enum.FontWeight.SemiBold, 57.6),
	FieldLabel: cssRole(Enum.FontWeight.Regular, 11.2, { tracking: 0.14 }),
	/** Job / title value: Bold (CSS 600). */
	FieldValue: cssRole(Enum.FontWeight.Bold, 16.8),
	ExpRow: cssRole(Enum.FontWeight.Regular, 11.52, { tracking: 0.1 }),
	VitalLabel: cssRole(Enum.FontWeight.SemiBold, 12.16, { tracking: 0.1 }),
	VitalValue: cssRole(Enum.FontWeight.Regular, 11.52),
	FatigueLabel: cssRole(Enum.FontWeight.Regular, 9.22, { tracking: 0.12 }),
	FatigueValue: cssRole(Enum.FontWeight.Bold, 16),
	StatKey: cssRole(Enum.FontWeight.SemiBold, 14.08, { tracking: 0.08 }),
	/** Stat value: Bold (CSS 600). */
	StatValue: cssRole(Enum.FontWeight.Bold, 20.8),
	GearChip: cssRole(Enum.FontWeight.Regular, 11.52),
	PendingChip: cssRole(Enum.FontWeight.Regular, 12.48),
	SquareButton: cssRole(Enum.FontWeight.Bold, 16),
	ApNumber: cssRole(Enum.FontWeight.SemiBold, 44.8),
	/** Two single lines (tracked), pitch 13.3. */
	ApCaption: cssRole(Enum.FontWeight.Regular, 10.24, { tracking: 0.06 }),
	DangerButton: cssRole(Enum.FontWeight.SemiBold, 12.48),
	MenuButton: cssRole(Enum.FontWeight.SemiBold, 15.2),
	Note: cssRole(Enum.FontWeight.Regular, 12.16),
	Detail: cssRole(Enum.FontWeight.Regular, 13.12),
	/** DETAILS value: Bold (CSS 600). */
	DetailValue: cssRole(Enum.FontWeight.Bold, 13.12),
	/** Detail card name: Bold (CSS 600). */
	CardName: cssRole(Enum.FontWeight.Bold, 16),
	CardMeta: cssRole(Enum.FontWeight.Regular, 11.84),
	CardDesc: cssRole(Enum.FontWeight.Regular, 12.8, { pitchPx: 19.2 }),
	/**
	 * Close button "×" glyph (crisp at any UIScale, unlike a scaled PNG). Mockup: SVG X 12/24 of a ~21 px icon
	 * box, stroke 1.6/24 → ink ~11.4 px, stroke ~1.4 px. Montserrat "×" ink is 0.347 em wide, so 40 (32.8 px em)
	 * → ~11.4 px; Light (stem ~46/1000) → ~1.5 px stroke.
	 */
	CloseGlyph: { font: montserrat(Enum.FontWeight.Light), size: 40, lineHeight: 1, glow: Glows.Body },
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
	/** Menu capsule bar fill (Quad Out). */
	barFill: 0.5,
} as const;

export const Ease = {
	out: (t: number) => new TweenInfo(t, Enum.EasingStyle.Quart, Enum.EasingDirection.Out),
	linear: (t: number) => new TweenInfo(t, Enum.EasingStyle.Linear),
	quadOut: (t: number) => new TweenInfo(t, Enum.EasingStyle.Quad, Enum.EasingDirection.Out),
	backOut: (t: number) => new TweenInfo(t, Enum.EasingStyle.Back, Enum.EasingDirection.Out),
	quadIn: (t: number) => new TweenInfo(t, Enum.EasingStyle.Quad, Enum.EasingDirection.In),
	quintOut: (t: number) => new TweenInfo(t, Enum.EasingStyle.Quint, Enum.EasingDirection.Out),
	/** Endless yo-yo (low-HP pulse). */
	sinePingPong: (t: number) => new TweenInfo(t, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, -1, true),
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
