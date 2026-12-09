// Combo branches for the dagger, triggered by M2 after light hits.
//   Flurry   - after the 1st or 2nd light hit (or Rush): two quick stabs and an outward cut.
//   CrossCut - after the 3rd light hit: an X of two diagonal cuts.
// Same axis conventions as Dagger.ts / Pose.ts.

import { ClipDef } from "../Clip";
import { stance } from "./Dagger";

export const Flurry: ClipDef = {
	name: "Flurry",
	length: 0.74,
	fadeIn: 0.04,
	fadeOut: 0.2,
	cancelAt: 0.58,
	snap: 1.7,
	legsFollowMove: 0.4,
	events: [
		{ t: 0.06, name: "lunge", value: 12 },
		{ t: 0.08, name: "trailOn" },
		{ t: 0.14, name: "hit" },
		{ t: 0.26, name: "lunge", value: 10 },
		{ t: 0.31, name: "hit" },
		{ t: 0.42, name: "lunge", value: 20 },
		{ t: 0.5, name: "hit" },
		{ t: 0.5, name: "shake", value: 0.35 },
		{ t: 0.6, name: "trailOff" },
	],
	keys: [
		{
			t: 0.07,
			ease: "outQuad",
			pose: {
				Root: [-8, -18, 0, 0, -0.32, 0],
				Waist: [-6, -16, 0],
				Neck: [10, 24, 0],
				RightShoulder: [0, 10, 78],
				RightElbow: [100, 0, 0],
				RightWrist: [0, 0, -10],
				LeftShoulder: [50, 0, -24],
				LeftElbow: [84, 0, 0],
				...stance(),
			},
		},
		// Stab one: straight out in front.
		{
			t: 0.14,
			ease: "outExpo",
			pose: {
				Root: [-12, 8, 0, 0, -0.36, 0],
				Waist: [-8, 18, 0],
				Neck: [12, -18, 0],
				RightShoulder: [0, 92, 92],
				RightElbow: [6, 0, 0],
				RightWrist: [0, 0, 8],
				LeftShoulder: [30, 0, -40],
				LeftElbow: [60, 0, 0],
			},
		},
		{
			t: 0.24,
			ease: "inOutQuad",
			pose: {
				Root: [-8, -10, 0, 0, -0.32, 0],
				Waist: [-6, -8, 0],
				Neck: [10, 14, 0],
				RightShoulder: [0, 34, 82],
				RightElbow: [96, 0, 0],
				RightWrist: [0, 0, -6],
			},
		},
		// Stab two: lower and across.
		{
			t: 0.31,
			ease: "outExpo",
			pose: {
				Root: [-14, 16, 0, 0, -0.42, 0],
				Waist: [-10, 26, -2],
				Neck: [14, -26, 0],
				RightShoulder: [0, 118, 104],
				RightElbow: [8, 0, 0],
				RightWrist: [0, 0, 12],
				LeftShoulder: [24, 0, -44],
				LeftElbow: [52, 0, 0],
			},
		},
		// Coil across the body for the outward cut.
		{
			t: 0.42,
			ease: "outQuad",
			pose: {
				Root: [-10, 22, 0, 0, -0.4, 0],
				Waist: [-8, 34, 0],
				Neck: [10, -34, 0],
				RightShoulder: [0, 150, 76],
				RightElbow: [104, 0, 0],
				RightWrist: [10, 0, 10],
				LeftShoulder: [36, 0, -38],
				LeftElbow: [72, 0, 0],
				...stance(),
			},
		},
		{
			t: 0.5,
			ease: "outQuart",
			pose: {
				Root: [-8, -24, 4, 0, -0.3, 0],
				Waist: [-4, -34, -6],
				Neck: [10, 38, 4],
				RightShoulder: [0, -18, 108],
				RightElbow: [14, 0, 0],
				RightWrist: [-10, 0, -22],
				LeftShoulder: [42, 0, -18],
				LeftElbow: [86, 0, 0],
			},
		},
		{
			t: 0.62,
			ease: "outCubic",
			pose: {
				Root: [-6, -28, 4, 0, -0.28, 0],
				Waist: [-4, -38, -6],
				Neck: [8, 40, 4],
				RightShoulder: [0, -26, 112],
				RightElbow: [30, 0, 0],
				RightWrist: [-8, 0, -20],
				LeftShoulder: [40, 0, -16],
				LeftElbow: [88, 0, 0],
				...stance(),
			},
		},
	],
};

