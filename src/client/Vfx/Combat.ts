// Dagger move effects. Each hit is one emit whose layers die at different
// times: flash and bling first, then crescent and core, then sparks walking the
// arc, then a dark tail. Light by design: a hit is ~8-14 small emitters.

import { ActionId } from "shared/Anim/Net";
import { cseq, emitAt, flatAim, frameUp, Layer, Palette, seq } from "./Kit";

/** Where a move's crescent sits, in the rig root's local space. */
interface SlashShape {
	center: Vector3;
	normal: Vector3;
	/** Which way the arc bulges (the middle of the swing). */
	bulge: Vector3;
	size: number;
	/** Sweep direction seen from the normal side: 1 = counter-clockwise. */
	sweep: 1 | -1;
	heavy?: boolean;
}

const UP = new Vector3(0, 1, 0);
const FWD = new Vector3(0, 0, -1);
const BACK = new Vector3(0, 0, 1);

function tilt(normal: Vector3, axis: Vector3, deg: number): Vector3 {
	return CFrame.fromAxisAngle(axis, math.rad(deg)).VectorToWorldSpace(normal);
}

/** Per hit: Slash3 and others can have several (index = hit number within the move). */
const SHAPES: Partial<Record<ActionId, SlashShape[]>> = {
	// Hook slash right -> left, chest height, rolled a little.
	Slash1: [{ center: new Vector3(0, 0.5, -0.6), normal: tilt(UP, FWD, -22), bulge: FWD, size: 11, sweep: 1 }],
	// Rising backhand left -> right.
	Slash2: [{ center: new Vector3(0.2, 0.9, -0.6), normal: tilt(UP, FWD, 38), bulge: FWD, size: 11, sweep: -1 }],
	// Low spinning cut: front arc, then back arc.
	Slash3: [
		{ center: new Vector3(0, -0.3, 0), normal: UP, bulge: FWD, size: 12.5, sweep: 1 },
		{ center: new Vector3(0, -0.25, 0), normal: tilt(UP, FWD, 6), bulge: BACK, size: 13, sweep: 1 },
	],
	// Overhead plunge: a vertical arc coming down in front.
	Slash4: [
		{
			center: new Vector3(0.3, 0.4, -1.2),
			normal: new Vector3(0.8, 0.15, 0.55),
			bulge: new Vector3(0, 0.55, -1),
			size: 9,
			sweep: 1,
			heavy: true,
		},
	],
	// Rising heavy: big vertical arc sweeping up the front.
	Heavy: [
		{
			center: new Vector3(0.4, 0.8, -0.8),
			normal: new Vector3(0.82, 0, 0.55),
			bulge: new Vector3(0, 0.7, -1),
			size: 13,
			sweep: -1,
			heavy: true,
		},
	],
};

function crescentLayers(rotation: number, size: number, heavy: boolean): Layer[] {
	const life = heavy ? 0.3 : 0.24;
	const flat = Enum.ParticleOrientation.VelocityPerpendicular;
	return [
		// Dark twin: same texture and angle, a step behind, lives a little longer (value).
		{
			tex: "Crescent",
			count: 1,
			lifetime: life * 1.15,
			orientation: flat,
			rotation,
			size: seq([0, size * 0.82], [0.25, size * 1.04], [1, size * 1.1]),
			transparency: seq([0, 0.35], [0.5, 0.6], [1, 1]),
			color: Palette.Ink,
			brightness: 1,
			lightEmission: 0,
			zOffset: -0.15,
		},
		// Violet body.
		{
			tex: "Crescent",
			count: 1,
			lifetime: life,
			orientation: flat,
			rotation,
			size: seq([0, size * 0.8], [0.2, size], [1, size * 1.06]),
			transparency: seq([0, 0], [0.45, 0.1], [1, 1]),
			color: cseq([0, Palette.Lavender], [0.3, Palette.Violet], [1, Palette.Indigo]),
			brightness: heavy ? 5 : 4,
			lightEmission: 0.4,
		},
		// White-hot edge line, gone first.
		{
			tex: "CrescentCore",
			count: 1,
			lifetime: life * 0.5,
			orientation: flat,
			rotation,
			size: seq([0, size * 0.85], [1, size * 1.02]),
			transparency: seq([0, 0], [0.6, 0.3], [1, 1]),
			color: Palette.White,
			brightness: heavy ? 8 : 5,
			lightEmission: 1,
			zOffset: 0.15,
		},
	];
}

