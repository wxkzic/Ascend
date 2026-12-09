import { ActionId } from "shared/Anim/Net";
import { Clip, compileClip } from "../Clip";
import { Heavy, Slash1, Slash2, Slash3, Slash4 } from "./Dagger";
import { Backstep, Dash } from "./Movement";

export const Clips: Record<ActionId, Clip> = {
	Slash1: compileClip(Slash1),
	Slash2: compileClip(Slash2),
	Slash3: compileClip(Slash3),
	Slash4: compileClip(Slash4),
	Heavy: compileClip(Heavy),
	Dash: compileClip(Dash),
	Backstep: compileClip(Backstep),
};

export const COMBO: readonly ActionId[] = ["Slash1", "Slash2", "Slash3", "Slash4"];
