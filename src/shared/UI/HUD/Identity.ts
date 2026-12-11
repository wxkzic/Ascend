// src/shared/UI/HUD/Identity.ts
// Bottom-left identity block (mockup v0.17 .hid): diamond class badge, large level, title, EXP %.
// Spec: docs/ui/hud.md §2.4, §3.2. Follows the screen's left edge, not the centred Row.
import { frame, make } from "../Builder";
import { MenuDebug } from "../Menu/MenuDebug";
import { fill, Strings } from "../Strings";
import { hudText, setText, withTracking } from "./HudParts";
import { HudColors, HudText, HudTextRole } from "./HudTheme";

const S = Strings.HUD;
/** Mockup .hid at the HUD's 14 px em: left 1.6em, bottom 1.1em, badge 2.7em, gap 1em (spec §2.4). */
const EM = 14;
const LEFT = 1.6 * EM;
const BOTTOM = 1.1 * EM;
const W = 200;
/** Text column = the block's height: .lv 21.7 (line-height 1) + .2em + .htt 19.53 + .15em + .xpt 15.19. */
const LV_PX = 1.55 * EM;
const TITLE_PX = 0.9 * EM;
const EXP_PX = 0.7 * EM;
const TITLE_Y = LV_PX + 0.2 * TITLE_PX;
const EXP_Y = TITLE_Y + HudText.LevelTitle.box + 0.15 * EXP_PX;
const H = EXP_Y + HudText.ExpPercent.box;
/** Badge 37.8, centred on the text column (align-items:center). */
const BADGE = 2.7 * EM;
const BADGE_Y = (H - BADGE) / 2;
/** .cls i: .95em. */
const MARK = 0.95 * EM;
/** Text column x = badge + gap 1em. */
const TEXT_X = BADGE + EM;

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
		this.level = text("Level", HudText.Level, 0, HudText.Level.box, HudColors.Text, 0);
		this.title = text("Title", HudText.LevelTitle, TITLE_Y, HudText.LevelTitle.box, HudColors.Text, 0.15);
		this.exp = text("ExpPercent", HudText.ExpPercent, EXP_Y, HudText.ExpPercent.box, HudColors.ExpText, 0);

		// Text widths are automatic: logged without a target (x 51.8, y 0 / 24.2 / 45.2, h 21.7 / 19.5 / 15.2, drawn raised).
		MenuDebug.box("identity block (left 22.4, bottom 15.4, h 60.4)", this.frame, parent);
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
