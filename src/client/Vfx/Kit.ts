// Small toolkit for one-shot particle effects: build emitters from a layer
// description, fire each layer once (with its own delay), clean up after.
// Effects are client-only and never affect gameplay.

import { Debris, Workspace } from "@rbxts/services";
import { FLIPBOOKS, tex, TexName } from "./Textures";

/** Shadow-violet palette. Nothing outside it. */
export const Palette = {
	White: Color3.fromRGB(255, 255, 255),
	Lavender: Color3.fromRGB(206, 190, 255),
	Violet: Color3.fromRGB(138, 92, 255),
	Indigo: Color3.fromRGB(58, 34, 140),
	Ink: Color3.fromRGB(14, 8, 32),
	Dust: Color3.fromRGB(156, 150, 170),
};

export type Range = number | [number, number];

export interface Layer {
	tex: TexName;
	count: number;
	delay?: number;
	lifetime: Range;
	size: NumberSequence;
	transparency: NumberSequence;
	color: Color3 | ColorSequence;
	brightness?: number;
	lightEmission?: number;
	zOffset?: number;
	orientation?: Enum.ParticleOrientation;
	rotation?: Range;
	rotSpeed?: Range;
	speed?: Range;
	/** Cone half-angle in degrees around the frame's up vector. */
	spread?: number;
	drag?: number;
	acceleration?: Vector3;
	squash?: NumberSequence;
	timeScale?: number;
}

export function seq(...points: [number, number][]): NumberSequence {
	return new NumberSequence(points.map(([t, v]) => new NumberSequenceKeypoint(t, v)));
}

export function cseq(...points: [number, Color3][]): ColorSequence {
	return new ColorSequence(points.map(([t, c]) => new ColorSequenceKeypoint(t, c)));
}

function range(r: Range): NumberRange {
	return typeIs(r, "number") ? new NumberRange(r) : new NumberRange(r[0], r[1]);
}

function maxOf(r: Range): number {
	return typeIs(r, "number") ? r : r[1];
}

const folder = new Instance("Folder");
folder.Name = "AscendVfx";
folder.Parent = Workspace;

/** A frame at `pos` whose up vector (the emission axis) is `up`. */
export function frameUp(pos: Vector3, up: Vector3): CFrame {
	const u = up.Unit;
	const helper = math.abs(u.Y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
	const right = helper.Cross(u).Unit;
	const back = right.Cross(u).Unit;
	return CFrame.fromMatrix(pos, right, u, back);
}

/**
 * Rotation (degrees) that makes a flat (VelocityPerpendicular) sprite drawn
 * "pointing up" point along `toward` in the plane with normal `normal`.
 * Engine rule (checked in Studio): the sprite's up is world-up projected onto
 * the plane, or -Z for a horizontal plane; +Rotation turns clockwise seen from
 * the normal side. Returns the normal flipped to the upper hemisphere too.
 */
export function flatAim(normal: Vector3, toward: Vector3): [Vector3, number] {
	let n = normal.Unit;
	if (n.Y < 0) n = n.mul(-1);
	let up = Vector3.yAxis.sub(n.mul(n.Y));
	up = up.Magnitude < 0.05 ? new Vector3(0, 0, -1) : up.Unit;
	const d = toward.sub(n.mul(n.Dot(toward))).Unit;
	const angle = math.atan2(up.Cross(d).Dot(n), up.Dot(d));
	return [n, -math.deg(angle)];
}

function build(layer: Layer): ParticleEmitter {
	const e = new Instance("ParticleEmitter");
	e.Enabled = false;
	e.Rate = 0;
	e.Texture = tex(layer.tex);
	if (FLIPBOOKS.has(layer.tex)) {
		e.FlipbookLayout = Enum.ParticleFlipbookLayout.Grid4x4;
		e.FlipbookMode = Enum.ParticleFlipbookMode.OneShot;
	}
	e.Lifetime = range(layer.lifetime);
	e.Size = layer.size;
	e.Transparency = layer.transparency;
	e.Color = typeIs(layer.color, "Color3") ? new ColorSequence(layer.color) : layer.color;
	e.Brightness = layer.brightness ?? 1;
	e.LightEmission = layer.lightEmission ?? 1;
	e.LightInfluence = 0;
	e.ZOffset = layer.zOffset ?? 0;
	e.Orientation = layer.orientation ?? Enum.ParticleOrientation.FacingCamera;
	e.Rotation = range(layer.rotation ?? [0, 360]);
	e.RotSpeed = range(layer.rotSpeed ?? 0);
	// A flat sprite needs a direction, so never a speed of exactly 0.
	e.Speed = range(layer.speed ?? 0.001);
	e.EmissionDirection = Enum.NormalId.Top;
	const spread = layer.spread ?? 0;
	e.SpreadAngle = new Vector2(spread, spread);
	e.Drag = layer.drag ?? 0;
	e.Acceleration = layer.acceleration ?? Vector3.zero;
	if (layer.squash) e.Squash = layer.squash;
	e.TimeScale = layer.timeScale ?? 1;
	return e;
}

/** Fires every layer once from a point. `cf.UpVector` is the emission axis / flat normal. */
export function emitAt(cf: CFrame, layers: Layer[]) {
	const part = new Instance("Part");
	part.Anchored = true;
	part.CanCollide = false;
	part.CanQuery = false;
	part.CanTouch = false;
	part.CastShadow = false;
	part.Transparency = 1;
	part.Size = new Vector3(0.1, 0.1, 0.1);
	part.CFrame = cf;
	const attachment = new Instance("Attachment");
	attachment.Parent = part;
	let lastEnd = 0;
	const immediate: [ParticleEmitter, number][] = [];
	for (const layer of layers) {
		const emitter = build(layer);
		emitter.Parent = attachment;
		const delay = layer.delay ?? 0;
		if (delay > 0) {
			task.delay(delay, () => {
				if (emitter.Parent) emitter.Emit(layer.count);
			});
		} else immediate.push([emitter, layer.count]);
		lastEnd = math.max(lastEnd, delay + maxOf(layer.lifetime) / (layer.timeScale ?? 1));
	}
	part.Parent = folder;
	for (const [emitter, count] of immediate) emitter.Emit(count);
	// Dev aid: set workspace attribute VfxHold = true to keep effects around while inspecting frozen particles.
	Debris.AddItem(part, lastEnd + 0.3 + (Workspace.GetAttribute("VfxHold") === true ? 30 : 0));
}

/** Ground point under a rig root (feet height). */
export function groundUnder(root: BasePart, hipHeight: number): Vector3 {
	return root.Position.sub(new Vector3(0, hipHeight + root.Size.Y / 2 - 0.1, 0));
}