/** Four-point "bling" glint plus a small soft flash. */
export function bling(pos: Vector3, scale = 1, delay = 0) {
	emitAt(new CFrame(pos), [
		{
			tex: "Glow",
			count: 1,
			delay,
			lifetime: 0.12,
			size: seq([0, 2.4 * scale], [1, 0.4 * scale]),
			transparency: seq([0, 0.35], [1, 1]),
			color: Palette.Violet,
			brightness: 3,
		},
		{
			tex: "Glint",
			count: 1,
			delay: delay + 0.02,
			lifetime: 0.26,
			rotation: [-15, 15],
			rotSpeed: [60, 120],
			size: seq([0, 0], [0.18, 3.2 * scale], [1, 0]),
			transparency: seq([0, 0], [0.7, 0.2], [1, 1]),
			color: cseq([0, Palette.White], [1, Palette.Lavender]),
			brightness: 6,
			zOffset: 0.5,
		},
	]);
}

/** Splinter splash with a few spark needles thrown out of it. */
export function splash(pos: Vector3, scale = 1, delay = 0) {
	emitAt(frameUp(pos, UP), [
		{
			tex: "Splash",
			count: 1,
			delay,
			lifetime: 0.34,
			size: seq([0, 3.6 * scale], [1, 4.4 * scale]),
			transparency: seq([0, 0], [1, 0.3]),
			color: cseq([0, Palette.Lavender], [1, Palette.Violet]),
			brightness: 3,
			lightEmission: 0.5,
		},
		{
			tex: "Spark",
			count: math.round(7 * scale),
			delay: delay + 0.02,
			lifetime: [0.16, 0.3],
			orientation: Enum.ParticleOrientation.VelocityParallel,
			rotation: -90,
			speed: [28 * scale, 52 * scale],
			spread: 180,
			drag: 7,
			size: seq([0, 0.5 * scale], [1, 0]),
			squash: seq([0, -1.5], [1, -0.5]),
			transparency: seq([0, 0], [1, 0.4]),
			color: cseq([0, Palette.White], [1, Palette.Violet]),
			brightness: 5,
		},
	]);
}

/** Sparks shed along the arc, each point a beat after the last, so the eye follows the blade. */
function arcSparks(center: Vector3, normal: Vector3, bulge: Vector3, radius: number, sweep: number, heavy: boolean) {
	const d = bulge.sub(normal.mul(normal.Dot(bulge))).Unit;
	const side = normal.Cross(d).Unit.mul(sweep);
	const points = 5;
	for (let i = 0; i < points; i++) {
		const a = math.rad(-70 + (140 * i) / (points - 1));
		const dir = d.mul(math.cos(a)).add(side.mul(math.sin(a)));
		emitAt(frameUp(center.add(dir.mul(radius)), dir), [
			{
				tex: "Spark",
				count: heavy ? 3 : 2,
				delay: i * 0.03,
				lifetime: [0.14, 0.26],
				orientation: Enum.ParticleOrientation.VelocityParallel,
				rotation: -90,
				speed: [18, 34],
				spread: 40,
				drag: 8,
				size: seq([0, 0.35], [1, 0]),
				squash: seq([0, -1.2], [1, -0.4]),
				transparency: seq([0, 0], [1, 0.5]),
				color: cseq([0, Palette.White], [1, Palette.Lavender]),
				brightness: 4,
			},
		]);
	}
}

