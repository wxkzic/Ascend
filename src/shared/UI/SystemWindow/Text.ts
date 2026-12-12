// src/shared/UI/SystemWindow/Text.ts
// Labels with glow stroke, the title box with RGB fringe, `.bx` box backings and System buttons.
import { GuiService, TextService, UserInputService } from "@rbxts/services";
import { Assets, UIImage } from "../Assets";
import { fixedImage, frame, make, sliceImage } from "../Builder";
import { playSound } from "../Sounds";
import { Colors, Ease, MONTSERRAT_RAISE, strokeTag, TextGlow, TextRole, TextRoles, Time, tween } from "../Theme";

type LabelProps = Partial<WritableInstanceProperties<TextLabel>>;

/** Glow as a UIStroke, for plain (non-RichText) labels: titles, buttons, badge. */
export function stroke(label: TextLabel, s: TextGlow): UIStroke {
	return make("UIStroke", {
		ApplyStrokeMode: Enum.ApplyStrokeMode.Contextual,
		LineJoinMode: Enum.LineJoinMode.Round,
		Color: s.color,
		Thickness: s.thickness,
		Transparency: s.transparency,
		Parent: label,
	});
}

/**
 * Draw the text MONTSERRAT_RAISE px higher (Montserrat sits low in Roblox, see Theme) without moving or
 * resizing the label: an even UIPadding, −r top and +r bottom, works in layouts and with AutomaticSize.
 * A label keeps this one UIPadding; code that pads a label further adds to it (DetailCard).
 */
export function raiseText(l: TextLabel): UIPadding {
	return make("UIPadding", {
		Name: "FontRaise",
		PaddingTop: new UDim(0, -MONTSERRAT_RAISE),
		PaddingBottom: new UDim(0, MONTSERRAT_RAISE),
		Parent: l,
	});
}

/** RichText `text` with the base glow around it (see Theme `Glows`). No glow: text unchanged. */
export const withGlow = (glow: TextGlow | undefined, text: string) => (glow ? strokeTag(glow, text) : text);

/**
 * Wrapped, centred label sized to its text height. RichText labels (the default) carry the glow as a
 * rich-text <stroke> around the text, so coloured words keep only their own glow; plain labels get a UIStroke.
 * Labels whose text a RichLine sets get the glow from the RichLine instead (pass the same glow there).
 */
export function label(
	role: TextRole,
	text: string,
	props: LabelProps = {},
	glow: TextGlow | undefined = role.glow,
): TextLabel {
	const rich = props.RichText !== false;
	const l = make("TextLabel", {
		BackgroundTransparency: 1,
		Size: UDim2.fromScale(1, 0),
		AutomaticSize: Enum.AutomaticSize.Y,
		FontFace: role.font,
		TextSize: role.size,
		LineHeight: role.lineHeight,
		TextColor3: Colors.Text,
		TextWrapped: true,
		RichText: true,
		Text: rich ? withGlow(glow, text) : text,
		...props,
	});
	if (!rich && glow) stroke(l, glow);
	raiseText(l);
	return l;
}

const boundsCache = new Map<string, Vector2>();

/** Single-line text size in design px (TextService, cached). Yields the first time. */
export function measureText(role: TextRole, text: string): Vector2 {
	const key = `${role.font.Family}|${role.font.Weight.Name}|${role.font.Style.Name}|${role.size}|${text}`;
	const cached = boundsCache.get(key);
	if (cached) return cached;
	const params = new Instance("GetTextBoundsParams");
	params.Text = text;
	params.Font = role.font;
	params.Size = role.size;
	params.Width = 100000;
	const [ok, bounds] = pcall(() => TextService.GetTextBoundsAsync(params));
	const result = ok ? bounds : new Vector2(text.size() * role.size * 0.6, role.size);
	if (!ok) warn(`[SystemUI] text measure failed for "${text}", using estimate`);
	boundsCache.set(key, result);
	return result;
}

/** Montserrat's thin (U+2009) and hair (U+200A) space widths in em (Roblox's font files). */
const THIN_EM = 0.134;
const HAIR_EM = 0.1;
const gapCache = new Map<number, string>();

