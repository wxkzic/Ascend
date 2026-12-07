// src/shared/UI/SystemWindow/LayoutLog.ts
// Logs where the VISIBLE art really is (on-screen boxes + measured PNG bodies), in design px relative
// to the window box, next to the mockup targets. Checked from Output, no screenshots.
import { Assets, UIImage } from "../Assets";
import type { HSlice } from "../Builder";
import type { BarParts, WindowParts } from "./Layers";
import { frameTargets, margins, windowSize } from "./Layout";

const S = Assets.Shared;
const f1 = (n: number) => string.format("%.1f", n);

interface Box {
	readonly x0: number;
	readonly y0: number;
	readonly x1: number;
	readonly y1: number;
}

const fmt = (b: Box) => `(${f1(b.x0)}, ${f1(b.y0)})–(${f1(b.x1)}, ${f1(b.y1)})`;
const fmtArr = (a: readonly number[]) => `(${f1(a[0])}, ${f1(a[1])})–(${f1(a[2])}, ${f1(a[3])})`;
const bodyRect = (a: UIImage) => {
	const b = a.body;
	return b ? `[${b.Min.X}, ${b.Min.Y}, ${b.Max.X}, ${b.Max.Y}] px @${a.scale}x` : "none";
};

export function logLayout(p: WindowParts, pw: number, ph: number, scale: number): void {
	const origin = p.root.AbsolutePosition;
	const box = (g: GuiObject): Box => {
		const a = g.AbsolutePosition.sub(origin).div(scale);
		const s = g.AbsoluteSize.div(scale);
		return { x0: a.X, y0: a.Y, x1: a.X + s.X, y1: a.Y + s.Y };
	};
	/** On-screen image box shrunk by the measured margins = where the visible art is. */
	const visible = (g: GuiObject, a: UIImage): Box => {
		const b = box(g);
		const m = margins(a);
		return { x0: b.x0 + m.l, y0: b.y0 + m.t, x1: b.x1 - m.r, y1: b.y1 - m.b };
	};
	const { X: W, Y: H } = windowSize(pw, ph);
	const t = frameTargets(pw, ph);

	const panel = box(p.art.glass);
	const back = visible(p.backGlass, S.BackGlass);
	const slabL = visible(p.sideL, S.SideL);
	const slabR = visible(p.sideR, S.SideR);
	const topRow = box(p.barTop.row).y0;
	const bottomRow = box(p.barBottom.row).y0;
	const clipTopL = box(p.barTop.clipL).y0 + p.barTop.lineL;
	const clipTopR = box(p.barTop.clipR).y0 + p.barTop.lineR;
	const clipBotL = box(p.barBottom.clipL).y0 + p.barBottom.lineL;
	const clipBotR = box(p.barBottom.clipR).y0 + p.barBottom.lineR;

	print(
		[
			`[SystemUI] layout (design px, window box origin, UIScale ${string.format("%.3f", scale)})`,
			`  measured PNGs: BackGlass body ${bodyRect(S.BackGlass)} · SideL ${bodyRect(S.SideL)} · SideR ${bodyRect(S.SideR)}`,
			`  measured lines: BarTop L ${S.BarTopL.lineY}/R ${S.BarTopR.lineY} px · BarBottom L ${S.BarBottomL.lineY}/R ${S.BarBottomR.lineY} px (@2x)`,
			`  window     ${W}×${H} (mockup info: 646 wide)`,
			`  panel      ${fmt(panel)}   target (63, 42)–(${63 + pw}, ${42 + ph})`,
			`  back glass ${fmt(back)}   target ${fmtArr(t.back)} (mockup 0.22 em / tY)`,
			`  slab L art ${fmt(slabL)}   target ${fmtArr(t.slabL)}; gap to panel ${f1(panel.x0 - slabL.x1)} (mockup 7.65)`,
			`  slab R art ${fmt(slabR)}   target ${fmtArr(t.slabR)}; gap to panel ${f1(slabR.x0 - panel.x1)} (mockup 7.65)`,
			`  bar top    line ${f1(topRow)} (L ${f1(clipTopL)}, R ${f1(clipTopR)})   target ${f1(t.lineTop)}; ${f1(panel.y0 - topRow)} above panel (mockup 25)`,
			`  bar bottom line ${f1(bottomRow)} (L ${f1(clipBotL)}, R ${f1(clipBotR)})   target ${f1(t.lineBottom)}; ${f1(bottomRow - panel.y1)} below panel (mockup 25)`,
		].join("\n"),
	);
}

const f2 = (n: number) => string.format("%.2f", n);

/**
 * Live check of what Roblox draws for the bars: every strip's real AbsolutePosition/AbsoluteSize
 * (design px), ScaleType, ImageRect, AnchorPoint, and parent offsets, next to what the layout assumes.
 * Strips are Stretch with an explicit ImageRect, so drawn texture scale = AbsoluteSize / ImageRectSize.
 */
