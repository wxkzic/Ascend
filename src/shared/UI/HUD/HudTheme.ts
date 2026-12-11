// src/shared/UI/HUD/HudTheme.ts
// Combat HUD colours and text styles (docs/ui/hud.md), next to Theme.ts so Theme stays under ~300 lines.
// Glows (HudLevel / HudBar / HudCooldown / HudCard) and eases live in Theme with the others.
import { cssTextSize, Glows, montserrat, TextGlow } from "../Theme";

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

/** A HUD text style: the spec's size is the mockup's CSS px (TextSize via cssTextSize), glow = UIStroke or none. */
export interface HudTextRole {
	readonly font: Font;
	readonly size: number;
	readonly lineHeight: number;
	readonly tracking?: number;
	readonly glow?: TextGlow;
}

const hudRole = (weight: Enum.FontWeight, px: number, opts: { glow?: TextGlow; pitchPx?: number; tracking?: number } = {}): HudTextRole => {
	const size = cssTextSize(px);
	return {
		font: montserrat(weight),
		size,
		lineHeight: opts.pitchPx !== undefined ? opts.pitchPx / size : 1,
		tracking: opts.tracking,
		glow: opts.glow,
	};
};

/** Combat HUD text (docs/ui/hud.md). Sizes are CSS px from the spec; same TextSize rule and floor as the menus. */
export const HudText = {
	/** Identity block (mockup .hid): .lv 1.55em Bold with glow, .htt .9em, .xpt .7em .04em. */
	Level: hudRole(Enum.FontWeight.Bold, 21.7, { glow: Glows.HudLevel }),
	LevelTitle: hudRole(Enum.FontWeight.Regular, 12.6),
	ExpPercent: hudRole(Enum.FontWeight.Regular, 9.8, { tracking: 0.04 }),
	BarLabel: hudRole(Enum.FontWeight.Bold, 10, { glow: Glows.HudBar }),
	BarValue: hudRole(Enum.FontWeight.SemiBold, 10, { glow: Glows.HudBar }),
	/** Mockup .nm2: letter-spacing .05em. */
	SlotName: hudRole(Enum.FontWeight.SemiBold, 11, { tracking: 0.05 }),
	Cooldown: hudRole(Enum.FontWeight.Bold, 12, { glow: Glows.HudCooldown }),
	Key: hudRole(Enum.FontWeight.Bold, 8),
	Count: hudRole(Enum.FontWeight.Bold, 8),
	Stacks: hudRole(Enum.FontWeight.Bold, 9),
	ChipSeconds: hudRole(Enum.FontWeight.SemiBold, 9),
	CardLabel: hudRole(Enum.FontWeight.SemiBold, 15, { glow: Glows.HudCard }),
	CardSeconds: hudRole(Enum.FontWeight.Medium, 13, { glow: Glows.HudCard }),
	CardBar: hudRole(Enum.FontWeight.Medium, 15, { glow: Glows.HudCard }),
	/** 12 px, line-height 1.4 → 16.8 px pitch. */
	CardDesc: hudRole(Enum.FontWeight.Regular, 12, { glow: Glows.HudCard, pitchPx: 16.8 }),
} as const satisfies Record<string, HudTextRole>;
