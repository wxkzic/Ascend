// src/shared/UI/Menu/Parts.ts
// Small building blocks shared by every menu window: glowing text, section boxes, headings and
// the selected-row backing (the detail card is in DetailCard.ts). Spec: docs/ui/status.md section 2.
import { Assets, UIImage } from "../Assets";
import { esc, fixedImage, frame, sliceImage } from "../Builder";
import { TextGlow, TextRole, TextRoles } from "../Theme";
import { boxBacking, label, spaced, withGlow } from "../SystemWindow/Text";
import { MenuDebug } from "./MenuDebug";

type LabelProps = Partial<WritableInstanceProperties<TextLabel>>;

/** A fixed-box RichText label whose text changes; every set keeps the glow. */
export interface MenuText {
	readonly label: TextLabel;
	/** Set RichText (already escaped). */
	set(text: string): void;
	/** Set plain text (escaped here). */
	setPlain(text: string): void;
	/** Change colour + glow (e.g. pending yellow). */
	setStyle(color: Color3, glow: TextGlow | undefined): void;
}

/** Single-line label in a fixed box (no AutomaticSize, no wrap unless props say so). setPlain applies the role's tracking. */
export function menuText(role: TextRole, props: LabelProps = {}, glow: TextGlow | undefined = role.glow): MenuText {
	let currentGlow: TextGlow | undefined = glow;
	let current = "";
	const l = label(
		role,
		"",
		{
			AutomaticSize: Enum.AutomaticSize.None,
			TextWrapped: false,
			LineHeight: role.lineHeight,
			...props,
		},
		glow,
	);
	const apply = () => (l.Text = withGlow(currentGlow, current));
	return {
		label: l,
		set(text: string) {
			if (text === current) return;
			current = text;
			apply();
		},
		setPlain(text: string) {
			// Trailing letter-space too, as CSS lays it out (moves centred / right-aligned ink to the mockup's place).
			this.set(esc(role.tracking !== undefined ? spaced(text, role.tracking, true) : text));
		},
		setStyle(color: Color3, g: TextGlow | undefined) {
			l.TextColor3 = color;
			currentGlow = g;
			apply();
		},
	};
}

/** Section box: Shared_Box (pad 24) behind a Frame. */
export function sectionBox(name: string, props: Partial<WritableInstanceProperties<Frame>> = {}): Frame {
	const f = frame({ Name: name, ...props });
	MenuDebug.image(`${name}.Box`, boxBacking(f), Assets.Shared.Box);
	return f;
}

/** Section heading: 12 SemiBold, uppercase with wide tracking. */
export function heading(text: string, props: LabelProps = {}): TextLabel {
	const t = menuText(TextRoles.Heading, { TextXAlignment: Enum.TextXAlignment.Left, ...props });
	t.setPlain(text.upper());
	return t.label;
}

/** `Menu_Select` (pad 16) behind a row; hidden until the row is selected. */
export function selectBacking(row: GuiObject, name: string): ImageLabel {
	const a = Assets.Menu.Select;
	const pad = a.pad ?? 16;
	const img = sliceImage(a, {
		Name: "Select",
		Position: UDim2.fromOffset(-pad, -pad),
		Size: new UDim2(1, pad * 2, 1, pad * 2),
		ZIndex: 0,
		Visible: false,
		Parent: row,
	});
	MenuDebug.image(`${name}.Select`, img, a);
	return img;
}

/** Icon drawn over its glyph box: glyph × (draw / glyph), centred on the glyph. */
export function glyphIcon(a: UIImage, glyph: number, props: Partial<WritableInstanceProperties<ImageLabel>> = {}) {
	const draw = math.round((glyph * (a.px.X / a.scale)) / (a.px.X / a.scale - 2 * (a.pad ?? 0)));
	return fixedImage(a, {
		AnchorPoint: new Vector2(0.5, 0.5),
		Size: UDim2.fromOffset(draw, draw),
		...props,
	});
}
