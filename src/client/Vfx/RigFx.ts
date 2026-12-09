// Effects for one animated rig, driven by its action starts and clip events.
// Runs on every client for every rig, so everyone sees everyone's effects.

import { ActionId } from "shared/Anim/Net";
import { ClipEventName } from "../Anim/Clip";
import { Rig } from "../Anim/Rig";
import { Weapon } from "../Anim/Weapon";
import { charge, groundBurst, slashFx, splash, thrustStreak } from "./Combat";
import { groundUnder } from "./Kit";
import { dashBurst, RigWind } from "./Wind";

/** Landing harder than this (studs/s down) kicks up dust. */
const HARD_LANDING = 38;

export class RigFx {
	private readonly wind: RigWind;
	private hitIndex = 0;
	private wasGrounded = true;

	constructor(
		private readonly rig: Rig,
		private readonly weapon: Weapon,
	) {
		this.wind = new RigWind(rig.model);
	}

	private ground(): Vector3 {
		return groundUnder(this.rig.root, this.rig.humanoid.HipHeight);
	}

	onStart(id: ActionId) {
		this.hitIndex = 0;
		const root = this.rig.root;
		if (id === "Dash" || id === "Backstep") {
			const look = root.CFrame.LookVector;
			const flat = new Vector3(look.X, 0, look.Z).Unit;
			dashBurst(root, this.ground(), id === "Dash" ? flat : flat.mul(-1));
			this.wind.boost(id === "Dash" ? 0.45 : 0.3);
		} else if (id === "Heavy") {
			task.delay(0.05, () => {
				const tip = this.weapon.tipPosition();
				if (tip) charge(tip);
			});
		}
	}

	onEvent(id: ActionId, event: ClipEventName) {
		if (event === "hit") {
			const root = this.rig.root.CFrame;
			slashFx(id, this.hitIndex, root, this.weapon.tipPosition());
			if (id === "Slash4") {
				thrustStreak(root.PointToWorldSpace(new Vector3(0.4, 0, -1)), root.LookVector);
				groundBurst(this.ground().add(root.LookVector.mul(2.5)), 1);
			} else if (id === "Slash3" && this.hitIndex === 1) {
				groundBurst(this.ground(), 0.8);
			}
			this.hitIndex++;
		} else if (event === "hop" && id === "Heavy") {
			groundBurst(this.ground(), 0.9);
			splash(this.ground().add(new Vector3(0, 0.5, 0)), 0.8);
		}
	}

	step(speed: number, grounded: boolean, lastImpact: number) {
		this.wind.step(speed, grounded);
		if (grounded && !this.wasGrounded && lastImpact > HARD_LANDING) {
			groundBurst(this.ground(), math.clamp(lastImpact / 70, 0.6, 1.2));
		}
		this.wasGrounded = grounded;
	}

	destroy() {
		this.wind.destroy();
	}
}
