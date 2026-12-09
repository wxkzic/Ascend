// Hit reactions, played locally on mobs when the server reports damage.
// Short and snappy so rapid hits re-trigger it cleanly.

import { ClipDef } from "../Clip";

export const Hurt: ClipDef = {
	name: "Hurt",
	length: 0.42,
	fadeIn: 0.03,
	fadeOut: 0.22,
	cancelAt: 0,
	snap: 1.9,
	legsFollowMove: 0,
	keys: [
		// Snapped back from the blow: chest up, head whipped, arms thrown out.
		{
			t: 0.06,
			ease: "outExpo",
			pose: {
				Root: [14, 10, 6, 0, -0.12, 0],
				Waist: [12, 12, -4],
				Neck: [-18, -14, 6],
				RightShoulder: [34, 0, 46],
				RightElbow: [46, 0, 0],
				LeftShoulder: [26, 0, -50],
				LeftElbow: [52, 0, 0],
				RightHip: [-10, 0, 6],
				RightKnee: [-24, 0, 0],
				RightAnkle: [8, 0, 0],
				LeftHip: [22, 0, -6],
				LeftKnee: [-40, 0, 0],
				LeftAnkle: [14, 0, 0],
			},
		},
		// Hunched recovery.
		{
			t: 0.24,
			ease: "outCubic",
			pose: {
				Root: [-10, 4, 2, 0, -0.2, 0],
				Waist: [-10, 4, 0],
				Neck: [12, -4, 0],
				RightShoulder: [20, 0, 24],
				RightElbow: [40, 0, 0],
				LeftShoulder: [24, 0, -26],
				LeftElbow: [44, 0, 0],
				RightHip: [16, 0, 6],
				RightKnee: [-36, 0, 0],
				RightAnkle: [18, 0, 0],
				LeftHip: [24, 0, -6],
				LeftKnee: [-40, 0, 0],
				LeftAnkle: [16, 0, 0],
			},
		},
	],
};
