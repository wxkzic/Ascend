// src/shared/UI/Status/StatusTop.ts
// Status top row (level, job, title, EXP) and the vitals section (HP, MP, fatigue).
// Positions: docs/ui/status.md section 3 "Top row" / "Vitals section".
import { Assets, UIImage } from "../Assets";
import { fixedImage, frame } from "../Builder";
import { fill, Strings } from "../Strings";
import { Colors, TextRole, TextRoles } from "../Theme";
import { tracked } from "../SystemWindow/Text";
import { formatNumber } from "shared/StatFormulas";
import { BarStyle, BarStyles, CapsuleBar } from "../Menu/Bar";
import { MenuDebug } from "../Menu/MenuDebug";
import { glyphIcon, menuText, MenuText, sectionBox } from "../Menu/Parts";
import type { StatusModel } from "./StatusModel";

const S = Strings.Status;
type Box = [number, number, number, number];

/** A big number with a spark glow behind it and optional red / cyan fringe copies (±1 px). */
export function glowNumber(
	name: string,
	parent: GuiObject,
	role: TextRole,
	box: Box,
	spark: Vector2,
	sparkTransparency: number,
	fringe: boolean,
): (text: string) => void {
	const [x, y, w, h] = box;
	const glow = fixedImage(Assets.Shared.Spark, {
		Name: `${name}Spark`,
		AnchorPoint: new Vector2(0.5, 0.5),
		Position: UDim2.fromOffset(x + w / 2, y + h / 2),
		Size: UDim2.fromOffset(spark.X, spark.Y),
		ImageColor3: Colors.GlowCyan,
		ImageTransparency: sparkTransparency,
		ZIndex: 1,
		Parent: parent,
	});
	MenuDebug.image(`${name}.Spark`, glow, Assets.Shared.Spark);
	const texts: MenuText[] = [];
	if (fringe) {
		for (const [dx, color, t] of [
			[-1, Colors.FringeRed, 0.55],
			[1, Colors.FringeCyan, 0.5],
		] as [number, Color3, number][]) {
			texts.push(
				menuText(
					role,
					{
						Position: UDim2.fromOffset(x + dx, y),
						Size: UDim2.fromOffset(w, h),
						TextColor3: color,
						TextTransparency: t,
						ZIndex: 2,
						Parent: parent,
					},
					undefined,
				),
			);
		}
	}
	const main = menuText(role, { Name: name, Position: UDim2.fromOffset(x, y), Size: UDim2.fromOffset(w, h), ZIndex: 3, Parent: parent });
	texts.push(main);
	MenuDebug.box(name, main.label, parent, box);
	return (text: string) => {
		for (const t of texts) t.setPlain(text);
	};
}

function text(role: TextRole, parent: GuiObject, box: Box, props: Partial<WritableInstanceProperties<TextLabel>> = {}) {
	const [x, y, w, h] = box;
	return menuText(role, { Position: UDim2.fromOffset(x, y), Size: UDim2.fromOffset(w, h), Parent: parent, ...props });
}

/** Icon on a glyph box at (x, y), drawn larger and centred on the glyph. */
function icon(name: string, a: UIImage, glyph: number, parent: GuiObject, x: number, y: number) {
	const img = glyphIcon(a, glyph, { Name: name, Position: UDim2.fromOffset(x + glyph / 2, y + glyph / 2), ZIndex: 2, Parent: parent });
	MenuDebug.image(name, img, a);
	return img;
}

export class StatusTop {
	private readonly setLevel: (t: string) => void;
	private readonly job: MenuText;
	private readonly titleValue: MenuText;
	private readonly expNumbers: MenuText;
	private readonly exp: CapsuleBar;
	private readonly vitals: { bar: CapsuleBar; numbers: MenuText; key: "hp" | "mp" }[] = [];
	private readonly fatigue: MenuText;

