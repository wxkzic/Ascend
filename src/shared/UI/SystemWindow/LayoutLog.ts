// src/shared/UI/SystemWindow/LayoutLog.ts
// Logs where the VISIBLE art really is (on-screen boxes + measured PNG bodies), in design px relative
// to the window box, next to the mockup targets. Checked from Output, no screenshots.
import { Assets, UIImage } from "../Assets";
import type { HSlice } from "../Builder";
import type { BarParts, WindowParts } from "./Layers";
import { frameTargets, margins, windowSize } from "./Layout";
import { textScaleReport } from "./TextMetrics";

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
	const clipTopL = box(p.barTop.clipL).y0 + p.barTop.line;
	const clipTopR = box(p.barTop.clipR).y0 + p.barTop.line;
	const clipBotL = box(p.barBottom.clipL).y0 + p.barBottom.line;
	const clipBotR = box(p.barBottom.clipR).y0 + p.barBottom.line;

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
 * Live check of what Roblox draws for the bars: every segment (CapL / Centre / CapR of each half) with
 * its raw AbsolutePosition.Y in SCREEN px + the line row inside it (screen px) = the screen row its line
 * lands on. All segments of a bar must print the same row; any other row is flagged.
 * Also: design-px box, ScaleType, ImageRect and vertical scale (must be 1.00: bars never stretch vertically).
 */
