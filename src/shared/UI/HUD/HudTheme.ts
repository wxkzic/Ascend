// src/shared/UI/HUD/HudTheme.ts
// Combat HUD colours and text styles (docs/ui/hud.md), next to Theme.ts so Theme stays under ~300 lines.
// Glows (HudLevel / HudBar / HudCooldown / HudCard) and eases live in Theme with the others.
import { Glows, LINE_PER_EM, montserrat, TextGlow } from "../Theme";

/** Combat HUD (docs/ui/hud.md). */
export const HudColors = {
	Text: Color3.fromHex("#EEFAFF"),
	SlotText: Color3.fromHex("#DFF4FF"),
	ChipText: Color3.fromHex("#F2FBFF"),
	ChipSeconds: Color3.fromHex("#CFEAFF"),
	CardText: Color3.fromHex("#F2FBFF"),
	CardDesc: Color3.fromHex("#D6EFFF"),
	White: Color3.fromHex("#FFFFFF"),
	Black: Color3.fromHex("#000000"),
	// HP / MP / low-HP bar colours: Theme.VitalColors (shared with the Status window).
	/** Identity block EXP % (mockup .xpt). */
	ExpText: Color3.fromHex("#8DFFB4"),
	/** Class badge (mockup .cls): glass, line, glow, placeholder mark. */
	BadgeFill: Color3.fromRGB(4, 12, 26),
	BadgeLine: Color3.fromRGB(225, 245, 255),
	BadgeGlow: Color3.fromRGB(90, 190, 255),
	BadgeMarkFill: Color3.fromRGB(110, 195, 255),
	BadgeMarkLine: Color3.fromRGB(160, 220, 255),
	ExpTrack: Color3.fromRGB(200, 235, 255),
	Exp: Color3.fromHex("#3DFF7A"),
	CooldownShade: Color3.fromRGB(0, 6, 16),
	Debuff: Color3.fromHex("#FFB3C1"),
	Buff: Color3.fromHex("#9FFFCB"),
	CardFillTop: Color3.fromRGB(24, 60, 110),
	CardFillBottom: Color3.fromRGB(8, 20, 44),
	CardBar: Color3.fromRGB(215, 242, 255),
	CardDrainDebuff: Color3.fromRGB(255, 95, 125),
	CardDrainBuff: Color3.fromRGB(90, 255, 160),
} as const;

/**
 * One factor for the whole HUD: design px = the mockup's CSS px (HUD font 14 px, stage 1280 × 720), and the
 * one UIScale (max(0.75, min(w/1280, h/720)), 1.5 at 1920 × 1080) takes design px to screen px. Text uses the
 * same rule through Montserrat's line height: TextSize = CSS px × 1.219 (rounded: TextSize is whole), with
 * NO minimum, so 8 px keys stay 8 px keys (the menus' floor of 12 made them up to 21 % too big).
 */
export const hudTextSize = (px: number) => math.round(px * LINE_PER_EM);

/**
 * Montserrat sits low in Roblox: measured in-game (docs/ui/ref/hud-game.png against hud-mockup.png, HP bar,
 * slot names, keys, identity block), the ink lands ~0.14 em below where CSS puts it in the same line box.
 * That is Montserrat's Windows ascent (1.109 em) against the 0.968 em layout ascent. Every HUD label is
 * drawn this many em higher than its CSS box (hudText). Same font in the Status window: same offset, not
 * applied there yet.
 */
export const MONTSERRAT_RAISE_EM = 0.141;

/** A HUD text style from the mockup's CSS: size, weight, CSS line box, letter-spacing and glow. */
export interface HudTextRole {
	readonly font: Font;
	/** TextSize (hudTextSize of the CSS px). */
	readonly size: number;
	/** TextLabel.LineHeight (1, or the CSS pitch for wrapped text). */
	readonly lineHeight: number;
	/** The CSS line box height in design px (px × CSS line-height): the label's box height. */
	readonly box: number;
	/** Design px to draw the label above its CSS box (MONTSERRAT_RAISE_EM of the drawn em). */
	readonly raise: number;
	/** CSS letter-spacing in em. Below half a hair space (0.05 em) Roblox can't draw it; see hud.md §8. */
	readonly tracking?: number;
	readonly glow?: TextGlow;
}

