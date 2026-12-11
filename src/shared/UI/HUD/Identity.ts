// src/shared/UI/HUD/Identity.ts
// Bottom-left identity block (mockup v0.17 .hid): diamond class badge, large level, title, EXP %.
// Spec: docs/ui/hud.md §2.4, §3.2. Follows the screen's left edge, not the centred Row.
import { frame, make } from "../Builder";
import { MenuDebug } from "../Menu/MenuDebug";
import { fill, Strings } from "../Strings";
import { hudText, setText, withTracking } from "./HudParts";
import { HudColors, HudText, HudTextRole } from "./HudTheme";

const S = Strings.HUD;
/** Block box: left 22, bottom 15 above the screen edge, 200 × 60 (spec §2.4). */
const LEFT = 22;
const BOTTOM = 15;
const W = 200;
const H = 60;
/** Badge (mockup .cls 2.7em = 37.8), centred on the 60.4 text column. */
const BADGE = 38;
const BADGE_Y = 11;
const MARK = 13;
/** Text column x = 37.8 + gap 1em (14). */
const TEXT_X = 52;

const stroke = (color: Color3, thickness: number, transparency: number) =>
	make("UIStroke", { Color: color, Thickness: thickness, Transparency: transparency, LineJoinMode: Enum.LineJoinMode.Miter });

/** Diamond badge: halo, glass + line, inner glow, empty placeholder mark. Children rotate with it. */
function badge(parent: Frame): Frame {
	const box = { Position: UDim2.fromOffset(0, BADGE_Y), Size: UDim2.fromOffset(BADGE, BADGE), Rotation: 45 };
	// Mockup box-shadow 0 0 .6em rgba(90,190,255,.4): a soft outer stroke (no art).
	frame({ Name: "BadgeHalo", ...box, ZIndex: 1, Parent: parent }, [stroke(HudColors.BadgeGlow, 3, 0.75)]);
	const b = make(
		"Frame",
		{
			Name: "Badge",
			...box,
			BackgroundColor3: HudColors.BadgeFill,
			BackgroundTransparency: 0.28,
			BorderSizePixel: 0,
			ZIndex: 2,
			Parent: parent,
		},
		[stroke(HudColors.BadgeLine, 1, 0.3)],
	);
	// Mockup inset 0 0 .6em rgba(90,190,255,.2): a 2 px stroke just inside the line.
	frame({ Name: "InnerGlow", Position: UDim2.fromOffset(3, 3), Size: UDim2.fromOffset(BADGE - 6, BADGE - 6), Parent: b }, [
		stroke(HudColors.BadgeGlow, 2, 0.85),
	]);
	// Mockup .cls i: empty placeholder until classes have icons.
	make(
		"Frame",
		{
			Name: "Mark",
			AnchorPoint: new Vector2(0.5, 0.5),
			Position: UDim2.fromScale(0.5, 0.5),
			Size: UDim2.fromOffset(MARK, MARK),
			BackgroundColor3: HudColors.BadgeMarkFill,
			BackgroundTransparency: 0.78,
			BorderSizePixel: 0,
			Parent: b,
		},
		[stroke(HudColors.BadgeMarkLine, 1, 0.2)],
	);
	return b;
}

export class Identity {
	readonly frame: Frame;
	private readonly level: TextLabel;
	private readonly title: TextLabel;
	private readonly exp: TextLabel;

	constructor(parent: Frame) {
		this.frame = frame({
			Name: "Identity",
			AnchorPoint: new Vector2(0, 1),
			Position: new UDim2(0, LEFT, 1, -BOTTOM),
			Size: UDim2.fromOffset(W, H),
			Parent: parent,
		});
		const b = badge(this.frame);
		const text = (name: string, role: HudTextRole, y: number, h: number, color: Color3, t: number) =>
			hudText(role, {
				Name: name,
				Position: UDim2.fromOffset(TEXT_X, y),
				Size: UDim2.fromOffset(0, h),
				AutomaticSize: Enum.AutomaticSize.X,
				TextXAlignment: Enum.TextXAlignment.Left,
				TextColor3: color,
				TextTransparency: t,
				Parent: this.frame,
			});
		this.level = text("Level", HudText.Level, 0, 22, HudColors.Text, 0);
		this.title = text("Title", HudText.LevelTitle, 24, 20, HudColors.Text, 0.15);
		this.exp = text("ExpPercent", HudText.ExpPercent, 45, 15, HudColors.ExpText, 0);

		// Text widths are automatic: logged without a target (x 52, y 0 / 24 / 45, h 22 / 20 / 15).
		MenuDebug.box("identity block (left 22, bottom 15)", this.frame, parent);
		MenuDebug.box("class badge (unrotated box)", b, this.frame, [0, BADGE_Y, BADGE, BADGE]);
		MenuDebug.box("level text", this.level, this.frame);
		MenuDebug.box("title text", this.title, this.frame);
		MenuDebug.box("exp % text", this.exp, this.frame);
	}

	setLevel(level: number, title: string): void {
		setText(this.level, fill(S.level, { n: level }));
		setText(this.title, title);
	}

	/** "EXP 38.0%": one decimal, f already clamped to 0–1. */
	setExp(f: number): void {
		setText(this.exp, withTracking(HudText.ExpPercent, fill(S.expPercent, { p: string.format("%.1f", f * 100) })));
	}
}
