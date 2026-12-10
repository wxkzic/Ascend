// src/shared/UI/Builder.ts
// Tiny instance builder + image helpers so all UI stays as code.
import type { UIImage } from "./Assets";

type Props<T extends Instance> = Partial<WritableInstanceProperties<T>>;

/** new Instance + props + children. Parent is set last. */
export function make<C extends keyof CreatableInstances>(
	className: C,
	props: Props<CreatableInstances[C]> = {},
	children: Instance[] = [],
): CreatableInstances[C] {
	const inst = new Instance(className);
	const writable = inst as unknown as Record<string, unknown>;
	let parent: unknown;
	for (const [key, value] of pairs(props as Record<string, unknown>)) {
		if (key === "Parent") parent = value;
		else writable[key] = value;
	}
	for (const child of children) child.Parent = inst;
	if (parent !== undefined) inst.Parent = parent as Instance;
	return inst;
}

/** Transparent container Frame. */
export function frame(props: Props<Frame> = {}, children: Instance[] = []): Frame {
	return make("Frame", { BackgroundTransparency: 1, BorderSizePixel: 0, ...props }, children);
}

export function uri(a: UIImage): string {
	return a.id === "" ? "" : `rbxassetid://${a.id}`;
}

const imageBase = (a: UIImage): Props<ImageLabel> => ({
	BackgroundTransparency: 1,
	BorderSizePixel: 0,
	Image: uri(a),
});

/** 9-slice image. SliceScale = 1 / scale so caps draw at design px. */
export function sliceImage(a: UIImage, props: Props<ImageLabel> = {}): ImageLabel {
	return make("ImageLabel", {
		...imageBase(a),
		ScaleType: Enum.ScaleType.Slice,
		SliceCenter: a.slice,
		SliceScale: 1 / a.scale,
		...props,
	});
}

/** Fixed-size image, drawn at px / scale design px unless a size is given. */
export function fixedImage(a: UIImage, props: Props<ImageLabel> = {}): ImageLabel {
	return make("ImageLabel", {
		...imageBase(a),
		Size: UDim2.fromOffset(a.px.X / a.scale, a.px.Y / a.scale),
		ScaleType: Enum.ScaleType.Stretch,
		...props,
	});
}

/** Tiled image (TileSize in design px). */
export function tileImage(a: UIImage, props: Props<ImageLabel> = {}): ImageLabel {
	const tile = a.tile ?? new Vector2(a.px.X / a.scale, a.px.Y / a.scale);
	return make("ImageLabel", {
		...imageBase(a),
		ScaleType: Enum.ScaleType.Tile,
		TileSize: UDim2.fromOffset(tile.X, tile.Y),
		...props,
	});
}

/** Plain image with an explicit ScaleType (Fit, Crop, Stretch). */
export function scaledImage(a: UIImage, scaleType: Enum.ScaleType, props: Props<ImageLabel> = {}): ImageLabel {
	return make("ImageLabel", { ...imageBase(a), ScaleType: scaleType, ...props });
}

/** Escape plain text for RichText. */
export function esc(s: string): string {
	const [out] = s
		.gsub("&", "&amp;")[0]
		.gsub("<", "&lt;")[0]
		.gsub(">", "&gt;")[0]
		.gsub('"', "&quot;")[0]
		.gsub("'", "&apos;");
	return out;
}

/** A horizontal-only 9-slice built from three plain strips. */
export interface HSlice {
	readonly frame: Frame;
	readonly strips: ImageLabel[];
}

/**
 * Horizontal-only slice: left cap | stretched centre | right cap, each an ImageLabel with
 * ImageRectOffset/ImageRectSize and ScaleType.Stretch. Height is always the natural px.Y / scale,
 * so the art can never be stretched vertically. Set the frame's width; the strips follow by Scale.
 */
export function hSliceImage(a: UIImage, props: Props<Frame> = {}): HSlice {
	const slice = a.slice ?? new Rect(0, 0, a.px.X, a.px.Y);
	const capL = slice.Min.X;
	const capR = a.px.X - slice.Max.X;
	const h = a.px.Y / a.scale;
	const holder = frame({ Size: UDim2.fromOffset(a.px.X / a.scale, h), ...props });
	const strip = (name: string, srcX: number, srcW: number, pos: UDim2, size: UDim2, anchor: Vector2) =>
		make("ImageLabel", {
			...imageBase(a),
			Name: name,
			ScaleType: Enum.ScaleType.Stretch,
			ImageRectOffset: new Vector2(srcX, 0),
			ImageRectSize: new Vector2(srcW, a.px.Y),
			AnchorPoint: anchor,
			Position: pos,
			Size: size,
			Parent: holder,
		});
	const strips = [
		strip("CapL", 0, capL, UDim2.fromOffset(0, 0), new UDim2(0, capL / a.scale, 0, h), Vector2.zero),
		strip(
			"Centre",
			capL,
			slice.Max.X - capL,
			UDim2.fromOffset(capL / a.scale, 0),
			new UDim2(1, -(capL + capR) / a.scale, 0, h),
			Vector2.zero,
		),
		strip("CapR", slice.Max.X, capR, UDim2.fromScale(1, 0), new UDim2(0, capR / a.scale, 0, h), new Vector2(1, 0)),
	];
	return { frame: holder, strips };
}

