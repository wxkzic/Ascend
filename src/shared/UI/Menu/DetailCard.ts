// src/shared/UI/Menu/DetailCard.ts
// Detail card: icon box + name + meta row + description (+ optional action row). Status uses it for the
// selected stat; Inventory / Equipment reuse it with an `ITEM:` prefix. Geometry: mockup `.dcard`
// (docs/ui/mockup.html, menu em 16 px), laid out on events (text / size changes), never per frame.
import { Assets, UIImage } from "../Assets";
import { frame, make, uri } from "../Builder";
import { boxBacking } from "../SystemWindow/Text";
import { Colors, MONTSERRAT_RAISE, TextRoles } from "../Theme";
import { MenuDebug } from "./MenuDebug";
import { glyphIcon, menuText, MenuText, sectionBox } from "./Parts";

/** Mockup `.dcard` in design px: padding .75em / .9em + 1 px border, `.dtop` 3.2em icon + .7em gap, .45em to the description. */
const PAD_X = 15.4;
const PAD_Y = 13;
const ICON = 51.2;
const TEXT_X = PAD_X + ICON + 11.2;
const GAP_DESC = 7.2;
/** `.dnm` line (16 px × 1.3), `.dmeta` margin-top .2em, line (11.84 px × 1.5), gaps .2em / .8em of 11.84 px. */
const NAME_H = 20.8;
const META_TOP = 3.2;
const META_H = 17.76;
const META_ROW_GAP = 2.4;
const META_COL_GAP = 9.5;

export class DetailCard {
	readonly box: Frame;
	readonly icon: ImageLabel;
	readonly name: MenuText;
	readonly meta: Frame;
	readonly description: MenuText;
	readonly actions: Frame;
	private readonly iconBox: Frame;
	private readonly descPad: UIPadding;
	private readonly metaItems: MenuText[] = [];
	private readonly width: number;
	private readonly metaW: number;

	constructor(name: string, size: Vector2, iconGlyph: number) {
		this.width = size.X;
		this.metaW = size.X - TEXT_X - PAD_X;
		this.box = sectionBox(name, { Size: UDim2.fromOffset(size.X, size.Y) });
		this.iconBox = frame({ Name: "IconBox", Position: UDim2.fromOffset(PAD_X, PAD_Y), Size: UDim2.fromOffset(ICON, ICON), Parent: this.box });
		MenuDebug.image(`${name}.IconBox`, boxBacking(this.iconBox), Assets.Shared.Box);
		this.icon = glyphIcon(Assets.Status.IconSTR, iconGlyph, { Position: UDim2.fromScale(0.5, 0.5), ZIndex: 2, Parent: this.iconBox });
		this.name = menuText(TextRoles.CardName, {
			Name: "Name",
			Size: UDim2.fromOffset(this.metaW, NAME_H),
			TextXAlignment: Enum.TextXAlignment.Left,
			TextTruncate: Enum.TextTruncate.AtEnd,
			Parent: this.box,
		});
		// Meta items are placed by relayout (wrapping like the mockup's flex-wrap), not by a UIListLayout.
		this.meta = frame({ Name: "Meta", Size: UDim2.fromOffset(this.metaW, META_H), Parent: this.box });
		this.description = menuText(TextRoles.CardDesc, {
			Name: "Description",
			Size: UDim2.fromOffset(size.X - PAD_X * 2, 0),
			AutomaticSize: Enum.AutomaticSize.Y,
			TextWrapped: true,
			TextXAlignment: Enum.TextXAlignment.Left,
			TextYAlignment: Enum.TextYAlignment.Top,
			TextColor3: Colors.Detail,
			Parent: this.box,
		});
		// Pads the auto-sized text up to whole CSS line boxes (lines × 19.2), text centred (see relayout).
		// The label's own FontRaise padding (raiseText): one UIPadding per label, raise kept on top of the half-lines.
		this.descPad = this.description.label.FindFirstChildOfClass("UIPadding") ?? make("UIPadding", { Parent: this.description.label });
		this.actions = frame({ Name: "Actions", Size: new UDim2(1, -30, 0, 0), Visible: false, Parent: this.box });

		// Single-meta-line targets (the usual case); a wrapped meta row moves the name block up, logged as OFF.
		MenuDebug.box(`${name} icon box`, this.iconBox, this.box, [PAD_X, PAD_Y, ICON, ICON]);
		MenuDebug.box(`${name} name`, this.name.label, this.box, [TEXT_X, 17.72, this.metaW, NAME_H]);
		MenuDebug.box(`${name} meta`, this.meta, this.box, [TEXT_X, 41.72, this.metaW, META_H]);
		MenuDebug.box(`${name} description`, this.description.label, this.box);

		// Text widths / the wrapped description height are only known after layout: relayout on size changes.
		this.description.label.GetPropertyChangedSignal("AbsoluteSize").Connect(() => this.relayout());
		this.box.GetPropertyChangedSignal("AbsoluteSize").Connect(() => this.relayout());
		this.relayout();
	}

