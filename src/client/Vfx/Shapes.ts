// Where each move's crescent sits, in the rig root's local space (-Z forward,
// +X right). One entry per "hit" event of the move, in order.

import { ActionId } from "shared/Anim/Net";

/** Where a move's crescent sits, in the rig root's local space. */
export interface SlashShape {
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
export const SHAPES: Partial<Record<ActionId, SlashShape[]>> = {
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
	// Flurry: the two stabs use thrust streaks; this is the closing outward cut.
	Flurry: [{ center: new Vector3(0.2, 0.6, -0.7), normal: tilt(UP, FWD, 14), bulge: FWD, size: 10.5, sweep: -1 }],
	// X-cut: two diagonals on a near-frontal plane ahead, so the X faces the camera
	// behind. Each crescent is offset against its bulge so both arc middles meet at
	// (0, 1.2, -2.4), where the strokes cross.
	CrossCut: [
		{
			center: new Vector3(2.2, -1, -2.4),
			normal: new Vector3(0, 0.3, 1),
			bulge: new Vector3(-1, 1, 0),
			size: 10,
			sweep: 1,
		},
		{
			center: new Vector3(-2.2, -1, -2.5),
			normal: new Vector3(0, 0.3, 1),
			bulge: new Vector3(1, 1, 0),
			size: 10.5,
			sweep: -1,
			heavy: true,
		},
	],
	// Rush: low, wide cut left behind as you pass.
	Rush: [{ center: new Vector3(0, -0.4, -0.8), normal: tilt(UP, FWD, -10), bulge: FWD, size: 13.5, sweep: 1 }],
	// Air slam: a vertical arc driven down in front.
	AirSlam: [
		{
			center: new Vector3(0.3, 0, -1.2),
			normal: new Vector3(0.8, 0.1, 0.6),
			bulge: new Vector3(0, -0.3, -1),
			size: 11,
			sweep: 1,
			heavy: true,
		},
	],
	// Shadow Step: a wide horizontal cut behind the target, then a big rising cut.
	ShadowStep: [
		{ center: new Vector3(0, 0.5, -1.2), normal: tilt(UP, FWD, -16), bulge: FWD, size: 13, sweep: 1 },
		{
			center: new Vector3(0.4, 0.9, -1.2),
			normal: new Vector3(0.82, 0, 0.55),
			bulge: new Vector3(0, 0.7, -1),
			size: 14.5,
			sweep: -1,
			heavy: true,
		},
	],
};