/**
 * Vertical-only slice: top cap | stretched middle | bottom cap, each an ImageLabel with
 * ImageRectOffset/ImageRectSize and ScaleType.Stretch. Width is always the natural px.X / scale,
 * so the art is never stretched or re-sliced horizontally. Set the frame's height; strips follow.
 */
export function vSliceImage(a: UIImage, props: Props<Frame> = {}): HSlice {
	const slice = a.slice ?? new Rect(0, 0, a.px.X, a.px.Y);
	const capT = slice.Min.Y;
	const capB = a.px.Y - slice.Max.Y;
	const w = a.px.X / a.scale;
	const holder = frame({ Size: UDim2.fromOffset(w, a.px.Y / a.scale), ...props });
	const strip = (name: string, srcY: number, srcH: number, pos: UDim2, size: UDim2, anchor: Vector2) =>
		make("ImageLabel", {
			...imageBase(a),
			Name: name,
			ScaleType: Enum.ScaleType.Stretch,
			ImageRectOffset: new Vector2(0, srcY),
			ImageRectSize: new Vector2(a.px.X, srcH),
			AnchorPoint: anchor,
			Position: pos,
			Size: size,
			Parent: holder,
		});
	const strips = [
		strip("CapT", 0, capT, UDim2.fromOffset(0, 0), new UDim2(0, w, 0, capT / a.scale), Vector2.zero),
		strip(
			"Middle",
			capT,
			slice.Max.Y - capT,
			UDim2.fromOffset(0, capT / a.scale),
			new UDim2(0, w, 1, -(capT + capB) / a.scale),
			Vector2.zero,
		),
		strip("CapB", slice.Max.Y, capB, UDim2.fromScale(0, 1), new UDim2(0, w, 0, capB / a.scale), new Vector2(0, 1)),
	];
	return { frame: holder, strips };
}

/** A vertical slice whose middle band repeats instead of stretching. */
export interface VRepeat extends HSlice {
	/** Make sure enough band copies exist for a holder `height` design px tall. Call after resizing. */
	fit(height: number): void;
}

/**
 * Like vSliceImage, but the middle band is stacked copies at natural height inside a clipping frame,
 * so a repeating pattern (slab scanlines) stays crisp at any height. Copies are made once, on demand.
 * The band height in PNG px should be a whole number of pattern periods.
 */
export function vRepeatImage(a: UIImage, props: Props<Frame> = {}): VRepeat {
	const slice = a.slice ?? new Rect(0, 0, a.px.X, a.px.Y);
	const capT = slice.Min.Y;
	const capB = a.px.Y - slice.Max.Y;
	const band = slice.Max.Y - capT;
	const w = a.px.X / a.scale;
	const bandH = band / a.scale;
	const holder = frame({ Size: UDim2.fromOffset(w, a.px.Y / a.scale), ...props });
	const strip = (name: string, srcY: number, srcH: number, extra: Props<ImageLabel>) =>
		make("ImageLabel", {
			...imageBase(a),
			Name: name,
			ScaleType: Enum.ScaleType.Stretch,
			ImageRectOffset: new Vector2(0, srcY),
			ImageRectSize: new Vector2(a.px.X, srcH),
			...extra,
		});
	const middle = frame({
		Name: "Middle",
		ClipsDescendants: true,
		Position: UDim2.fromOffset(0, capT / a.scale),
		Size: new UDim2(0, w, 1, -(capT + capB) / a.scale),
		Parent: holder,
	});
	const strips = [
		strip("CapT", 0, capT, { Size: UDim2.fromOffset(w, capT / a.scale), Parent: holder }),
		strip("CapB", slice.Max.Y, capB, {
			AnchorPoint: new Vector2(0, 1),
			Position: UDim2.fromScale(0, 1),
			Size: UDim2.fromOffset(w, capB / a.scale),
			Parent: holder,
		}),
	];
	let copies = 0;
	return {
		frame: holder,
		strips,
		fit(height: number) {
			const need = math.ceil(math.max(0, height - (capT + capB) / a.scale) / bandH);
			for (; copies < need; copies++) {
				strips.push(
					strip(`Band${copies + 1}`, capT, band, {
						Position: UDim2.fromOffset(0, copies * bandH),
						Size: UDim2.fromOffset(w, bandH),
						Parent: middle,
					}),
				);
			}
		},
	};
}
