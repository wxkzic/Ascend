// Keyframed action clips. Keys hold joint rotations in degrees (and optional
// offsets in studs). A joint not listed in a clip stays on the locomotion layer.

import { Ease, EaseName } from "./Ease";
import { JointName, JointPose } from "./Pose";

/** [rx, ry, rz] or [rx, ry, rz, px, py, pz] */
export type KeyValue = [number, number, number] | [number, number, number, number, number, number];

export interface Key {
	t: number;
	/** Curve used to arrive at this key from the previous one. */
	ease?: EaseName;
	pose: Partial<Record<JointName, KeyValue>>;
}

export type ClipEventName =
	| "trailOn"
	| "trailOff"
	/** Hit frame. Cosmetic hook for now; gameplay hits must be resolved on the server. */
	| "hit"
	/** Forward burst for the local player; value = studs/s. */
	| "lunge"
	/** Upward burst for the local player; value = studs/s. */
	| "hop"
	/** Camera shake on the local player; value = strength. */
	| "shake"
	/** Skill beats (Shadow Step): the dagger leaves the hand, the body vanishes,
	 * moves, reappears, and the hop back starts. */
	| "throw"
	| "vanish"
	| "blink"
	| "appear"
	| "retreat"
	/** Freeze the action for value seconds (hit-stop) and flash the screen. */
	| "hitstop";

export interface ClipEvent {
	t: number;
	name: ClipEventName;
	value?: number;
}

export interface ClipDef {
	name: string;
	length: number;
	fadeIn: number;
	fadeOut: number;
	/** Time after which another action may start. */
	cancelAt: number;
	keys: Key[];
	events?: ClipEvent[];
	/** Whole-body yaw spin applied after the springs, so a 360 never unwinds. */
	spin?: { from: number; to: number; deg: number; ease: EaseName };
	/** 0..1: how much the legs keep following locomotion while the rig moves. */
	legsFollowMove?: number;
	/** Multiplies joint spring frequency while this clip plays (higher = snappier). */
	snap?: number;
}

interface TrackKey {
	t: number;
	ease: (x: number) => number;
	r: Vector3;
	p: Vector3;
}

export interface Clip extends ClipDef {
	tracks: Map<JointName, TrackKey[]>;
}

export function compileClip(def: ClipDef): Clip {
	const tracks = new Map<JointName, TrackKey[]>();
	const sorted = [...def.keys].sort((a, b) => a.t < b.t);
	for (const key of sorted) {
		for (const [joint, v] of pairs(key.pose)) {
			const list = tracks.get(joint) ?? [];
			list.push({
				t: key.t,
				ease: Ease[key.ease ?? "inOutQuad"],
				r: new Vector3(v[0], v[1], v[2]),
				p: v.size() === 6 ? new Vector3(v[3], v[4], v[5]) : Vector3.zero,
			});
			tracks.set(joint, list);
		}
	}
	return { ...def, tracks };
}

export function sampleTrack(keys: TrackKey[], time: number): JointPose {
	const first = keys[0];
	if (time <= first.t || keys.size() === 1) return { r: first.r, p: first.p };
	for (let i = 1; i < keys.size(); i++) {
		const b = keys[i];
		if (time <= b.t) {
			const a = keys[i - 1];
			const alpha = b.ease((time - a.t) / math.max(b.t - a.t, 1e-4));
			return { r: a.r.Lerp(b.r, alpha), p: a.p.Lerp(b.p, alpha) };
		}
	}
	const last = keys[keys.size() - 1];
	return { r: last.r, p: last.p };
}

/** Layer weight at a time: fades in from 0, holds 1, fades out at the end. */
export function clipWeight(clip: Clip, time: number): number {
	const fadeIn = clip.fadeIn > 0 ? math.clamp(time / clip.fadeIn, 0, 1) : 1;
	const fadeOut = clip.fadeOut > 0 ? math.clamp((clip.length - time) / clip.fadeOut, 0, 1) : 1;
	return Ease.inOutSine(math.min(fadeIn, fadeOut));
}

export function spinAngle(clip: Clip, time: number): number {
	const spin = clip.spin;
	if (!spin) return 0;
	const a = math.clamp((time - spin.from) / (spin.to - spin.from), 0, 1);
	return spin.deg * Ease[spin.ease](a);
}