export function logBarsLive(p: WindowParts, scale: number): void {
	const origin = p.root.AbsolutePosition;
	const rel = (g: GuiObject) => g.AbsolutePosition.sub(origin).div(scale);
	const out: string[] = [`[SystemUI] bars live (segment line rows in screen px; boxes in design px from window box)`];
	for (const [name, bar, imgs] of [
		["top", p.barTop, [S.BarTopL, S.BarTopR]],
		["bottom", p.barBottom, [S.BarBottomL, S.BarBottomR]],
	] as [string, BarParts, UIImage[]][]) {
		const rowY = bar.row.AbsolutePosition.Y;
		out.push(
			`  ${name}: row screen y ${f2(rowY)} · line row ${f2(bar.line)} design px (lift ${bar.lift}) · Position ${tostring(bar.row.Position)}`,
		);
		const rows: number[] = [];
		const lines: string[] = [];
		for (const [side, half, clip, a] of [
			["L", bar.imageL, bar.clipL, imgs[0]],
			["R", bar.imageR, bar.clipR, imgs[1]],
		] as [string, HSlice, Frame, UIImage][]) {
			lines.push(
				`    half ${side}: clip ${tostring(clip.Position)} · frame screen y ${f2(half.frame.AbsolutePosition.Y)}`,
			);
			const lineY = a.lineY ?? a.px.Y / 2;
			for (const s of half.strips) {
				const absY = s.AbsolutePosition.Y;
				const lineRow = (lineY / a.px.Y) * s.AbsoluteSize.Y;
				const at = absY + lineRow;
				rows.push(at);
				const sp = rel(s);
				const ss = s.AbsoluteSize.div(scale);
				const vScale = s.ImageRectSize.Y > 0 ? ss.Y / (s.ImageRectSize.Y / a.scale) : 0;
				const flag = math.abs(vScale - 1) > 0.01 ? "  <-- STRETCHED VERTICALLY" : "";
				lines.push(
					`      ${side}.${s.Name}: AbsolutePosition.Y ${f2(absY)} + line row ${f2(lineRow)} = ${f2(at)} · box (${f1(sp.X)}, ${f1(sp.Y)}) ${f1(ss.X)}×${f1(ss.Y)} · ${s.ScaleType.Name} · rect ${tostring(s.ImageRectOffset)} + ${tostring(s.ImageRectSize)} · vertical scale ${f2(vScale)}${flag}`,
				);
			}
		}
		let lo = math.huge;
		let hi = -math.huge;
		for (const r of rows) {
			lo = math.min(lo, r);
			hi = math.max(hi, r);
		}
		const ok = hi - lo < 0.01;
		for (const l of lines) out.push(l);
		out.push(
			`    => ${ok ? "OK" : "MISMATCH"}: segment lines span ${f2(lo)}–${f2(hi)} (${f2(hi - lo)} px)${ok ? "" : "  <-- STEP"}`,
		);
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
	// Menu glass halves: drawn size vs natural size (only the plain bands may stretch).
	const M = Assets.Menu;
	for (const [layer, holder, l, r] of [
		["back glass", p.backGlass, M.BackGlassL, M.BackGlassR],
		["panel glass", p.art.glass, M.PanelGlassL, M.PanelGlassR],
	] as [string, ImageLabel, UIImage, UIImage][]) {
		for (const [name, a] of [
			["HalfL", l],
			["HalfR", r],
		] as [string, UIImage][]) {
			const half = holder.FindFirstChild(name);
			if (!half || !half.IsA("ImageLabel")) continue;
			const hp = rel(half);
			const hs = half.AbsoluteSize.div(scale);
			const nat = a.px.div(a.scale);
			out.push(
				`  ${layer} ${name}: (${f1(hp.X)}, ${f1(hp.Y)}) ${f1(hs.X)}×${f1(hs.Y)} · natural ${f1(nat.X)}×${f1(nat.Y)} · band stretch ${f1(hs.X - nat.X)} / ${f1(hs.Y - nat.Y)} px`,
			);
		}
	}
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
			if (s.IsA("Frame") && s.Name === "Middle") {
				const mp = rel(s);
				const ms = s.AbsoluteSize.div(scale);
				const copies = s.GetChildren().filter((c) => c.IsA("ImageLabel")).size();
				out.push(`    Middle: (${f1(mp.X)}, ${f1(mp.Y)}) ${f1(ms.X)}×${f1(ms.Y)} · ${copies} band copies at natural height (repeat, not stretched)`);
				continue;
			}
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

/** Plain text of a label (RichText tags stripped), for the log. */
function plain(t: string): string {
	const [s] = t.gsub("<[^>]+>", "");
	return s.size() > 28 ? `${s.sub(1, 27)}…` : s;
}

/** Path of `g` below `root`, e.g. "Inner/Body/Main/Vitals/HP/TextLabel". */
function pathOf(g: Instance, root: Instance): string {
	const parts: string[] = [];
	let cur: Instance | undefined = g;
	while (cur && cur !== root) {
		parts.unshift(cur.Name);
		cur = cur.Parent;
	}
	return parts.join("/");
}

const shown = (g: GuiObject, root: GuiObject) => {
	let cur: Instance | undefined = g;
	while (cur && cur !== root) {
		if (cur.IsA("GuiObject") && !cur.Visible) return false;
		cur = cur.Parent;
	}
	return true;
};

/**
 * Text audit (design px): every visible label's box, TextSize and the size Roblox actually drew
 * (TextBounds). Flags text that overflows its box (would be cut by any clipping parent) or doesn't fit.
 */
export function logText(title: string, content: GuiObject, scale: number): void {
	const out: string[] = [];
	let flagged = 0;
	let count = 0;
	// TextBounds may be reported before or after UIScale: tell from a single-line label (bounds.Y = TextSize × LineHeight).
	let boundsScale = scale;
	for (const d of content.GetDescendants()) {
		if (d.IsA("TextLabel") && d.Text !== "" && !d.TextWrapped && d.TextBounds.Y > 0) {
			const r = d.TextBounds.Y / (d.TextSize * d.LineHeight);
			boundsScale = math.abs(r - 1) < math.abs(r - scale) ? 1 : scale;
			break;
		}
	}
	for (const d of content.GetDescendants()) {
		if (!d.IsA("TextLabel") || d.Text === "" || !shown(d, content)) continue;
		count++;
		const box = d.AbsoluteSize.div(scale);
		const drawn = d.TextBounds.div(boundsScale);
		const flags: string[] = [];
		if (!d.TextFits) flags.push("DOESN'T FIT");
		if (drawn.Y > box.Y + 0.5) flags.push(`taller than box by ${f1(drawn.Y - box.Y)}`);
		if (!d.TextWrapped && drawn.X > box.X + 0.5) flags.push(`wider than box by ${f1(drawn.X - box.X)}`);
		if (flags.size() > 0) flagged++;
		out.push(
			`  ${pathOf(d, content)} "${plain(d.Text)}": size ${d.TextSize} · box ${f1(box.X)}×${f1(box.Y)} · drawn ${f1(drawn.X)}×${f1(drawn.Y)}${flags.size() > 0 ? `  <-- ${flags.join(", ")}` : ""}`,
		);
	}
	out.unshift(
		`[${title}] text audit: ${count} labels, ${flagged} flagged (design px; drawn = TextBounds, reported ${boundsScale === 1 ? "before" : "after"} UIScale) · ${textScaleReport()}`,
	);
	print(out.join("\n"));
}
