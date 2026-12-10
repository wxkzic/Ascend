// src/shared/UI/Menu/CrispBox.ts
// A mockup `.bx` box drawn with instances instead of 9-sliced art, so its 1 px line stays sharp at any
// UIScale (a 2× PNG line drops under one screen pixel and blurs below UIScale 1). Used where the
// line is the whole look: the close button and "Reset all stats". Geometry: docs/ui/mockup.html `.bx`.
import { frame, make } from "../Builder";
import { Colors, Ease, Time, tween } from "../Theme";

export interface CrispBoxStyle {
	readonly line: Color3;
	/** Line transparency (1 − CSS alpha). */
	readonly lineTransparency: number;
	/** `.bx` glass gradient behind (else transparent, like `.rall`). */
	readonly glass?: boolean;
	/** `.bx` 1 px fringe: red left (rgba(255,60,100,.38)), cyan right (rgba(60,220,255,.45)). */
	readonly fringe?: boolean;
	/** Hover fill colour and alpha (`.sb:hover` rgba(70,170,255,.22), `.rall:hover` rgba(255,61,94,.14)). */
	readonly hover: Color3;
	readonly hoverAlpha: number;
}

export interface CrispBox {
	/** The line frame (inset 1 px; its UIStroke is the parent's outer pixel row, like a CSS border-box). */
	readonly box: Frame;
	/** 0..1 opacity of everything (disabled buttons use 0.35). */
	setOpacity(a: number): void;
	setHover(on: boolean): void;
}

const FRINGE_RED = { color: Color3.fromRGB(255, 60, 100), alpha: 0.38 };
const FRINGE_CYAN = { color: Color3.fromRGB(60, 220, 255), alpha: 0.45 };
/** `.bx::after`: 7 × 1 px corner marks, inset −4 px, #CFEFFF at .55. */
const BRACKET = 7;
const BRACKET_INSET = 4;
const BRACKET_ALPHA = 0.55;
/** `.bx` gradient alphas, top → bottom. */
const GLASS_TOP = 0.16;
const GLASS_BOTTOM = 0.5;

/** Box filling `parent` (behind its text). Built once; opacity / hover only change properties. */
export function crispBox(parent: GuiObject, style: CrispBoxStyle): CrispBox {
	// UIStroke (Border) draws outside its frame: inset 1 px so the line lands on the parent's edge pixels.
	const box = frame({ Name: "CrispBox", Position: UDim2.fromOffset(1, 1), Size: new UDim2(1, -2, 1, -2), ZIndex: 0, Parent: parent });
	const stroke = make("UIStroke", {
		ApplyStrokeMode: Enum.ApplyStrokeMode.Border,
		LineJoinMode: Enum.LineJoinMode.Miter,
		Color: style.line,
		Thickness: 1,
		Transparency: style.lineTransparency,
		Parent: box,
	});
	let gradient: UIGradient | undefined;
	if (style.glass) {
		box.BackgroundTransparency = 0;
		box.BackgroundColor3 = Colors.White;
		gradient = make("UIGradient", {
			Rotation: 90,
			Color: new ColorSequence(Colors.BoxFillTop, Colors.BoxFillBottom),
			Parent: box,
		});
	}
	const hover = frame({ Name: "Hover", Size: UDim2.fromScale(1, 1), BackgroundColor3: style.hover, Parent: box });

	const strips: [Frame, number][] = [];
	const strip = (pos: UDim2, size: UDim2, color: Color3, alpha: number) => {
		const f = frame({ Position: pos, Size: size, BackgroundColor3: color, ZIndex: 0, Parent: parent });
		strips.push([f, alpha]);
	};
	if (style.fringe) {
		// CSS box-shadow ±1px 0 0: only the 1 px column outside the left / right border shows.
		strip(UDim2.fromOffset(-1, 0), new UDim2(0, 1, 1, 0), FRINGE_RED.color, FRINGE_RED.alpha);
		strip(UDim2.fromScale(1, 0), new UDim2(0, 1, 1, 0), FRINGE_CYAN.color, FRINGE_CYAN.alpha);
	}
	const i = BRACKET_INSET;
	const across = UDim2.fromOffset(BRACKET, 1);
	const down = UDim2.fromOffset(1, BRACKET);
	strip(UDim2.fromOffset(-i, -i), across, Colors.Bracket, BRACKET_ALPHA);
	strip(UDim2.fromOffset(-i, -i), down, Colors.Bracket, BRACKET_ALPHA);
	strip(new UDim2(1, i - BRACKET, 1, i - 1), across, Colors.Bracket, BRACKET_ALPHA);
	strip(new UDim2(1, i - 1, 1, i - BRACKET), down, Colors.Bracket, BRACKET_ALPHA);

	let opacity = 1;
	let hovered = false;
	const hoverT = () => 1 - (hovered ? style.hoverAlpha * opacity : 0);
	const paint = () => {
		stroke.Transparency = 1 - (1 - style.lineTransparency) * opacity;
		for (const [f, alpha] of strips) f.BackgroundTransparency = 1 - alpha * opacity;
		if (gradient)
			gradient.Transparency = new NumberSequence(1 - GLASS_TOP * opacity, 1 - GLASS_BOTTOM * opacity);
		hover.BackgroundTransparency = hoverT();
	};
	paint();
	return {
		box,
		setOpacity(a: number) {
			opacity = a;
			paint();
		},
		setHover(on: boolean) {
			hovered = on;
			tween(hover, Ease.out(Time.hover), { BackgroundTransparency: hoverT() });
		},
	};
}