/** The thin / hair space mix closest to `em` of letter-spacing ("" below half a hair space). */
function letterGap(em: number): string {
	const cached = gapCache.get(em);
	if (cached !== undefined) return cached;
	let best = [math.huge, 0, 0];
	for (let thin = 0; thin <= 3; thin++)
		for (let hair = 0; hair <= 3; hair++) {
			const err = math.abs(thin * THIN_EM + hair * HAIR_EM - em);
			if (err < best[0]) best = [err, thin, hair];
		}
	const gap = string.rep(utf8.char(0x2009), best[1]) + string.rep(utf8.char(0x200a), best[2]);
	gapCache.set(em, gap);
	return gap;
}

/**
 * Letter-spacing for Roblox (no tracking property): `em` of space between letters, as thin / hair spaces.
 * `trailing`: also after the last letter, as CSS does, so centred / right-aligned text sits where the
 * mockup puts it (CSS shifts the ink left by the spacing, or half of it when centred).
 * Single-line text only: these spaces are line-break opportunities.
 */
export function spaced(text: string, em: number, trailing = false): string {
	const gap = letterGap(em);
	if (gap === "") return text;
	const out: string[] = [];
	for (const [, code] of utf8.codes(text)) out.push(utf8.char(code));
	return out.join(gap) + (trailing && out.size() > 0 ? gap : "");
}

/** UPPERCASE with letter-spacing (default one thin space ≈ 0.134 em, the notification title). */
export function tracked(text: string, em = THIN_EM, trailing = false): string {
	return spaced(text.upper(), em, trailing);
}

/** `.bx` backing: 9-slice image behind the element, grown by its pad on every side. */
export function boxBacking(parent: GuiObject, image: UIImage = Assets.Shared.Box): ImageLabel {
	const pad = image.pad ?? 24;
	return sliceImage(image, {
		Name: "Box",
		Position: UDim2.fromOffset(-pad, -pad),
		Size: new UDim2(1, pad * 2, 1, pad * 2),
		ZIndex: 0,
		Parent: parent,
	});
}

/** Icon drawn at a fixed size, centred in its parent. */
export function centredIcon(image: UIImage, size: number, parent: Instance): ImageLabel {
	return fixedImage(image, {
		AnchorPoint: new Vector2(0.5, 0.5),
		Position: UDim2.fromScale(0.5, 0.5),
		Size: UDim2.fromOffset(size, size),
		ZIndex: 2,
		Parent: parent,
	});
}

export interface TitleBox {
	readonly box: Frame;
	set(text: string): void;
	/** RGB fringe offset in px: 1 normally, 2 during a glitch. */
	readonly setFringe: (px: number) => void;
}

const TITLE_PAD_L = 30;
const TITLE_PAD_R = 27;
const TITLE_MIN_W = 199;
const TITLE_H = 51;

/**
 * Explicit sizes, no AutomaticSize: the box width is measured from the text, and the text sits
 * inside it between the 30 / 27 px paddings (centred when the box is at its 199 px minimum).
 */
export interface TitleBoxOptions {
	readonly minWidth?: number;
	readonly height?: number;
	readonly role?: TextRole;
	/** CSS trailing letter-space after the last letter (menu title), see `spaced`. */
	readonly trailingTracking?: boolean;
}

export function titleBox(opts: TitleBoxOptions = {}): TitleBox {
	const minW = opts.minWidth ?? TITLE_MIN_W;
	const h = opts.height ?? TITLE_H;
	const role = opts.role ?? TextRoles.Title;
	const box = frame({ Name: "TitleBox", Size: UDim2.fromOffset(minW, h) });
	boxBacking(box);
	const make1 = (color: Color3, transparency: number, z: number, withStroke: boolean) => {
		const l = make("TextLabel", {
			BackgroundTransparency: 1,
			Position: UDim2.fromOffset(TITLE_PAD_L, 0),
			Size: new UDim2(1, -(TITLE_PAD_L + TITLE_PAD_R), 1, 0),
			FontFace: role.font,
			TextSize: role.size,
			TextColor3: color,
			TextTransparency: transparency,
			TextXAlignment: Enum.TextXAlignment.Center,
			TextWrapped: false,
			ZIndex: z,
			Parent: box,
		});
		if (withStroke) stroke(l, role.glow);
		raiseText(l);
		return l;
	};
	const red = make1(Colors.FringeRed, 0.5, 1, false);
	const cyan = make1(Colors.FringeCyan, 0.45, 1, false);
	const main = make1(Colors.Text, 0, 2, true);
	const setFringe = (px: number) => {
		red.Position = UDim2.fromOffset(TITLE_PAD_L - px, 0);
		cyan.Position = UDim2.fromOffset(TITLE_PAD_L + px, 0);
	};
	setFringe(1);
	return {
		box,
		set(text: string) {
			const t = tracked(text, THIN_EM, opts.trailingTracking === true);
			main.Text = t;
			red.Text = t;
			cyan.Text = t;
			const w = math.ceil(measureText(role, t).X);
			box.Size = UDim2.fromOffset(math.max(minW, w + TITLE_PAD_L + TITLE_PAD_R), h);
		},
		setFringe,
	};
}