	constructor(main: Frame) {
		const top = frame({ Name: "Top", Size: UDim2.fromOffset(672, 79), Parent: main });
		MenuDebug.box("top row", top, main, [0, 0, 672, 79]);
		this.setLevel = glowNumber("level", top, TextRoles.LevelNumber, [6, 2, 60, 58], new Vector2(110, 90), 0.55, true);
		text(TextRoles.Heading, top, [6, 64, 60, 12]).setPlain(tracked(S.level));

		const right = { TextXAlignment: Enum.TextXAlignment.Right, TextTransparency: 0.2 };
		text(TextRoles.FieldLabel, top, [96, 17, 42, 17], right).setPlain(S.job);
		text(TextRoles.FieldLabel, top, [96, 48, 42, 17], right).setPlain(S.titleLabel);
		const value = { TextXAlignment: Enum.TextXAlignment.Left, TextTruncate: Enum.TextTruncate.AtEnd };
		this.job = text(TextRoles.FieldValue, top, [147, 11, 120, 25], value);
		this.titleValue = text(TextRoles.FieldValue, top, [147, 42, 120, 25], value);

		text(TextRoles.Meta, top, [281, 23, 385, 17], { TextXAlignment: Enum.TextXAlignment.Left }).setPlain(S.exp);
		this.expNumbers = text(TextRoles.Meta, top, [281, 23, 385, 17], { TextXAlignment: Enum.TextXAlignment.Right });
		this.exp = this.bar("EXP", BarStyles.EXP, 385, top, 281, 45);

		const vit = sectionBox("Vitals", { Position: UDim2.fromOffset(0, 92), Size: UDim2.fromOffset(672, 89), Parent: main });
		MenuDebug.box("vitals", vit, main, [0, 92, 672, 89]);
		this.vital(vit, "hp", S.hp, Assets.Status.IconHP, BarStyles.HP, 19);
		this.vital(vit, "mp", S.mp, Assets.Status.IconMP, BarStyles.MP, 312);

		const fat = frame({ Name: "Fatigue", Position: UDim2.fromOffset(605, 13), Size: UDim2.fromOffset(48, 63), Parent: vit });
		MenuDebug.box("fatigue", fat, vit, [605, 13, 48, 63]);
		icon("Fatigue.Icon", Assets.Status.IconFatigue, 23, fat, (48 - 23) / 2, 0);
		text(TextRoles.Tiny, fat, [0, 24, 48, 14]).setPlain(S.fatigue);
		this.fatigue = text(TextRoles.SmallBold, fat, [0, 39, 48, 24]);
	}

	private bar(name: string, style: BarStyle, width: number, parent: GuiObject, x: number, y: number): CapsuleBar {
		const b = new CapsuleBar(name, style, width);
		b.element.Position = UDim2.fromOffset(x, y);
		b.element.Parent = parent;
		MenuDebug.box(`${name} bar`, b.element, parent, [x, y, width, style.height]);
		return b;
	}

	private vital(vit: Frame, key: "hp" | "mp", caption: string, a: UIImage, style: BarStyle, x: number) {
		const g = frame({ Name: caption, Position: UDim2.fromOffset(x, 25), Size: UDim2.fromOffset(269, 38), Parent: vit });
		MenuDebug.box(`${caption} group`, g, vit, [x, 25, 269, 38]);
		icon(`${caption}.Icon`, a, 21, g, 0, 0);
		text(TextRoles.MetaBold, g, [0, 21, 21, 18]).setPlain(caption);
		const bar = this.bar(caption, style, 236, g, 32, 1);
		const numbers = text(TextRoles.Meta, g, [33, 21, 236, 17], { TextXAlignment: Enum.TextXAlignment.Right });
		this.vitals.push({ bar, numbers, key });
	}

	update(m: StatusModel, instant: boolean): void {
		const s = m.snap;
		this.setLevel(tostring(s.level));
		this.job.setPlain(s.job);
		this.titleValue.setPlain(s.title);
		this.expNumbers.setPlain(fill(S.ratio, { a: formatNumber(s.exp), b: formatNumber(s.expMax) }));
		this.exp.set(s.expMax > 0 ? s.exp / s.expMax : 0, instant);
		for (const v of this.vitals) {
			const [cur, max] = v.key === "hp" ? [s.hp, s.hpMax] : [s.mp, s.mpMax];
			v.numbers.setPlain(fill(S.ratio, { a: formatNumber(cur), b: formatNumber(max) }));
			v.bar.set(max > 0 ? cur / max : 0, instant);
		}
		this.fatigue.setPlain(formatNumber(s.fatigue));
	}
}

