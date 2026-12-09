// Effects for one animated rig, driven by its action starts and clip events.
// Runs on every client for every rig, so everyone sees everyone's effects.

import { ActionId } from "shared/Anim/Net";
import { ClipEventName } from "../Anim/Clip";
import { Rig } from "../Anim/Rig";
import { Weapon } from "../Anim/Weapon";
import { bling, charge, groundBurst, slashFx, splash, thrustStreak } from "./Combat";
import { groundUnder } from "./Kit";
import { ShadowStepFx } from "./ShadowStepFx";
import { dashBurst, RigWind } from "./Wind";

/** Landing harder than this (studs/s down) kicks up dust. */
const HARD_LANDING = 38;

export class RigFx {
	private readonly wind: RigWind;
	private readonly skill: ShadowStepFx;
	private hitIndex = 0;
	private wasGrounded = true;
	/** Set when an air slam starts; the landing burst plays on the next touchdown. */
	private slamUntil = 0;

	constructor(
		private readonly rig: Rig,
		private readonly weapon: Weapon,
	) {
		this.wind = new RigWind(rig.model);
		this.skill = new ShadowStepFx(rig, weapon, this.wind);
	}

	private ground(): Vector3 {
		return groundUnder(this.rig.root, this.rig.humanoid.HipHeight);
	}

	onStart(id: ActionId, target?: Model) {
		this.hitIndex = 0;
		this.skill.start(id === "ShadowStep" ? target : undefined);
		const root = this.rig.root;
		if (id === "Dash" || id === "Backstep") {
			const look = root.CFrame.LookVector;
			const flat = new Vector3(look.X, 0, look.Z).Unit;
			dashBurst(root, this.ground(), id === "Dash" ? flat : flat.mul(-1));
			this.wind.boost(id === "Dash" ? 0.45 : 0.3);
		} else if (id === "Rush") {
			const look = root.CFrame.LookVector;
			dashBurst(root, this.ground(), new Vector3(look.X, 0, look.Z).Unit);
			this.wind.boost(0.5);
		} else if (id === "AirSlam") {
			// Only ever starts airborne, so the next touchdown is the slam.
			this.slamUntil = os.clock() + 1.6;
		} else if (id === "Heavy") {
			task.delay(0.05, () => {
				const tip = this.weapon.tipPosition();
				if (tip) charge(tip);
			});
		}
	}

	onEvent(id: ActionId, event: ClipEventName) {
		if (id === "ShadowStep") {
			this.skill.onEvent(event);
			return;
		}
		if (event === "hit") {
			const root = this.rig.root.CFrame;
			const tip = this.weapon.tipPosition();
			if (id === "Flurry") {
				this.flurryHit(root, tip);
				return;
			}
			if (id === "AirSlam") {
				// The crescent plays on touchdown (see step); in the air only the blade glints.
				if (tip) bling(tip, 1.1);
				return;
			}
			slashFx(id, this.hitIndex, root, tip);
			if (id === "Slash4") {
				thrustStreak(root.PointToWorldSpace(new Vector3(0.4, 0, -1)), root.LookVector);
				groundBurst(this.ground().add(root.LookVector.mul(2.5)), 1);
			} else if (id === "Slash3" && this.hitIndex === 1) {
				groundBurst(this.ground(), 0.8);
			} else if (id === "CrossCut" && this.hitIndex === 1) {
				// Re-flash the first diagonal so the two cuts read as an X, glint where they cross.
				slashFx(id, 0, root);
				bling(root.PointToWorldSpace(new Vector3(0, 1.2, -2.4)), 1.7, 0.03);
			}
			this.hitIndex++;
		} else if (event === "hop" && id === "Heavy") {
			groundBurst(this.ground(), 0.9);
			splash(this.ground().add(new Vector3(0, 0.5, 0)), 0.8);
		}
	}

	/** Flurry: two stabs (thrust streak + glint), then the outward cut. */
	private flurryHit(root: CFrame, tip?: Vector3) {
		if (this.hitIndex < 2) {
			const from = tip ?? root.PointToWorldSpace(new Vector3(0.3, 0.4, -1.5));
			thrustStreak(from.sub(root.LookVector.mul(0.8)), root.LookVector);
			bling(from.add(root.LookVector.mul(0.6)), 1.1);
			splash(from.add(root.LookVector.mul(1.2)), 0.55, 0.02);
		} else {
			slashFx("Flurry", 0, root, tip);
		}
		this.hitIndex++;
	}

	step(speed: number, grounded: boolean, lastImpact: number) {
		this.wind.step(speed, grounded);
		const landed = grounded && !this.wasGrounded;
		if (landed && os.clock() < this.slamUntil) {
			this.slamUntil = 0;
			const ground = this.ground();
			slashFx("AirSlam", 0, this.rig.root.CFrame);
			groundBurst(ground, 1.4);
			splash(ground.add(new Vector3(0, 0.4, 0)), 1.2);
			bling(ground.add(new Vector3(0, 0.8, 0)), 1.4, 0.02);
		} else if (landed && lastImpact > HARD_LANDING) {
			groundBurst(this.ground(), math.clamp(lastImpact / 70, 0.6, 1.2));
		}
		this.wasGrounded = grounded;
	}

	destroy() {
		this.skill.cleanup();
		this.wind.destroy();
	}
}
