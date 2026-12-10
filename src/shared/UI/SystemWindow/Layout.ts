// src/shared/UI/SystemWindow/Layout.ts
// Lays the window layers out for a panel size and an open progress (Motion).
// Frame pieces are placed by their VISIBLE art: the mockup gives where the art must be, and the
// measured `body` / `lineY` in Assets.ts (tools/measure-art.py) give where the art sits in each PNG.
import { Assets, UIImage } from "../Assets";
import {
	BACK_INSET,
	BAR_GAP,
	BarParts,
	BODY_CLIP_MARGIN,
	ECHO_OFFSETS,
	GLOW,
	PANEL_X,
	PANEL_Y,
	PanelArt,
	SLAB_GAP,
	SLAB_INSET_Y,
	WindowParts,
} from "./Layers";

const S = Assets.Shared;

/** Distance from each image edge to its measured visible art, in design px. */
export interface Margins {
	readonly l: number;
	readonly t: number;
	readonly r: number;
	readonly b: number;
}

/** Margins to the art the layout aligns: the solid box where measured (slabs), else the visible body. */
export function margins(a: UIImage): Margins {
	const body = a.solid ?? a.body ?? new Rect(0, 0, a.px.X, a.px.Y);
	return {
		l: body.Min.X / a.scale,
		t: body.Min.Y / a.scale,
		r: (a.px.X - body.Max.X) / a.scale,
		b: (a.px.Y - body.Max.Y) / a.scale,
	};
}

/** Visible art width / height at the image's native size, in design px. */
const bodyWidth = (a: UIImage) => {
	const m = margins(a);
	return a.px.X / a.scale - m.l - m.r;
};

/**
 * Size and place an image so its visible art fills the box (x0, y0)–(x1, y1).
 * Valid for the frame pieces: their margins lie in the 9-slice caps, which never stretch.
 */
function placeBody(img: GuiObject, a: UIImage, x0: number, y0: number, x1: number, y1: number) {
	const m = margins(a);
	img.Position = UDim2.fromOffset(x0 - m.l, y0 - m.t);
	img.Size = UDim2.fromOffset(x1 - x0 + m.l + m.r, y1 - y0 + m.t + m.b);
}

/** Target boxes for the visible art (mockup geometry). Also used by the layout log. */
export function frameTargets(pw: number, ph: number) {
	const { X: W, Y: H } = windowSize(pw, ph);
	const slabW = bodyWidth(S.SideL);
	const slabWR = bodyWidth(S.SideR);
	const slabY0 = SLAB_INSET_Y;
	const slabY1 = H - SLAB_INSET_Y;
	return {
		back: [BACK_INSET.X, BACK_INSET.Y, W - BACK_INSET.X, H - BACK_INSET.Y],
		slabL: [PANEL_X - SLAB_GAP - slabW, slabY0, PANEL_X - SLAB_GAP, slabY1],
		slabR: [PANEL_X + pw + SLAB_GAP, slabY0, PANEL_X + pw + SLAB_GAP + slabWR, slabY1],
		lineTop: PANEL_Y - BAR_GAP,
		lineBottom: PANEL_Y + ph + BAR_GAP,
	} as const;
}

function layoutArt(a: PanelArt, pw: number, ph: number) {
	a.glass.Position = UDim2.fromOffset(GLOW, GLOW);
	a.glass.Size = UDim2.fromOffset(pw, ph);
	const side = 2.351 * math.min(pw, ph) * 0.42;
	a.ring.Size = UDim2.fromOffset(side, side);
	a.rulerL.Position = UDim2.fromOffset(0, 29);
	a.rulerL.Size = UDim2.fromOffset(12, ph - 58);
	a.rulerR.Position = UDim2.fromOffset(pw - 12, 29);
	a.rulerR.Size = UDim2.fromOffset(12, ph - 58);
}

/** Window size for a panel size. */
export const windowSize = (pw: number, ph: number) => new Vector2(pw + 126, ph + 84);

/** Width of one bar half (W/2 + 62), whole design px. */
const barHalf = (W: number) => math.round(W / 2 + 62);

/** Open-sequence progress. barX: bars drawn out (0 = point, 1 = full width). sep: bars split / body revealed. */
export interface Motion {
	barX: number;
	sep: number;
}