export function logBarsLive(p: WindowParts, scale: number): void {
	const origin = p.root.AbsolutePosition;
	const rel = (g: GuiObject) => g.AbsolutePosition.sub(origin).div(scale);
	const out: string[] = [`[SystemUI] bars live (design px, window box origin)`];
	for (const [name, bar, imgs] of [
		["top", p.barTop, [S.BarTopL, S.BarTopR]],
		["bottom", p.barBottom, [S.BarBottomL, S.BarBottomR]],
	] as [string, BarParts, UIImage[]][]) {
		out.push(
			`  ${name} row y ${f1(rel(bar.row).Y)} (Position ${tostring(bar.row.Position)}, Anchor ${tostring(bar.row.AnchorPoint)})`,
		);
		for (const [side, half, clip, line, a] of [
			["L", bar.imageL, bar.clipL, bar.lineL, imgs[0]],
			["R", bar.imageR, bar.clipR, bar.lineR, imgs[1]],
		] as [string, HSlice, Frame, number, UIImage][]) {
			const hp = rel(half.frame);
			const hs = half.frame.AbsoluteSize.div(scale);
			const assumedH = a.px.Y / a.scale;
			out.push(
				`    half ${side}: clip y ${f1(rel(clip).Y)} (Position ${tostring(clip.Position)}, Anchor ${tostring(clip.AnchorPoint)}, ClipsDescendants ${clip.ClipsDescendants}) · frame (${f1(hp.X)}, ${f1(hp.Y)}) ${f1(hs.X)}×${f1(hs.Y)}, assumed height ${f1(assumedH)} · drawn line y ${f1(hp.Y + (line * hs.Y) / assumedH)}`,
			);
			for (const s of half.strips) {
				const sp = rel(s);
				const ss = s.AbsoluteSize.div(scale);
				const vScale = s.ImageRectSize.Y > 0 ? ss.Y / (s.ImageRectSize.Y / a.scale) : 0;
				const flag = math.abs(vScale - 1) > 0.01 ? "  <-- STRETCHED VERTICALLY" : "";
				out.push(
					`      ${s.Name}: (${f1(sp.X)}, ${f1(sp.Y)}) ${f1(ss.X)}×${f1(ss.Y)} · ${s.ScaleType.Name} · rect ${tostring(s.ImageRectOffset)} + ${tostring(s.ImageRectSize)} · Anchor ${tostring(s.AnchorPoint)} · vertical scale ${f2(vScale)}${flag}`,
				);
			}
		}
	}
	print(out.join("\n"));
}

/**
 * Live check of the side slabs after the open: holder + every strip's real box (design px),
 * ScaleType, ImageRect, ImageTransparency, ImageColor3, ZIndex, horizontal scale (should be 1.00),
 * and the ZIndex of the back glass they must draw above.
 */
export function logSlabsLive(p: WindowParts, scale: number): void {
	const origin = p.root.AbsolutePosition;
	const rel = (g: GuiObject) => g.AbsolutePosition.sub(origin).div(scale);
	const out: string[] = [
		`[SystemUI] slabs live (design px) · back glass ZIndex ${p.backGlass.ZIndex}, ImageTransparency ${p.backGlass.ImageTransparency}`,
	];
	for (const [side, holder, a] of [
		["L", p.sideL, S.SideL],
		["R", p.sideR, S.SideR],
	] as [string, Frame, UIImage][]) {
		const hp = rel(holder);
		const hs = holder.AbsoluteSize.div(scale);
		const above = holder.ZIndex > p.backGlass.ZIndex && holder.Parent === p.backGlass.Parent;
		out.push(
			`  slab ${side}: holder (${f1(hp.X)}, ${f1(hp.Y)}) ${f1(hs.X)}×${f1(hs.Y)} · ZIndex ${holder.ZIndex} (${above ? "above" : "NOT above"} back glass) · Visible ${holder.Visible}`,
		);
		for (const s of holder.GetChildren()) {
			if (!s.IsA("ImageLabel")) continue;
			const sp = rel(s);
			const ss = s.AbsoluteSize.div(scale);
			const hScale = s.ImageRectSize.X > 0 ? ss.X / (s.ImageRectSize.X / a.scale) : 0;
			const flag = math.abs(hScale - 1) > 0.01 ? "  <-- STRETCHED HORIZONTALLY" : "";
			out.push(
				`    ${s.Name}: (${f1(sp.X)}, ${f1(sp.Y)}) ${f1(ss.X)}×${f1(ss.Y)} · ${s.ScaleType.Name} · rect ${tostring(s.ImageRectOffset)} + ${tostring(s.ImageRectSize)} · ImageTransparency ${s.ImageTransparency} · ImageColor3 ${s.ImageColor3.ToHex()} · ZIndex ${s.ZIndex} · horizontal scale ${f2(hScale)}${flag}`,
			);
		}
	}
	print(out.join("\n"));
}