interface RoleOpts {
	readonly glow?: TextGlow;
	/** CSS line-height (default 1.55, the page's). */
	readonly cssLineHeight?: number;
	/** Line pitch for wrapped text, in CSS px. */
	readonly pitchPx?: number;
	readonly tracking?: number;
}

/** A role from the mockup's CSS: font-weight (400 Regular · 500 Medium · 600 SemiBold · 700 Bold) and font-size px. */
const hudRole = (weight: Enum.FontWeight, px: number, opts: RoleOpts = {}): HudTextRole => {
	const size = hudTextSize(px);
	return {
		font: montserrat(weight),
		size,
		lineHeight: opts.pitchPx !== undefined ? opts.pitchPx / size : 1,
		box: px * (opts.cssLineHeight ?? 1.55),
		raise: (MONTSERRAT_RAISE_EM * size) / LINE_PER_EM,
		tracking: opts.tracking,
		glow: opts.glow,
	};
};

/**
 * Combat HUD text (docs/ui/hud.md §8). px = the mockup's CSS font-size at the HUD's 14 px em; weight = its
 * CSS font-weight. Only exception: BarValue is CSS 600 drawn Bold, as the black text-shadow makes it read
 * (same rule as the Status window's "Bold (CSS 600)").
 */
export const HudText = {
	/** .hid .lv: 1.55em, 700, line-height 1. */
	Level: hudRole(Enum.FontWeight.Bold, 21.7, { glow: Glows.HudLevel, cssLineHeight: 1 }),
	/** .hid .htt: .9em, 400, opacity .85. */
	LevelTitle: hudRole(Enum.FontWeight.Regular, 12.6),
	/** .hid .xpt: .7em, 400, .04em. */
	ExpPercent: hudRole(Enum.FontWeight.Regular, 9.8, { tracking: 0.04 }),
	/** .hbar span b: .7em, 600 → bolder = 700. */
	BarLabel: hudRole(Enum.FontWeight.Bold, 9.8, { glow: Glows.HudBar }),
	/** .hbar span em: .7em, CSS 600, drawn Bold (see above). */
	BarValue: hudRole(Enum.FontWeight.Bold, 9.8, { glow: Glows.HudBar }),
	/** .nm2: .78em, 600, .05em, line-height 1.15. */
	SlotName: hudRole(Enum.FontWeight.SemiBold, 10.92, { tracking: 0.05, cssLineHeight: 1.15 }),
	/** .cdv: .85em, 700. */
	Cooldown: hudRole(Enum.FontWeight.Bold, 11.9, { glow: Glows.HudCooldown }),
	/** .ky: .58em, 700, opacity .65. */
	Key: hudRole(Enum.FontWeight.Bold, 8.12),
	/** .ct2: .6em, 700. */
	Count: hudRole(Enum.FontWeight.Bold, 8.4),
	/** .chip .n: .62em, 700. */
	Stacks: hudRole(Enum.FontWeight.Bold, 8.68),
	/** .chip .s: .66em, 600, line-height 1.6. */
	ChipSeconds: hudRole(Enum.FontWeight.SemiBold, 9.24, { cssLineHeight: 1.6 }),
	CardLabel: hudRole(Enum.FontWeight.SemiBold, 15, { glow: Glows.HudCard }),
	CardSeconds: hudRole(Enum.FontWeight.Medium, 13, { glow: Glows.HudCard }),
	CardBar: hudRole(Enum.FontWeight.Medium, 15, { glow: Glows.HudCard }),
	/** 12 px, line-height 1.4 → 16.8 px pitch. */
	CardDesc: hudRole(Enum.FontWeight.Regular, 12, { glow: Glows.HudCard, pitchPx: 16.8 }),
} as const satisfies Record<string, HudTextRole>;