/** Y of a bar's line: window middle at sep 0, 25 px outside the panel at sep 1. */
export function barLineY(isTop: boolean, pw: number, ph: number, sep: number): number {
	const H = windowSize(pw, ph).Y;
	const t = frameTargets(pw, ph);
	const final = isTop ? t.lineTop : t.lineBottom;
	return H / 2 + (final - H / 2) * sep;
}

/**
 * Everything that depends on the open progress. Always computed from the CURRENT panel size,
 * so a refit during or after the open can never leave bars or the body clip at a stale height.
 */
export function layoutMotion(p: WindowParts, pw: number, ph: number, m: Motion): void {
	const { X: W, Y: H } = windowSize(pw, ph);
	p.bodyClip.Size = UDim2.fromOffset(W + BODY_CLIP_MARGIN.X, (H + BODY_CLIP_MARGIN.Y) * m.sep);
	const half = barHalf(W);
	for (const [bar, isTop] of [
		[p.barTop, true],
		[p.barBottom, false],
	] as [BarParts, boolean][]) {
		// Whole design px so the row and both clips can't land on different sub-pixel rows.
		bar.row.Position = new UDim2(0.5, 0, 0, math.round(barLineY(isTop, pw, ph, m.sep)));
		const w = math.round(half * m.barX);
		bar.clipL.Size = UDim2.fromOffset(w, bar.height);
		bar.clipR.Size = UDim2.fromOffset(w, bar.height);
	}
}

export function layoutLayers(p: WindowParts, pw: number, ph: number, m: Motion): void {
	const { X: W, Y: H } = windowSize(pw, ph);
	const t = frameTargets(pw, ph);
	p.root.Size = UDim2.fromOffset(W, H);
	p.bodyInner.Size = UDim2.fromOffset(W, H);

	// Echoes, border and boxes keep the artist's `pad` (their bounding boxes measure glow, not the line).
	const glowBox = UDim2.fromOffset(pw + GLOW * 2, ph + GLOW * 2);
	p.echoes.forEach((e, i) => {
		e.Size = glowBox;
		e.Position = UDim2.fromOffset(PANEL_X - GLOW + ECHO_OFFSETS[i].X, PANEL_Y - GLOW + ECHO_OFFSETS[i].Y);
	});

	const [bx0, by0, bx1, by1] = t.back;
	placeBody(p.backGlass, S.BackGlass, bx0, by0, bx1, by1);
	const ringSide = 2.321 * math.max(pw, ph) * 0.56;
	p.ringBack.Size = UDim2.fromOffset(ringSide, ringSide);
	const backPos = p.backGlass.Position;
	p.ringBack.Position = UDim2.fromOffset(W / 2 - backPos.X.Offset, H / 2 - backPos.Y.Offset);

	placeBody(p.sideL, S.SideL, t.slabL[0], t.slabL[1], t.slabL[2], t.slabL[3]);
	placeBody(p.sideR, S.SideR, t.slabR[0], t.slabR[1], t.slabR[2], t.slabR[3]);
	p.fitSides(p.sideL.Size.Y.Offset, p.sideR.Size.Y.Offset);

	p.group.Size = glowBox;
	layoutArt(p.art, pw, ph);
	p.sweep.Size = UDim2.fromOffset(pw, 51);
	p.content.Size = UDim2.fromOffset(pw, ph);
	for (const s of p.slices) layoutArt(s.art, pw, ph);
	for (const tint of p.tints) tint.Size = UDim2.fromScale(1, 1);

	const half = barHalf(W);
	for (const bar of [p.barTop, p.barBottom]) {
		bar.row.Size = UDim2.fromOffset(half * 2, 0);
		// Both halves lifted by the same whole-pixel line row, so every segment lands on the row together.
		bar.clipL.Position = new UDim2(0.5, 0, 0, -bar.lift);
		bar.clipR.Position = new UDim2(0.5, 0, 0, -bar.lift);
		bar.imageL.frame.Size = UDim2.fromOffset(half, bar.height);
		bar.imageR.frame.Size = UDim2.fromOffset(half, bar.height);
	}
	p.sparks.Size = UDim2.fromOffset(W, H);
	layoutMotion(p, pw, ph, m);
}
