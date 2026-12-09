// Dash (low forward burst, dagger trailing) and Backstep (hop back into a crouch).
// The physical movement is applied by the controller; these are poses only.

import { ClipDef } from "../Clip";

export const Dash: ClipDef = {
	name: "Dash",
	length: 0.36,
	fadeIn: 0.04,
	fadeOut: 0.18,
	cancelAt: 0.22,
	snap: 1.4,
	legsFollowMove: 0,
	keys: [
		{
			t: 0.06,
			ease: "outCubic",
			pose: {
				Root: [-34, 0, 0, 0, -0.45, 0],
				Waist: [-12, 0, 0],
				Neck: [36, 0, 0],
				RightShoulder: [-66, -16, 30],
				RightElbow: [10, 0, 0],
				RightWrist: [22, 0, 0],
				LeftShoulder: [30, 10, -22],
				LeftElbow: [64, 0, 0],
				RightHip: [-30, 0, 4],
				RightKnee: [-48, 0, 0],
				RightAnkle: [10, 0, 0],
				LeftHip: [64, 0, -4],
				LeftKnee: [-100, 0, 0],
				LeftAnkle: [22, 0, 0],
			},
		},
		{
			t: 0.24,
			ease: "linear",
			pose: {
				Root: [-30, 0, 0, 0, -0.42, 0],
				Waist: [-12, 0, 0],
				Neck: [32, 0, 0],
				RightShoulder: [-70, -16, 32],
				RightElbow: [12, 0, 0],
				LeftShoulder: [26, 10, -26],
				LeftElbow: [70, 0, 0],
				RightHip: [-34, 0, 4],
				RightKnee: [-40, 0, 0],
				LeftHip: [60, 0, -4],
				LeftKnee: [-94, 0, 0],
			},
		},
	],
};

export const Backstep: ClipDef = {
	name: "Backstep",
	length: 0.4,
	fadeIn: 0.04,
	fadeOut: 0.18,
	cancelAt: 0.26,
	snap: 1.3,
	legsFollowMove: 0,
	keys: [
		{
			t: 0.08,
			ease: "outCubic",
			pose: {
				Root: [14, 0, 0, 0, -0.1, 0],
				Waist: [4, 0, 0],
				Neck: [-12, 0, 0],
				RightShoulder: [34, -6, 32],
				RightElbow: [76, 0, 0],
				LeftShoulder: [44, 6, -30],
				LeftElbow: [66, 0, 0],
				RightHip: [40, 0, 6],
				RightKnee: [-70, 0, 0],
				RightAnkle: [-10, 0, 0],
				LeftHip: [22, 0, -6],
				LeftKnee: [-44, 0, 0],
				LeftAnkle: [-12, 0, 0],
			},
		},
		{
			t: 0.26,
			ease: "inOutQuad",
			pose: {
				Root: [-8, -10, 0, 0, -0.5, 0],
				Waist: [-10, 10, 0],
				Neck: [16, 4, 0],
				RightShoulder: [38, -8, 26],
				RightElbow: [80, 0, 0],
				LeftShoulder: [50, 8, -20],
				LeftElbow: [70, 0, 0],
				RightHip: [40, 10, 10],
				RightKnee: [-76, 0, 0],
				RightAnkle: [34, 0, -6],
				LeftHip: [46, -6, -8],
				LeftKnee: [-80, 0, 0],
				LeftAnkle: [32, 0, 6],
			},
		},
	],
};