	setIcon(a: UIImage): void {
		this.icon.Image = uri(a);
	}

	/** Meta items left to right; an empty string hides that slot. Labels are reused, never rebuilt. */
	setMeta(items: readonly string[]): void {
		while (this.metaItems.size() < items.size()) {
			const m = menuText(TextRoles.CardMeta, {
				Size: UDim2.fromOffset(0, META_H),
				AutomaticSize: Enum.AutomaticSize.X,
				TextTransparency: 0.15,
				Parent: this.meta,
			});
			m.label.GetPropertyChangedSignal("AbsoluteSize").Connect(() => this.relayout());
			this.metaItems.push(m);
		}
		this.metaItems.forEach((m, i) => {
			const text = items[i] ?? "";
			m.label.Visible = text !== "";
			m.setPlain(text);
		});
		this.relayout();
	}

	/**
	 * Mockup `.dtop` (align-items: center): the name + meta block is centred on the icon (or the icon on the
	 * block when wrapped meta makes it taller), the description starts .45em below, the card ends 13 below it.
	 */
	private relayout(): void {
		const k = this.box.AbsoluteSize.X / this.width;
		if (k <= 0) return;
		let x = 0;
		let line = 0;
		let shown = 0;
		for (const m of this.metaItems) {
			if (!m.label.Visible) continue;
			const w = m.label.AbsoluteSize.X / k;
			if (shown > 0 && x + w > this.metaW) {
				line++;
				x = 0;
			}
			m.label.Position = UDim2.fromOffset(x, line * (META_H + META_ROW_GAP));
			x += w + META_COL_GAP;
			shown++;
		}
		const lines = shown > 0 ? line + 1 : 0;
		const metaH = lines * META_H + math.max(lines - 1, 0) * META_ROW_GAP;
		const block = NAME_H + (lines > 0 ? META_TOP + metaH : 0);
		const rowH = math.max(ICON, block);
		const nameY = PAD_Y + (rowH - block) / 2;
		this.iconBox.Position = UDim2.fromOffset(PAD_X, PAD_Y + (rowH - ICON) / 2);
		this.name.label.Position = UDim2.fromOffset(TEXT_X, nameY);
		this.meta.Position = UDim2.fromOffset(TEXT_X, nameY + NAME_H + META_TOP);
		this.meta.Size = UDim2.fromOffset(this.metaW, math.max(metaH, META_H));
		const descY = PAD_Y + rowH + GAP_DESC;
		this.description.label.Position = UDim2.fromOffset(PAD_X, descY);
		const descH = this.descriptionBlock(k);
		const h = math.round((descY + descH + PAD_Y) * 10) / 10;
		if (math.abs(this.box.Size.Y.Offset - h) > 0.05) this.box.Size = UDim2.fromOffset(this.width, h);
	}

	/**
	 * Mockup `.ddesc` is `lines × 19.2` tall (CSS line boxes, half-leading above the first line). Roblox's
	 * auto height for wrapped text with LineHeight is shorter (it leaves out some of the extra spacing), so
	 * the card came out ~6 short and the text sat high. Count the lines from the auto height (robust to how
	 * Roblox spreads the spacing, up to 4 lines), then pad top and bottom equally up to whole line boxes.
	 * Returns the block height.
	 */
	private descriptionBlock(k: number): number {
		const role = TextRoles.CardDesc;
		const pitch = role.size * role.lineHeight;
		const pad = this.descPad;
		const auto = this.description.label.AbsoluteSize.Y / k - pad.PaddingTop.Offset - pad.PaddingBottom.Offset;
		const lines = math.max(1, math.round((auto - role.size) / pitch) + 1);
		const block = lines * pitch;
		const half = math.max(0, (block - auto) / 2);
		// 0.75: above the sub-pixel rounding of AbsoluteSize, so the padding → resize → relayout loop settles.
		if (math.abs(pad.PaddingTop.Offset + MONTSERRAT_RAISE - half) > 0.75) {
			pad.PaddingTop = new UDim(0, half - MONTSERRAT_RAISE);
			pad.PaddingBottom = new UDim(0, half + MONTSERRAT_RAISE);
		}
		return block;
	}
}
