// src/shared/UI/Menu/Parts.ts
// Small building blocks shared by every menu window: glowing text, section boxes, headings,
// the selected-row backing and the detail card. Spec: docs/ui/status.md section 2.
import { Assets, UIImage } from "../Assets";
import { esc, fixedImage, frame, sliceImage, uri } from "../Builder";
import { Colors, TextGlow, TextRole, TextRoles } from "../Theme";
import { boxBacking, label, tracked, withGlow } from "../SystemWindow/Text";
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

/** Single-line label in a fixed box (no AutomaticSize, no wrap unless props say so). */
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
			this.set(esc(text));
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
	t.setPlain(tracked(text));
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

/**
 * Detail card: icon box 51 × 51 + name + meta row + description (+ optional action row).
 * Status uses it for the selected stat; Inventory / Equipment reuse it with an `ITEM:` prefix.
 */
export class DetailCard {
	readonly box: Frame;
	readonly icon: ImageLabel;
	readonly name: MenuText;
	readonly meta: Frame;
	readonly description: MenuText;
	readonly actions: Frame;
	private readonly metaItems: MenuText[] = [];

	constructor(name: string, size: Vector2, iconGlyph: number) {
		this.box = sectionBox(name, { Size: UDim2.fromOffset(size.X, size.Y) });
		const iconBox = frame({ Name: "IconBox", Position: UDim2.fromOffset(15, 13), Size: UDim2.fromOffset(51, 51), Parent: this.box });
		MenuDebug.image(`${name}.IconBox`, boxBacking(iconBox), Assets.Shared.Box);
		this.icon = glyphIcon(Assets.Status.IconSTR, iconGlyph, { Position: UDim2.fromScale(0.5, 0.5), ZIndex: 2, Parent: iconBox });
		this.name = menuText(TextRoles.CardName, {
			Position: UDim2.fromOffset(78, 18),
			Size: UDim2.fromOffset(size.X - 78 - 15, 21),
			TextXAlignment: Enum.TextXAlignment.Left,
			TextTruncate: Enum.TextTruncate.AtEnd,
			Parent: this.box,
		});
		this.meta = frame({ Name: "Meta", Position: UDim2.fromOffset(78, 41), Size: UDim2.fromOffset(size.X - 78 - 15, 18), Parent: this.box });
		const list = new Instance("UIListLayout");
		list.FillDirection = Enum.FillDirection.Horizontal;
		list.Padding = new UDim(0, 13);
		list.SortOrder = Enum.SortOrder.LayoutOrder;
		list.Parent = this.meta;
		this.description = menuText(TextRoles.CardDesc, {
			Position: UDim2.fromOffset(15, 71),
			Size: UDim2.fromOffset(size.X - 30, 0),
			AutomaticSize: Enum.AutomaticSize.Y,
			TextWrapped: true,
			TextXAlignment: Enum.TextXAlignment.Left,
			TextYAlignment: Enum.TextYAlignment.Top,
			TextColor3: Colors.Detail,
			Parent: this.box,
		});
		this.actions = frame({ Name: "Actions", Size: new UDim2(1, -30, 0, 0), Visible: false, Parent: this.box });
	}

	setIcon(a: UIImage): void {
		this.icon.Image = uri(a);
	}

	/** Meta items left to right; an empty string hides that slot. Labels are reused, never rebuilt. */
	setMeta(items: readonly string[]): void {
		while (this.metaItems.size() < items.size()) {
			this.metaItems.push(
				menuText(TextRoles.Meta, {
					Size: UDim2.fromOffset(0, 18),
					AutomaticSize: Enum.AutomaticSize.X,
					TextTransparency: 0.15,
					LayoutOrder: this.metaItems.size(),
					Parent: this.meta,
				}),
			);
		}
		this.metaItems.forEach((m, i) => {
			const text = items[i] ?? "";
			m.label.Visible = text !== "";
			m.setPlain(text);
		});
	}
}
