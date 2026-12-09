// Procedural base poses: idle, combat guard, walk, run, sprint and airborne.
// Every function ADDS its pose, scaled by weight w, into `out`, so gaits can be
// blended by speed. ph is the gait phase in radians (one cycle = two steps).

import { JointName, Pose } from "./Pose";

function put(out: Pose, w: number, j: JointName, rx: number, ry: number, rz: number, px = 0, py = 0, pz = 0) {
	if (w === 0) return;
	const jp = out[j];
	jp.r = jp.r.add(new Vector3(rx * w, ry * w, rz * w));
	if (px !== 0 || py !== 0 || pz !== 0) jp.p = jp.p.add(new Vector3(px * w, py * w, pz * w));
}

/** Relaxed stance, breathing, slow weight shift. Dagger hangs in a reverse grip. */
export function idle(out: Pose, w: number, t: number) {
	const breath = math.sin(t * 2 * math.pi * 0.28);
	const sway = math.sin(t * 2 * math.pi * 0.11);
	put(out, w, "Root", 0, -10, sway * 1.2, sway * 0.03, -0.07 + breath * 0.012);
	put(out, w, "Waist", -3 + breath * 1.3, 8, -sway * 0.8);
	put(out, w, "Neck", 2 - breath * 0.9, 3, sway * 0.5);
	put(out, w, "RightShoulder", 6, -4, 9 + breath * 1.5);
	put(out, w, "RightElbow", 24 + breath * 2, 0, 0);
	put(out, w, "RightWrist", -6, 0, 4);
	put(out, w, "LeftShoulder", 4, 3, -8 - breath * 1.5);
	put(out, w, "LeftElbow", 15 + breath * 2, 0, 0);
	put(out, w, "LeftWrist", -4, 0, -3);
	put(out, w, "RightHip", 12, 8, 5 - sway);
	put(out, w, "RightKnee", -24, 0, 0);
	put(out, w, "RightAnkle", 12, -6, -5 + sway);
	put(out, w, "LeftHip", 16, -2, -6 - sway);
	put(out, w, "LeftKnee", -30, 0, 0);
	put(out, w, "LeftAnkle", 14, 2, 6 + sway);
}

/** Low, coiled ready stance used for a few seconds after fighting. */
export function guard(out: Pose, w: number, t: number) {
	const breath = math.sin(t * 2 * math.pi * 0.45);
	const bob = math.sin(t * 2 * math.pi * 0.9);
	put(out, w, "Root", -6, -28, 0, 0, -0.32 + bob * 0.025);
	put(out, w, "Waist", -10 + breath * 1.5, 16, 2);
	put(out, w, "Neck", 14, 12, -2);
	// Dagger arm forward and low, blade along the forearm.
	put(out, w, "RightShoulder", 38, -10, 22 + breath);
	put(out, w, "RightElbow", 78, 0, 0);
	put(out, w, "RightWrist", 10, 0, -12);
	// Lead hand up as a guard.
	put(out, w, "LeftShoulder", 52, 10, -18 - breath);
	put(out, w, "LeftElbow", 70, 0, 0);
	put(out, w, "LeftWrist", 6, 0, -8);
	put(out, w, "RightHip", -8, 22, 12);
	put(out, w, "RightKnee", -34, 0, 0);
	put(out, w, "RightAnkle", 24, -10, -8);
	put(out, w, "LeftHip", 40, -8, -8);
	put(out, w, "LeftKnee", -52, 0, 0);
	put(out, w, "LeftAnkle", 20, 6, 6);
}

export function walk(out: Pose, w: number, ph: number) {
	const s = math.sin(ph);
	const c = math.cos(ph);
	const c2 = math.cos(2 * ph);
	put(out, w, "Root", -2, 5 * s, 2 * s, 0, 0.05 * c2 - 0.05);
	put(out, w, "Waist", -3, -7 * s, -1.5 * s);
	put(out, w, "Neck", 4, 2 * s, 0);
	put(out, w, "RightShoulder", -16 * s + 2, -4, 7);
	put(out, w, "RightElbow", 24 + 10 * math.max(0, -s), 0, 0);
	put(out, w, "LeftShoulder", 18 * s + 2, 4, -7);
	put(out, w, "LeftElbow", 16 + 14 * math.max(0, s), 0, 0);
	put(out, w, "RightHip", 3 + 25 * s, 0, 2);
	put(out, w, "RightKnee", -(8 + 40 * math.max(0, c) ** 1.4), 0, 0);
	put(out, w, "RightAnkle", 10 * s + 6 * math.max(0, c), 0, 0);
	put(out, w, "LeftHip", 3 - 25 * s, 0, -2);
	put(out, w, "LeftKnee", -(8 + 40 * math.max(0, -c) ** 1.4), 0, 0);
	put(out, w, "LeftAnkle", -10 * s + 6 * math.max(0, -c), 0, 0);
}

