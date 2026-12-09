// Easing curves for keyframe interpolation. Each maps 0..1 to 0..1.

export type EaseName =
	| "linear"
	| "inQuad"
	| "outQuad"
	| "inOutQuad"
	| "outCubic"
	| "inOutCubic"
	| "outQuart"
	| "outExpo"
	| "inBack"
	| "outBack"
	| "inOutSine";

const C1 = 1.70158;
const C3 = C1 + 1;

export const Ease: Record<EaseName, (t: number) => number> = {
	linear: (t) => t,
	inQuad: (t) => t * t,
	outQuad: (t) => 1 - (1 - t) * (1 - t),
	inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
	outCubic: (t) => 1 - (1 - t) ** 3,
	inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
	// Snappy strikes: most of the travel happens in the first frames.
	outQuart: (t) => 1 - (1 - t) ** 4,
	outExpo: (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
	// Anticipation: pulls back slightly before moving.
	inBack: (t) => C3 * t * t * t - C1 * t * t,
	outBack: (t) => 1 + C3 * (t - 1) ** 3 + C1 * (t - 1) ** 2,
	inOutSine: (t) => -(math.cos(math.pi * t) - 1) / 2,
};

export function smoothstep(edge0: number, edge1: number, x: number): number {
	const t = math.clamp((x - edge0) / (edge1 - edge0), 0, 1);
	return t * t * (3 - 2 * t);
}