const BUTTON_PAD = 25;
const BUTTON_MIN = new Vector2(110, 45);

export interface SystemButton {
	readonly button: TextButton;
	setSelected(on: boolean): void;
	/** Match the hover state to the cursor (MouseEnter doesn't fire if the button appears under it). Returns hovered. */
	syncHover(): boolean;
}

/** Is the cursor inside this object's on-screen box? */
export function cursorOver(g: GuiObject): boolean {
	let p = UserInputService.GetMouseLocation();
	const gui = g.FindFirstAncestorWhichIsA("ScreenGui");
	if (gui && !gui.IgnoreGuiInset) p = p.sub(GuiService.GetGuiInset()[0]);
	const a = g.AbsolutePosition;
	const s = g.AbsoluteSize;
	return p.X >= a.X && p.X <= a.X + s.X && p.Y >= a.Y && p.Y <= a.Y + s.Y;
}

export interface ButtonSpec {
	readonly label?: string;
	readonly check?: boolean;
}

/** System button: Box backing, hover/selected layer, press scale. */
export function systemButton(spec: ButtonSpec, onClick: () => void): SystemButton {
	const button = make("TextButton", {
		Name: "Button",
		BackgroundTransparency: 1,
		AutoButtonColor: false,
		Text: "",
		Size: UDim2.fromOffset(55, 55),
	});
	const scale = make("UIScale", { Parent: button });
	boxBacking(button);
	const hover = boxBacking(button, Assets.Shared.BoxHover);
	hover.ImageTransparency = 1;

	if (spec.check) {
		centredIcon(Assets.Notification.IconCheck, 61, button);
	} else {
		const text = spec.label ?? "";
		const w = math.ceil(measureText(TextRoles.Button, text).X);
		button.Size = UDim2.fromOffset(math.max(BUTTON_MIN.X, w + BUTTON_PAD * 2), BUTTON_MIN.Y);
		label(TextRoles.Button, text, {
			Position: UDim2.fromOffset(BUTTON_PAD, 0),
			Size: new UDim2(1, -BUTTON_PAD * 2, 1, 0),
			AutomaticSize: Enum.AutomaticSize.None,
			TextWrapped: false,
			RichText: false,
			ZIndex: 2,
			Parent: button,
		});
	}

	let selected = false;
	let hovered = false;
	const paint = () => tween(hover, Ease.out(Time.hover), { ImageTransparency: selected || hovered ? 0 : 1 });
	button.MouseEnter.Connect(() => {
		hovered = true;
		paint();
		playSound("hover");
	});
	button.MouseLeave.Connect(() => {
		hovered = false;
		paint();
		tween(scale, Ease.out(Time.press), { Scale: 1 });
	});
	button.MouseButton1Down.Connect(() => tween(scale, Ease.out(Time.press), { Scale: 0.96 }));
	button.MouseButton1Up.Connect(() => tween(scale, Ease.out(Time.press), { Scale: 1 }));
	button.Activated.Connect(onClick);

	return {
		button,
		setSelected(on: boolean) {
			selected = on;
			paint();
		},
		syncHover() {
			const over = cursorOver(button);
			if (over !== hovered) {
				hovered = over;
				paint();
			}
			return hovered;
		},
	};
}