/** Anime run: chest driven forward, free arm pumping hard, dagger arm trailing low behind. */
export function run(out: Pose, w: number, ph: number) {
	const s = math.sin(ph);
	const c = math.cos(ph);
	const c2 = math.cos(2 * ph);
	put(out, w, "Root", -20, 7 * s, 3 * s, 0, -0.14 * c2 - 0.16);
	put(out, w, "Waist", -6 - 2 * c2, -12 * s, -2 * s);
	put(out, w, "Neck", 22, 4 * s, 0);
	put(out, w, "RightShoulder", -40 + 8 * s, -12, 22);
	put(out, w, "RightElbow", 24 + 8 * math.max(0, s), 0, 0);
	put(out, w, "RightWrist", 18, 0, 0);
	put(out, w, "LeftShoulder", 10 + 52 * s, 6, -12);
	put(out, w, "LeftElbow", 82 + 18 * math.max(0, s), 0, 0);
	put(out, w, "RightHip", 16 + 50 * s, 0, 2);
	put(out, w, "RightKnee", -(22 + 88 * math.max(0, c) ** 1.2), 0, 0);
	put(out, w, "RightAnkle", 16 * s - 4, 0, 0);
	put(out, w, "LeftHip", 16 - 50 * s, 0, -2);
	put(out, w, "LeftKnee", -(22 + 88 * math.max(0, -c) ** 1.2), 0, 0);
	put(out, w, "LeftAnkle", -16 * s - 4, 0, 0);
}

/**
 * Anime sprint: body pitched hard forward, both arms swept straight back and
 * still (the dagger trailing), long low strides. The head stays level.
 */
export function sprint(out: Pose, w: number, ph: number) {
	const s = math.sin(ph);
	const c = math.cos(ph);
	const c2 = math.cos(2 * ph);
	put(out, w, "Root", -34, 4 * s, 2 * s, 0, -0.12 * c2 - 0.32);
	put(out, w, "Waist", -10, -6 * s, -1 * s);
	put(out, w, "Neck", 38, 2 * s, 0);
	put(out, w, "RightShoulder", -72 + 4 * s, -8, 20 + 2 * c2);
	put(out, w, "RightElbow", 8, 0, 0);
	put(out, w, "RightWrist", 72, 0, 0);
	put(out, w, "LeftShoulder", -72 - 4 * s, 8, -20 - 2 * c2);
	put(out, w, "LeftElbow", 8, 0, 0);
	put(out, w, "LeftWrist", 24, 0, 0);
	put(out, w, "RightHip", 30 + 62 * s, 0, 2);
	put(out, w, "RightKnee", -(30 + 100 * math.max(0, c) ** 1.1), 0, 0);
	put(out, w, "RightAnkle", 22 * s - 8, 0, 0);
	put(out, w, "LeftHip", 30 - 62 * s, 0, -2);
	put(out, w, "LeftKnee", -(30 + 100 * math.max(0, -c) ** 1.1), 0, 0);
	put(out, w, "LeftAnkle", -22 * s - 8, 0, 0);
}

/**
 * Airborne. rise and fall are 0..1 from vertical speed; with both at 0 this is
 * the apex pose (one knee tucked).
 */
export function air(out: Pose, w: number, rise: number, fall: number, t: number) {
	const flutter = math.sin(t * 2 * math.pi * 1.6) * fall;
	put(out, w, "Root", -6 + 8 * fall - 4 * rise, 0, 0);
	put(out, w, "Waist", -4 - 6 * rise + 4 * fall, 0, 0);
	put(out, w, "Neck", 6 + 4 * rise - 6 * fall, 0, 0);
	put(out, w, "RightShoulder", 25 + 15 * rise - 10 * fall, -6, 24 + 26 * fall + flutter * 4);
	put(out, w, "RightElbow", 40 - 10 * fall, 0, 0);
	put(out, w, "LeftShoulder", -8 + 20 * rise, 6, -28 - 26 * fall - flutter * 4);
	put(out, w, "LeftElbow", 28 + 10 * rise, 0, 0);
	put(out, w, "RightHip", 48 + 14 * rise - 30 * fall, 0, 4);
	put(out, w, "RightKnee", -78 - 14 * rise + 50 * fall, 0, 0);
	put(out, w, "RightAnkle", 8 - 14 * fall, 0, 0);
	put(out, w, "LeftHip", -6 + 4 * rise + 18 * fall, 0, -4);
	put(out, w, "LeftKnee", -34 + 4 * rise + 8 * fall, 0, 0);
	put(out, w, "LeftAnkle", -12 - 6 * fall, 0, 0);
}

/** Additive landing crouch. depth is 0..1. */
export function land(out: Pose, depth: number) {
	if (depth <= 0) return;
	put(out, depth, "Root", -10, 0, 0, 0, -0.85);
	put(out, depth, "Waist", -16, 0, 0);
	put(out, depth, "Neck", 18, 0, 0);
	put(out, depth, "RightShoulder", 10, 0, 22);
	put(out, depth, "LeftShoulder", 10, 0, -22);
	put(out, depth, "RightHip", 48, 0, 0);
	put(out, depth, "RightKnee", -86, 0, 0);
	put(out, depth, "RightAnkle", 38, 0, 0);
	put(out, depth, "LeftHip", 48, 0, 0);
	put(out, depth, "LeftKnee", -86, 0, 0);
	put(out, depth, "LeftAnkle", 38, 0, 0);
}
