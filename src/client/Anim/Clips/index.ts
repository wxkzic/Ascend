import { ActionId } from "shared/Anim/Net";
import { HITS } from "shared/Combat/Hits";
import { Clip, compileClip } from "../Clip";
import { CrossCut, Flurry } from "./Branches";
import { Heavy, Slash1, Slash2, Slash3, Slash4 } from "./Dagger";
import { Backstep, Dash } from "./Movement";
import { AirSlam, Rush } from "./Situational";
import { Hurt } from "./Reactions";
import { ShadowStepClip } from "./Skills";

export const Clips: Record<ActionId, Clip> = {
	Slash1: compileClip(Slash1),
	Slash2: compileClip(Slash2),
	Slash3: compileClip(Slash3),
	Slash4: compileClip(Slash4),
	Heavy: compileClip(Heavy),
	Flurry: compileClip(Flurry),
	CrossCut: compileClip(CrossCut),
	Rush: compileClip(Rush),
	AirSlam: compileClip(AirSlam),
	ShadowStep: compileClip(ShadowStepClip),
	Hurt: compileClip(Hurt),
	Dash: compileClip(Dash),
	Backstep: compileClip(Backstep),
};

export const COMBO: readonly ActionId[] = ["Slash1", "Slash2", "Slash3", "Slash4"];

// The server applies damage from shared/Combat/Hits on its own clock; warn if a
// clip's hit frames have drifted from that table.
for (const [id, specs] of pairs(HITS)) {
	const times = (Clips[id].events ?? []).filter((e) => e.name === "hit").map((e) => e.t);
	const drift = times.size() !== specs.size() || specs.some((s, i) => math.abs(s.t - times[i]) > 0.01);
	if (drift) warn(`[Anim] ${id}: clip hit frames (${times.join(", ")}) differ from shared/Combat/Hits`);
}
