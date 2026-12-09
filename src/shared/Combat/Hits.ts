// When each attack connects and what it does. The server resolves hits from
// this table on its own clock; the client clips' "hit" events must sit at the
// same times (the client warns at startup if they drift - see Clips/index.ts).
// Shadow Step uses ShadowStep.Times / Damage in Anim/Config instead.

import { ActionId } from "shared/Anim/Net";

export interface HitSpec {
	/** Seconds after the action starts. */
	t: number;
	damage: number;
	/** Reach from the attacker's root, studs. */
	range: number;
	/** Half-angle of the cone in front of the attacker, degrees (180 = all around). */
	arc: number;
	/** Push on the mob away from the attacker, studs/s. */
	knock: number;
	/** Resolve when the attacker touches down instead of at t (air slam). */
	onLanding?: boolean;
}

const hit = (t: number, damage: number, range = 7.5, arc = 70, knock = 6): HitSpec => ({
	t,
	damage,
	range,
	arc,
	knock,
});

export const HITS: Partial<Record<ActionId, HitSpec[]>> = {
	Slash1: [hit(0.18, 8)],
	Slash2: [hit(0.17, 8)],
	Slash3: [hit(0.24, 6, 8, 180, 4), hit(0.34, 7, 8, 180, 8)],
	Slash4: [hit(0.28, 14, 9, 60, 22)],
	Heavy: [hit(0.33, 20, 8.5, 75, 26)],
	Flurry: [hit(0.14, 5, 7.5, 50, 3), hit(0.31, 5, 7.5, 50, 3), hit(0.5, 10, 8, 75, 14)],
	CrossCut: [hit(0.2, 10, 8, 65, 6), hit(0.42, 16, 8.5, 65, 20)],
	Rush: [hit(0.19, 12, 10, 80, 10)],
	// The dive starts at the clip's hit frame; damage lands around you on touchdown.
	AirSlam: [{ ...hit(0.22, 18, 9, 180, 18), onLanding: true }],
};
