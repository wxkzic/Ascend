// src/shared/UI/SystemWindow/Layers.ts
// Builds the holographic window layers once and lays them out for a panel size.
// Layer table and numbers: docs/ui/notification.md "Layers, back to front".
import { Assets, UIImage } from "../Assets";
import {
	fixedImage,
	frame,
	HSlice,
	hSliceImage,
	make,
	vRepeatImage,
	vSliceImage,
	scaledImage,
	sliceImage,
	tileImage,
} from "../Builder";
import { Colors } from "../Theme";

const S = Assets.Shared;
/** Panel box offset inside the window box. */
export const PANEL_X = 63;
export const PANEL_Y = 42;
/** Glow room around the panel (group, border, echoes). */
export const GLOW = 20;
export const ECHO_OFFSETS = [new Vector2(-19.6, -14.5), new Vector2(-39.1, -28.9)];
export const BODY_CLIP_MARGIN = new Vector2(240, 160);

// Mockup frame geometry (docs/ui/mockup.html, Holo.build; 1 em = 17 px). These are targets for the
// VISIBLE art; Layout.ts converts them to image boxes with the measured `body` / `lineY` in Assets.ts.
const EM = 17;
/** Bar line distance from the panel edge (tY = PANEL_Y − 25 = 17). */
export const BAR_GAP = 25;
/** Back glass visible box inset from the window box: 0.22 em sides, tY top/bottom. */
export const BACK_INSET = new Vector2(0.22 * EM, PANEL_Y - BAR_GAP);
/** Slab body to panel edge: P.x − 0.45 em in the mockup (7.65 px). */
export const SLAB_GAP = 0.45 * EM;
/** Slab body top/bottom inset from the window box: tY + bar thickness / 2 (0.29 em). */
export const SLAB_INSET_Y = PANEL_Y - BAR_GAP + 0.29 * EM;
const MAX_GLITCH_SLICES = 5;

/** Menu-size glass art (docs/ui/menu-frame-art.md), drawn as left / right halves. */
const M = Assets.Menu;

export interface LayerOptions {
	/**
	 * Large window (menus): menu-size back glass and panel glass (two halves each, only their plain bands
	 * stretch) and slabs that repeat their scanline band instead of stretching it.
	 */
	readonly menuArt?: boolean;
}

/** Panel art that also exists as glitch copies. */
export interface PanelArt {
	readonly glass: ImageLabel;
	readonly fx: ImageLabel;
	readonly ring: ImageLabel;
	readonly rulerL: ImageLabel;
	readonly rulerR: ImageLabel;
	readonly grain: ImageLabel;
	readonly border: ImageLabel;
}

export interface BarParts {
	readonly row: Frame;
	readonly clipL: Frame;
	readonly clipR: Frame;
	/** Horizontal-only slices (3 strips each), drawn at natural height. */
	readonly imageL: HSlice;
	readonly imageR: HSlice;
	/** Natural bar height in design px (px.Y / scale). */
	readonly height: number;
	readonly tipL: ImageLabel;
	readonly tipR: ImageLabel;
	/** Measured bright-line row (centre of the line band), in design px from the image top. Same for both halves. */
	readonly line: number;
	/** `line` snapped to whole design px: how far both halves are lifted so the line sits on the row. */
	readonly lift: number;
}

export interface GlitchSlice {
	readonly clip: Frame;
	readonly inner: Frame;
	readonly art: PanelArt;
}

export interface WindowParts {
	readonly root: Frame;
	readonly bodyClip: Frame;
	readonly bodyInner: Frame;
	readonly echoes: ImageLabel[];
	readonly backGlass: ImageLabel;
	readonly ringBack: ImageLabel;
	/** Side slabs: vertical-only slices at natural width. Holder frames. */
	readonly sideL: Frame;
	readonly sideR: Frame;
	readonly sideStrips: ImageLabel[];
	/** Call after resizing a slab (design px height): menus add band copies. No-op for stretched slabs. */
	readonly fitSides: (heightL: number, heightR: number) => void;
	readonly group: CanvasGroup;
	readonly art: PanelArt;
	readonly sweep: ImageLabel;
	readonly content: Frame;
	readonly slices: GlitchSlice[];
	readonly tints: ImageLabel[];
	readonly barTop: BarParts;
	readonly barBottom: BarParts;
	readonly sparks: Frame;
}

