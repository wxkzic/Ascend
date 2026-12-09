import { ActionId } from "shared/Anim/Net";
import { Clip, compileClip } from "../Clip";
import { CrossCut, Flurry } from "./Branches";
import { Heavy, Slash1, Slash2, Slash3, Slash4 } from "./Dagger";
import { Backstep, Dash } from "./Movement";
import { AirSlam, Rush } from "./Situational";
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
	Dash: compileClip(Dash),
	Backstep: compileClip(Backstep),
};

export const COMBO: readonly ActionId[] = ["Slash1", "Slash2", "Slash3", "Slash4"];
