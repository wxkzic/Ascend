// src/shared/UI/Menu/Buttons.ts
// Menu buttons: box buttons (primary / secondary / destructive) and the small square + / − buttons.
// Spec: docs/ui/status.md section 2 "Buttons" and "Small square buttons".
import { Assets } from "../Assets";
import { make } from "../Builder";
import { playSound } from "../Sounds";
import { Colors, Ease, TextRole, TextRoles, Time, tween } from "../Theme";
import { boxBacking, cursorOver } from "../SystemWindow/Text";
import { crispBox } from "./CrispBox";
import { MenuDebug } from "./MenuDebug";
import { menuText, MenuText } from "./Parts";

export type MenuButtonKind = "primary" | "secondary" | "danger";

export interface MenuButton {
	readonly button: TextButton;
	readonly text: MenuText;
	setEnabled(on: boolean): void;
	isEnabled(): boolean;
}

/** Whole button at 35 % when disabled. */
const DISABLED = 0.65;

/**
 * Box button: Shared_Box + hover image, or for `danger` (mockup `.rall`) a crisp 1 px pink line drawn with
 * UIStroke, transparent fill, red hover fill. Press scale 0.96, disabled at 35 %.
 */
export function menuButton(
	name: string,
	kind: MenuButtonKind,
	text: string,
	role: TextRole,
	size: Vector2,
	onClick: () => void,
): MenuButton {
	const button = make("TextButton", {
		Name: name,
		BackgroundTransparency: 1,
		AutoButtonColor: false,
		Text: "",
		Size: UDim2.fromOffset(size.X, size.Y),
	});
	const scale = make("UIScale", { Parent: button });
	let showHover: (on: boolean) => void;
	let setOpacity: (a: number) => void;
	if (kind === "danger") {
		const box = crispBox(button, { line: Colors.DangerLine, lineTransparency: 0.45, hover: Colors.Danger, hoverAlpha: 0.14 });
		showHover = (on) => box.setHover(on);
		setOpacity = (a) => box.setOpacity(a);
	} else {
		const backing = boxBacking(button, Assets.Shared.Box);
		const hover = boxBacking(button, Assets.Shared.BoxHover);
		hover.ImageTransparency = 1;
		MenuDebug.image(`${name}.Box`, backing, Assets.Shared.Box);
		showHover = (on) => tween(hover, Ease.out(Time.hover), { ImageTransparency: on ? 0 : 1 });
		setOpacity = (a) => (backing.ImageTransparency = 1 - a);
	}
	// Centred on the button box, which is exactly where the line / box art is drawn.
	const t = menuText(role, { Size: UDim2.fromScale(1, 1), ZIndex: 2, Parent: button });
	t.setPlain(text);

	let enabled = true;
	let hovered = false;
	const paint = () => showHover(enabled && hovered);
	button.MouseEnter.Connect(() => {
		hovered = true;
		if (!enabled) return;
		paint();
		playSound("hover");
	});
	button.MouseLeave.Connect(() => {
		hovered = false;
		paint();
		tween(scale, Ease.out(Time.press), { Scale: 1 });
	});
	button.MouseButton1Down.Connect(() => {
		if (enabled) tween(scale, Ease.out(Time.press), { Scale: 0.96 });
	});
	button.MouseButton1Up.Connect(() => tween(scale, Ease.out(Time.press), { Scale: 1 }));
	button.Activated.Connect(() => {
		if (enabled) onClick();
	});

	return {
		button,
		text: t,
		setEnabled(on: boolean) {
			if (on === enabled) return;
			enabled = on;
			setOpacity(on ? 1 : 1 - DISABLED);
			t.label.TextTransparency = on ? 0 : DISABLED;
			if (on) hovered = cursorOver(button);
			paint();
		},
		isEnabled() {
			return enabled;
		},
	};
}

export interface SquareButton {
	readonly button: TextButton;
	setEnabled(on: boolean): void;
}

/** Disabled square button: everything at 22 % opacity. */
const SQUARE_DISABLED = 0.22;

/** 30 × 30 + / − button: dark fill, 1 px line, 16 Bold text; hover fill blue. */
export function squareButton(name: string, text: string, onClick: () => void): SquareButton {
	const button = make("TextButton", {
		Name: name,
		AutoButtonColor: false,
		BackgroundColor3: Colors.SquareBg,
		BackgroundTransparency: 0.5,
		BorderSizePixel: 0,
		Text: "",
		Size: UDim2.fromOffset(30, 30),
	});
	const stroke = make("UIStroke", {
		ApplyStrokeMode: Enum.ApplyStrokeMode.Border,
		Color: Colors.Line,
		Thickness: 1,
		Transparency: 0.4,
		Parent: button,
	});
	const t = menuText(TextRoles.SquareButton, { Size: UDim2.fromScale(1, 1), ZIndex: 2, Parent: button });
	t.setPlain(text);

	let enabled = true;
	let hovered = false;
	const paint = () => {
		const a = enabled ? 1 : SQUARE_DISABLED;
		const hot = enabled && hovered;
		button.BackgroundColor3 = hot ? Colors.SquareHover : Colors.SquareBg;
		button.BackgroundTransparency = 1 - (hot ? 0.25 : 0.5) * a;
		stroke.Transparency = 1 - 0.6 * a;
		t.label.TextTransparency = 1 - a;
	};
	button.MouseEnter.Connect(() => {
		hovered = true;
		paint();
		if (enabled) playSound("hover");
	});
	button.MouseLeave.Connect(() => {
		hovered = false;
		paint();
	});
	button.Activated.Connect(() => {
		if (enabled) onClick();
	});
	return {
		button,
		setEnabled(on: boolean) {
			if (on === enabled) return;
			enabled = on;
			if (on) hovered = cursorOver(button);
			paint();
		},
	};
}