/** An image-less ImageLabel holding two Slice halves side by side, under its other children. */
function halvesImage(left: UIImage, right: UIImage, props: Partial<WritableInstanceProperties<ImageLabel>>): ImageLabel {
	const holder = make("ImageLabel", { BackgroundTransparency: 1, BorderSizePixel: 0, Image: "", ...props });
	sliceImage(left, { Name: "HalfL", Size: UDim2.fromScale(0.5, 1), ZIndex: 0, Parent: holder });
	sliceImage(right, { Name: "HalfR", Position: UDim2.fromScale(0.5, 0), Size: UDim2.fromScale(0.5, 1), ZIndex: 0, Parent: holder });
	return holder;
}

function buildArt(parent: Instance, zGlass: number, zBorder: number, menuArt: boolean): PanelArt {
	const glassProps = { Name: "Glass", ClipsDescendants: true, ZIndex: zGlass, Parent: parent };
	const glass = menuArt ? halvesImage(M.PanelGlassL, M.PanelGlassR, glassProps) : sliceImage(S.PanelGlass, glassProps);
	const fx = scaledImage(S.PanelFX, Enum.ScaleType.Crop, { Size: UDim2.fromScale(1, 1), ZIndex: 1, Parent: glass });
	const ring = scaledImage(S.RingPanel, Enum.ScaleType.Fit, {
		AnchorPoint: new Vector2(0.5, 0.5),
		Position: UDim2.fromScale(0.5, 0.5),
		ImageTransparency: 0.88,
		ZIndex: 2,
		Parent: glass,
	});
	const rulerL = tileImage(S.RulerTile, { ZIndex: 3, Parent: glass });
	const rulerR = tileImage(S.RulerTile, { ZIndex: 3, Rotation: 180, Parent: glass });
	const grain = tileImage(S.GrainScan, { Size: UDim2.fromScale(1, 1), ZIndex: 5, Parent: glass });
	const border = sliceImage(S.Border, {
		Name: "Border",
		Size: UDim2.fromScale(1, 1),
		ZIndex: zBorder,
		Parent: parent,
	});
	return { glass, fx, ring, rulerL, rulerR, grain, border };
}

/** Measured line row in design px. */
const lineOf = (a: typeof S.BarTopL) => (a.lineY ?? a.px.Y / 2) / a.scale;

/**
 * The row is a zero-height frame ON the bar line. Both halves (and so every cap / centre strip in them)
 * are lifted by ONE shared whole-pixel value, so they get identical Y values and can't round apart.
 */
function buildBar(parent: Instance, left: typeof S.BarTopL, right: typeof S.BarTopL): BarParts {
	const line = lineOf(left);
	if (math.abs(line - lineOf(right)) > 0.01)
		warn(`[SystemUI] bar halves disagree on lineY (${left.lineY} vs ${right.lineY}); re-run tools/measure-art.py`);
	const row = frame({ AnchorPoint: new Vector2(0.5, 0), ZIndex: 2, Parent: parent });
	const clipL = frame({
		AnchorPoint: new Vector2(1, 0),
		Position: UDim2.fromScale(0.5, 0),
		ClipsDescendants: true,
		Parent: row,
	});
	const clipR = frame({
		AnchorPoint: new Vector2(0, 0),
		Position: UDim2.fromScale(0.5, 0),
		ClipsDescendants: true,
		Parent: row,
	});
	const imageL = hSliceImage(left, {
		Name: "HalfL",
		AnchorPoint: new Vector2(1, 0),
		Position: UDim2.fromScale(1, 0),
		Parent: clipL,
	});
	const imageR = hSliceImage(right, { Name: "HalfR", Parent: clipR });
	const tip = () =>
		fixedImage(S.Spark, {
			AnchorPoint: new Vector2(0.5, 0.5),
			Size: UDim2.fromOffset(26, 26),
			ImageColor3: Colors.GlowCyan,
			ImageTransparency: 1,
			ZIndex: 3,
			Parent: row,
		});
	return {
		row,
		clipL,
		clipR,
		imageL,
		imageR,
		tipL: tip(),
		tipR: tip(),
		line,
		lift: math.round(line),
		height: math.round(math.max(left.px.Y / left.scale, right.px.Y / right.scale)),
	};
}