export const CrossCut: ClipDef = {
	name: "CrossCut",
	length: 0.82,
	fadeIn: 0.05,
	fadeOut: 0.24,
	cancelAt: 0.6,
	snap: 1.55,
	legsFollowMove: 0.2,
	events: [
		{ t: 0.1, name: "lunge", value: 14 },
		{ t: 0.12, name: "trailOn" },
		{ t: 0.2, name: "hit" },
		{ t: 0.34, name: "lunge", value: 24 },
		{ t: 0.42, name: "hit" },
		{ t: 0.42, name: "shake", value: 0.55 },
		{ t: 0.52, name: "trailOff" },
	],
	keys: [
		// Blade high on the right.
		{
			t: 0.11,
			ease: "outCubic",
			pose: {
				Root: [-4, -20, 0, 0, -0.2, 0],
				Waist: [-2, -22, 0],
				Neck: [4, 28, 0],
				RightShoulder: [128, 0, 64],
				RightElbow: [70, 0, 0],
				RightWrist: [10, 0, 0],
				LeftShoulder: [46, 0, -26],
				LeftElbow: [80, 0, 0],
				...stance(),
			},
		},
		// Cut one: down to the low left.
		{
			t: 0.2,
			ease: "outQuart",
			pose: {
				Root: [-14, 22, 0, 0, -0.42, 0],
				Waist: [-10, 26, 0],
				Neck: [16, -24, 0],
				RightShoulder: [26, 0, -22],
				RightElbow: [18, 0, 0],
				RightWrist: [-6, 0, 0],
				LeftShoulder: [20, 0, -48],
				LeftElbow: [50, 0, 0],
			},
		},
		// Wind up high on the left.
		{
			t: 0.33,
			ease: "inOutQuad",
			pose: {
				Root: [-4, 18, 0, 0, -0.24, 0],
				Waist: [-2, 24, 0],
				Neck: [4, -26, 0],
				RightShoulder: [140, 0, -14],
				RightElbow: [84, 0, 0],
				RightWrist: [10, 0, 0],
				LeftShoulder: [40, 0, -30],
				LeftElbow: [76, 0, 0],
			},
		},
		// Cut two: down to the low right, crossing the first.
		{
			t: 0.42,
			ease: "outExpo",
			pose: {
				Root: [-16, -22, 0, 0, -0.5, 0],
				Waist: [-12, -26, 0],
				Neck: [18, 26, 0],
				RightShoulder: [16, 0, 58],
				RightElbow: [10, 0, 0],
				RightWrist: [-10, 0, 0],
				LeftShoulder: [52, 0, -20],
				LeftElbow: [90, 0, 0],
				RightHip: [-10, 16, 12],
				RightKnee: [-36, 0, 0],
				RightAnkle: [26, -8, -6],
				LeftHip: [50, -4, -8],
				LeftKnee: [-70, 0, 0],
				LeftAnkle: [20, 4, 6],
			},
		},
		{
			t: 0.62,
			ease: "outCubic",
			pose: {
				Root: [-12, -24, 0, 0, -0.46, 0],
				Waist: [-10, -28, 0],
				Neck: [16, 28, 0],
				RightShoulder: [10, 0, 62],
				RightElbow: [28, 0, 0],
				LeftShoulder: [48, 0, -20],
				LeftElbow: [88, 0, 0],
			},
		},
	],
};
