// src/shared/UI/SystemWindow/DebugOverlay.ts
// `/sysui debug`: red 1 px lines at the target bar lines (y 17 and H − 17), outlines around every
// frame layer's box (yellow), the measured visible art (green) and each bar half's measured line (cyan).
// Content: every text label's box (magenta) and the window's own spec boxes (orange, menus).
// Built lazily on first enable, then only shown/hidden. Off by default.
import { Assets, UIImage } from "../Assets";
import { frame, make } from "../Builder";
import type { WindowParts } from "./Layers";
import { frameTargets, margins } from "./Layout";

const RED = Color3.fromRGB(255, 40, 40);
const YELLOW = Color3.fromRGB(255, 220, 40);
const GREEN = Color3.fromRGB(60, 255, 90);
const CYAN = Color3.fromRGB(40, 230, 255);
const MAGENTA = Color3.fromRGB(255, 60, 220);
const ORANGE = Color3.fromRGB(255, 150, 40);
const S = Assets.Shared;

/** 1 px outline drawn just inside `parent`, so clipping parents don't hide it. */
function outline(parent: GuiObject, color: Color3, inset?: { l: number; t: number; r: number; b: number }) {
	const m = inset ?? { l: 0, t: 0, r: 0, b: 0 };
	return frame(
		{
			Name: "DebugOutline",
			Position: UDim2.fromOffset(m.l + 1, m.t + 1),
			Size: new UDim2(1, -(m.l + m.r + 2), 1, -(m.t + m.b + 2)),
			ZIndex: 50,
			Parent: parent,
		},
		[make("UIStroke", { Color: color, Thickness: 1, ApplyStrokeMode: Enum.ApplyStrokeMode.Border })],
	);
}

function line(parent: GuiObject, color: Color3, props: Partial<WritableInstanceProperties<Frame>>) {
	return make("Frame", {
		Name: "DebugLine",
		BackgroundColor3: color,
		BorderSizePixel: 0,
		ZIndex: 50,
		Parent: parent,
		...props,
	});
}

/**
 * Border UIStroke on the object itself: no child Frame, so list layouts and AutomaticSize are untouched.
 * Skipped when the object already has a UIStroke (Roblox draws only one).
 */
function strokeOutline(g: GuiObject, color: Color3): UIStroke | undefined {
	if (g.FindFirstChildWhichIsA("UIStroke")) return undefined;
	return make("UIStroke", {
		Name: "DebugStroke",
		Color: color,
		Thickness: 1,
		ApplyStrokeMode: Enum.ApplyStrokeMode.Border,
		Parent: g,
	});
}

export class DebugOverlay {
	private built = false;
	private on = false;
	private readonly items: GuiObject[] = [];
	private strokes: UIStroke[] = [];
	private targetTop?: Frame;
	private targetBottom?: Frame;

	constructor(private readonly parts: WindowParts) {}

	private build() {
		this.built = true;
		const p = this.parts;
		const art = (g: GuiObject, a: UIImage) => this.items.push(outline(g, YELLOW), outline(g, GREEN, margins(a)));
		art(p.backGlass, S.BackGlass);
		art(p.sideL, S.SideL);
		art(p.sideR, S.SideR);
		this.items.push(outline(p.group, YELLOW), outline(p.art.glass, YELLOW), outline(p.art.border, YELLOW));
		for (const bar of [p.barTop, p.barBottom]) {
			for (const [half, lineY] of [
				[bar.imageL, bar.line],
				[bar.imageR, bar.line],
			] as const) {
				this.items.push(outline(half.frame, YELLOW));
				this.items.push(
					line(half.frame, CYAN, { Position: UDim2.fromOffset(0, lineY), Size: new UDim2(1, 0, 0, 1) }),
				);
			}
		}
		const target = () => line(p.root, RED, { Size: new UDim2(1, 124, 0, 1), ZIndex: 60 });
		this.targetTop = target();
		this.targetBottom = target();
		this.items.push(this.targetTop, this.targetBottom);
	}

	set(on: boolean, pw: number, ph: number): void {
		this.on = on;
		if (on && !this.built) this.build();
		for (const g of this.items) g.Visible = on;
		for (const st of this.strokes) st.Enabled = on;
		this.update(pw, ph);
	}

	/**
	 * Outline the content (call when debug is on and the content may have changed): every text label
	 * in magenta, `boxes` (the window's spec boxes) in orange. Already outlined objects are skipped.
	 */
	outlineContent(content: GuiObject, boxes: readonly GuiObject[] = []): void {
		if (!this.on) return;
		this.strokes = this.strokes.filter((st) => st.Parent !== undefined);
		const add = (g: GuiObject, color: Color3) => {
			if (g.FindFirstChild("DebugStroke")) return;
			const st = strokeOutline(g, color);
			if (st) this.strokes.push(st);
		};
		for (const b of boxes) add(b, ORANGE);
		for (const d of content.GetDescendants()) if (d.IsA("TextLabel")) add(d, MAGENTA);
	}

	/** Keep the target lines on y 17 and H − 17 for the current panel size. */
	update(pw: number, ph: number): void {
		if (!this.on || !this.targetTop || !this.targetBottom) return;
		const t = frameTargets(pw, ph);
		this.targetTop.Position = UDim2.fromOffset(-62, t.lineTop);
		this.targetBottom.Position = UDim2.fromOffset(-62, t.lineBottom);
	}
}