export function buildLayers(parent: Instance, opts: LayerOptions = {}): WindowParts {
	const root = frame({
		Name: "SystemWindow",
		AnchorPoint: new Vector2(0.5, 0.5),
		Position: UDim2.fromScale(0.5, 0.5),
		Visible: false,
		Parent: parent,
	});
	const bodyClip = frame({
		Name: "BodyClip",
		AnchorPoint: new Vector2(0.5, 0.5),
		Position: UDim2.fromScale(0.5, 0.5),
		ClipsDescendants: true,
		ZIndex: 1,
		Parent: root,
	});
	const bodyInner = frame({
		AnchorPoint: new Vector2(0.5, 0.5),
		Position: UDim2.fromScale(0.5, 0.5),
		Parent: bodyClip,
	});

	const echoes = [0.89, 0.95].map((transparency, i) =>
		sliceImage(S.PanelEcho, {
			Name: `Echo${i + 1}`,
			ImageTransparency: transparency,
			ZIndex: 2 - i,
			Parent: bodyInner,
		}),
	);
	const backProps = { Name: "BackGlass", ClipsDescendants: true, ZIndex: 3, Parent: bodyInner };
	const backGlass = opts.menuArt
		? halvesImage(M.BackGlassL, M.BackGlassR, backProps)
		: sliceImage(S.BackGlass, backProps);
	const ringBack = scaledImage(S.RingBack, Enum.ScaleType.Fit, {
		AnchorPoint: new Vector2(0.5, 0.5),
		ImageTransparency: 0.78,
		Parent: backGlass,
	});
	// Method signature (not a function property): VRepeat.fit is a method, so roblox-ts must pass `self`.
	const slab = (a: UIImage, name: string): HSlice & { fit?(height: number): void } => {
		const props = { Name: name, ZIndex: 4, Parent: bodyInner };
		return opts.menuArt ? vRepeatImage(a, props) : vSliceImage(a, props);
	};
	const sliceL = slab(S.SideL, "SideL");
	const sliceR = slab(S.SideR, "SideR");
	const sideL = sliceL.frame;
	const sideR = sliceR.frame;
	const sideStrips = [...sliceL.strips, ...sliceR.strips];
	const fitSides = (hL: number, hR: number) => {
		sliceL.fit?.(hL);
		sliceR.fit?.(hR);
	};

	const group = make("CanvasGroup", {
		Name: "PanelGroup",
		BackgroundTransparency: 1,
		BorderSizePixel: 0,
		Position: UDim2.fromOffset(PANEL_X - GLOW, PANEL_Y - GLOW),
		GroupTransparency: 1,
		ZIndex: 5,
		Parent: bodyInner,
	});
	const art = buildArt(group, 1, 3, opts.menuArt === true);
	const sweep = scaledImage(S.ScanSweep, Enum.ScaleType.Stretch, {
		ImageTransparency: 0.945,
		ZIndex: 4,
		Parent: art.glass,
	});
	const content = frame({ Name: "Content", Position: UDim2.fromOffset(GLOW, GLOW), ZIndex: 5, Parent: group });

	const slices: GlitchSlice[] = [];
	for (let i = 0; i < MAX_GLITCH_SLICES; i++) {
		const clip = frame({
			Name: "GlitchSlice",
			ClipsDescendants: true,
			Visible: false,
			ZIndex: 6,
			Interactable: false,
			Parent: group,
		});
		const inner = frame({ Size: UDim2.fromScale(1, 1), Parent: clip });
		slices.push({ clip, inner, art: buildArt(inner, 1, 3, opts.menuArt === true) });
	}
	const tints = [Colors.FringeRed, Colors.FringeCyan].map((color) =>
		sliceImage(S.Border, { ImageColor3: color, ImageTransparency: 0.6, Visible: false, ZIndex: 7, Parent: group }),
	);

	const barTop = buildBar(root, S.BarTopL, S.BarTopR);
	const barBottom = buildBar(root, S.BarBottomL, S.BarBottomR);
	const sparks = frame({ Name: "Sparks", ZIndex: 3, Parent: root });

	return {
		root,
		bodyClip,
		bodyInner,
		echoes,
		backGlass,
		ringBack,
		sideL,
		sideR,
		sideStrips,
		fitSides,
		group,
		art,
		sweep,
		content,
		slices,
		tints,
		barTop,
		barBottom,
		sparks,
	};
}