/** The crescent for hit number `index` of a move. Returns false if the move has none. */
export function slashFx(id: ActionId, index: number, root: CFrame, bladeTip?: Vector3): boolean {
	const shapes = SHAPES[id];
	const shape = shapes?.[math.min(index, shapes.size() - 1)];
	if (!shape) return false;
	const center = root.PointToWorldSpace(shape.center);
	const [normal, rotation] = flatAim(root.VectorToWorldSpace(shape.normal), root.VectorToWorldSpace(shape.bulge));
	emitAt(frameUp(center, normal), crescentLayers(rotation, shape.size, shape.heavy === true));
	const bulge = root.VectorToWorldSpace(shape.bulge);
	const radius = shape.size * 0.36;
	arcSparks(center, normal, bulge, radius, shape.sweep, shape.heavy === true);
	const tip = bladeTip ?? center.add(bulge.Unit.mul(radius));
	bling(tip, shape.heavy ? 1.3 : 0.9, 0.01);
	splash(center.add(bulge.Unit.mul(radius * 0.9)), shape.heavy ? 1.2 : 0.75, 0.04);
	return true;
}

/** Flat shock ring and dust at a ground point (finisher, heavy launch, hard landings). */
export function groundBurst(pos: Vector3, scale = 1) {
	emitAt(frameUp(pos.add(new Vector3(0, 0.15, 0)), UP), [
		{
			tex: "Ring",
			count: 1,
			lifetime: 0.32,
			orientation: Enum.ParticleOrientation.VelocityPerpendicular,
			size: seq([0, 1.5 * scale], [0.4, 8 * scale], [1, 10 * scale]),
			transparency: seq([0, 0.1], [1, 1]),
			color: cseq([0, Palette.White], [1, Palette.Lavender]),
			brightness: 2,
		},
		{
			tex: "Dust",
			count: math.round(4 * scale),
			delay: 0.03,
			lifetime: [0.7, 1],
			speed: [6 * scale, 12 * scale],
			spread: 80,
			drag: 4,
			acceleration: new Vector3(0, 1.5, 0),
			size: seq([0, 2.2 * scale], [1, 4.2 * scale]),
			transparency: seq([0, 0.35], [0.6, 0.55], [1, 1]),
			color: Palette.Dust,
			lightEmission: 0,
			timeScale: 0.85,
		},
	]);
}

/** Straight streak along a thrust. */
export function thrustStreak(from: Vector3, dir: Vector3) {
	emitAt(frameUp(from, dir), [
		{
			tex: "Spark",
			count: 1,
			lifetime: 0.1,
			orientation: Enum.ParticleOrientation.VelocityParallel,
			rotation: -90,
			speed: 80,
			size: seq([0, 1.6], [1, 0.6]),
			squash: seq([0, -3], [1, -2]),
			transparency: seq([0, 0], [1, 1]),
			color: Palette.White,
			brightness: 6,
		},
		{
			tex: "Spark",
			count: 3,
			delay: 0.02,
			lifetime: [0.12, 0.2],
			orientation: Enum.ParticleOrientation.VelocityParallel,
			rotation: -90,
			speed: [50, 70],
			spread: 6,
			size: seq([0, 0.8], [1, 0]),
			squash: seq([0, -2.5], [1, -1]),
			transparency: seq([0, 0.2], [1, 1]),
			color: Palette.Violet,
			brightness: 4,
		},
	]);
}

/** Inward glint before a heavy: a glow shrinking onto the blade. */
export function charge(pos: Vector3) {
	emitAt(new CFrame(pos), [
		{
			tex: "Glow",
			count: 1,
			lifetime: 0.2,
			size: seq([0, 4], [1, 0]),
			transparency: seq([0, 0.6], [1, 0.1]),
			color: Palette.Violet,
			brightness: 3,
		},
		{
			tex: "Glint",
			count: 1,
			delay: 0.16,
			lifetime: 0.18,
			rotation: 45,
			size: seq([0, 0], [0.3, 1.8], [1, 0]),
			transparency: seq([0, 0], [1, 0.3]),
			color: Palette.White,
			brightness: 6,
		},
	]);
}
