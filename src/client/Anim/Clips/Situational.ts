// Situational dagger attacks.
//   Rush    - M1 while sprinting: a passing low cut that carries you forward.
//   AirSlam - M1 or M2 in the air: blade raised, then a dive straight down.
// Same axis conventions as Dagger.ts / Pose.ts.

import { ClipDef } from "../Clip";

export const Rush: ClipDef = {
	name: "Rush",
	length: 0.62,
	fadeIn: 0.04,
	fadeOut: 0.2,
	cancelAt: 0.42,
	snap: 1.6,
	legsFollowMove: 0,
	events: [
		{ t: 0.06, name: "lunge", value: 64 },
		{ t: 0.08, name: "trailOn" },
		{ t: 0.19, name: "hit" },
		{ t: 0.19, name: "shake", value: 0.4 },
		{ t: 0.34, name: "trailOff" },
	],
	keys: [
		// Low, blade arm swept back, about to pass the target.
		{
			t: 0.07,
			ease: "outCubic",
			pose: {
				Root: [-30, -26, 0, 0, -0.55, 0],
				Waist: [-12, -20, 0],
				Neck: [34, 26, 0],
				RightShoulder: [-52, -12, 30],
				RightElbow: [20, 0, 0],
				RightWrist: [20, 0, 0],
				LeftShoulder: [40, 8, -24],
				LeftElbow: [70, 0, 0],
				RightHip: [-34, 6, 6],
				RightKnee: [-40, 0, 0],
				RightAnkle: [14, 0, 0],
				LeftHip: [66, -4, -6],
				LeftKnee: [-96, 0, 0],
				LeftAnkle: [24, 0, 0],
			},
		},
		// Low cut across the front as the body passes.
		{
			t: 0.19,
			ease: "outExpo",
			pose: {
				Root: [-24, 26, 0, 0, -0.6, 0],
				Waist: [-10, 30, 0],
				Neck: [28, -30, 0],
				RightShoulder: [0, 140, 84],
				RightElbow: [12, 0, 0],
				RightWrist: [0, 0, 18],
				LeftShoulder: [-30, 0, -50],
				LeftElbow: [20, 0, 0],
				RightHip: [50, 10, 10],
				RightKnee: [-90, 0, 0],
				RightAnkle: [30, 0, -6],
				LeftHip: [-20, -6, -8],
				LeftKnee: [-50, 0, 0],
				LeftAnkle: [20, 0, 6],
			},
		},
		{
			t: 0.42,
			ease: "outCubic",
			pose: {
				Root: [-14, 30, 0, 0, -0.5, 0],
				Waist: [-8, 34, 0],
				Neck: [18, -34, 0],
				RightShoulder: [0, 150, 76],
				RightElbow: [40, 0, 0],
				RightWrist: [0, 0, 20],
				LeftShoulder: [-20, 0, -44],
				LeftElbow: [30, 0, 0],
				RightHip: [40, 10, 10],
				RightKnee: [-76, 0, 0],
				RightAnkle: [30, 0, -6],
				LeftHip: [30, -6, -8],
				LeftKnee: [-64, 0, 0],
				LeftAnkle: [24, 0, 6],
			},
		},
	],
};

export const AirSlam: ClipDef = {
	name: "AirSlam",
	length: 0.62,
	fadeIn: 0.04,
	fadeOut: 0.22,
	cancelAt: 0.5,
	snap: 1.6,
	legsFollowMove: 0,
	events: [
		{ t: 0.02, name: "hop", value: 16 },
		{ t: 0.08, name: "trailOn" },
		{ t: 0.2, name: "hop", value: -110 },
		{ t: 0.22, name: "hit" },
		{ t: 0.26, name: "shake", value: 0.6 },
		{ t: 0.42, name: "trailOff" },
	],
	keys: [
		// Tucked, blade raised overhead.
		{
			t: 0.12,
			ease: "outCubic",
			pose: {
				Root: [14, 0, 0],
				Waist: [8, 0, 0],
				Neck: [-10, 0, 0],
				RightShoulder: [172, 0, 22],
				RightElbow: [64, 0, 0],
				RightWrist: [18, 0, 0],
				LeftShoulder: [60, 0, -40],
				LeftElbow: [40, 0, 0],
				RightHip: [74, 0, 6],
				RightKnee: [-112, 0, 0],
				RightAnkle: [10, 0, 0],
				LeftHip: [56, 0, -6],
				LeftKnee: [-104, 0, 0],
				LeftAnkle: [10, 0, 0],
			},
		},
		// Dive: blade driven down in front, legs reaching for the ground.
		{
			t: 0.22,
			ease: "outExpo",
			pose: {
				Root: [-30, 0, 0],
				Waist: [-16, 0, 0],
				Neck: [30, 0, 0],
				RightShoulder: [36, 0, 14],
				RightElbow: [8, 0, 0],
				RightWrist: [-16, 0, 0],
				LeftShoulder: [-30, 0, -48],
				LeftElbow: [20, 0, 0],
				RightHip: [10, 0, 6],
				RightKnee: [-30, 0, 0],
				RightAnkle: [-10, 0, 0],
				LeftHip: [40, 0, -6],
				LeftKnee: [-60, 0, 0],
				LeftAnkle: [0, 0, 0],
			},
		},
		// Landed low, blade in the ground in front.
		{
			t: 0.44,
			ease: "outCubic",
			pose: {
				Root: [-24, 0, 0, 0, -0.9, 0],
				Waist: [-18, 0, 0],
				Neck: [28, 0, 0],
				RightShoulder: [30, 0, 16],
				RightElbow: [14, 0, 0],
				LeftShoulder: [-20, 0, -50],
				LeftElbow: [24, 0, 0],
				RightHip: [70, 8, 8],
				RightKnee: [-110, 0, 0],
				RightAnkle: [40, 0, 0],
				LeftHip: [20, -8, -8],
				LeftKnee: [-90, 0, 0],
				LeftAnkle: [50, 0, 0],
			},
		},
	],
};
