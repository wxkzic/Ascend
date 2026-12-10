// src/shared/UI/Menu/MenuDebug.ts
// `/sysui debug` layout log for menu windows: named boxes next to their spec targets, and every
// image's placed box next to its measured art (body) and element box (placed minus pad).
// Registration is cheap (a table insert at build time); nothing is printed unless debug is on.
import type { UIImage } from "../Assets";
import { margins } from "../SystemWindow/Layout";

interface BoxEntry {
	readonly name: string;
	readonly gui: GuiObject;
	readonly origin: GuiObject;
	/** Spec box [x, y, w, h] relative to `origin`, design px. */
	readonly target?: readonly [number, number, number, number];
}

interface ImageEntry {
	readonly name: string;
	readonly img: ImageLabel;
	readonly asset: UIImage;
}

const boxes: BoxEntry[] = [];
const images: ImageEntry[] = [];
const f1 = (n: number) => string.format("%.1f", n);

function rel(g: GuiObject, origin: GuiObject, scale: number) {
	const p = g.AbsolutePosition.sub(origin.AbsolutePosition).div(scale);
	const s = g.AbsoluteSize.div(scale);
	return [p.X, p.Y, s.X, s.Y] as const;
}

const fmt = (b: readonly number[]) => `(${f1(b[0])}, ${f1(b[1])}) ${f1(b[2])}×${f1(b[3])}`;

export const MenuDebug = {
	/** Register a box to log. `target` is the spec box relative to `origin`. */
	box(name: string, gui: GuiObject, origin: GuiObject, target?: readonly [number, number, number, number]): void {
		boxes.push({ name, gui, origin, target });
	},
	/** Register an image to log against its measured art. */
	image(name: string, img: ImageLabel, asset: UIImage): void {
		images.push({ name, img, asset });
	},
	/** Registered boxes inside one window (outlined by the debug overlay). */
	boxesUnder(root: GuiObject): GuiObject[] {
		const out: GuiObject[] = [];
		for (const b of boxes) if (b.gui.IsDescendantOf(root)) out.push(b.gui);
		return out;
	},
	/** Print every registered box and image under `root` (one window). */
	print(title: string, root: GuiObject, content: GuiObject, scale: number): void {
		const out: string[] = [`[${title}] layout (design px; targets from docs/ui/status.md, ±1 is OK)`];
		for (const b of boxes) {
			if (!b.gui.IsDescendantOf(root)) continue;
			const got = rel(b.gui, b.origin, scale);
			if (!b.target) {
				out.push(`  ${b.name}: ${fmt(got)}`);
				continue;
			}
			let worst = 0;
			for (let i = 0; i < 4; i++) worst = math.max(worst, math.abs(got[i] - b.target[i]));
			const flag = worst > 1 ? `  <-- OFF by ${f1(worst)}` : "  OK";
			out.push(`  ${b.name}: ${fmt(got)}   target ${fmt(b.target)}${flag}`);
		}
		out.push(`[${title}] images (placed box · measured art body · element box = placed − pad), relative to content`);
		for (const e of images) {
			if (!e.img.IsDescendantOf(root) || !e.img.Visible) continue;
			const [x, y, w, h] = rel(e.img, content, scale);
			const m = margins(e.asset);
			const art = [x + m.l, y + m.t, w - m.l - m.r, h - m.t - m.b];
			const pad = e.asset.pad ?? 0;
			const el = [x + pad, y + pad, w - 2 * pad, h - 2 * pad];
			out.push(`  ${e.name}: placed ${fmt([x, y, w, h])} · art ${fmt(art)} · element ${fmt(el)}`);
		}
		print(out.join("\n"));
	},
};
