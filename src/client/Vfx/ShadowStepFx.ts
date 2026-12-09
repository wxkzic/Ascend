// Shadow Step on one rig, on every client: throw, vanish, reappear behind the
// target, two cuts, hop back. Where the rig reappears is computed from the
// target (same rule the owner used to teleport), so remote clients place the
// arrival flash correctly even before the teleport has replicated.

import { ShadowStep } from "shared/Anim/Config";
import { ClipEventName } from "../Anim/Clip";
import { afterimage } from "../Anim/Fx";
import { Rig } from "../Anim/Rig";
import { behindCFrame, targetRoot } from "../Anim/Targeting";
import { Weapon } from "../Anim/Weapon";
import { bling, groundBurst, slashFx, splash } from "./Combat";
import { groundUnder } from "./Kit";
import { appearBurst, hitFlash, setBodyHidden, ThrownDagger, throwDagger, vanishBurst } from "./SkillFx";
import { dashBurst, RigWind } from "./Wind";

export class ShadowStepFx {
	private target?: Model;
	private dagger?: ThrownDagger;
	private hidden = false;
	private hitIndex = 0;

	constructor(
		private readonly rig: Rig,
		private readonly weapon: Weapon,
		private readonly wind: RigWind,
	) {}

	/** Called on every action start; anything left from an interrupted skill is undone. */
	start(target?: Model) {
		this.cleanup();
		this.target = target;
		this.hitIndex = 0;
	}

	private chest(): Vector3 | undefined {
		const root = this.target && targetRoot(this.target);
		return root?.Position.add(new Vector3(0, 0.6, 0));
	}

	private feet(): Vector3 {
		return groundUnder(this.rig.root, this.rig.humanoid.HipHeight);
	}

	onEvent(event: ClipEventName) {
		const root = this.rig.root;
		if (event === "throw") {
			const fallback = root.Position.add(root.CFrame.LookVector.mul(20));
			let last = this.chest() ?? fallback;
			this.dagger = throwDagger(
				this.weapon,
				() => {
					last = this.chest() ?? last;
					return last;
				},
				ShadowStep.Times.flight,
			);
		} else if (event === "vanish") {
			afterimage(this.rig.model);
			vanishBurst(this.feet());
			this.setHidden(true);
		} else if (event === "appear") {
			const tRoot = this.target && targetRoot(this.target);
			const height = this.rig.humanoid.HipHeight + root.Size.Y / 2;
			const at = tRoot ? behindCFrame(tRoot, this.rig.model, ShadowStep.Behind, height).Position : root.Position;
			appearBurst(at.sub(new Vector3(0, height, 0)));
			this.setHidden(false);
			this.dagger?.recall();
			this.dagger = undefined;
		} else if (event === "hit") {
			slashFx("ShadowStep", this.hitIndex, root.CFrame, this.weapon.tipPosition());
			if (this.target) hitFlash(this.target);
			const chest = this.chest();
			if (this.hitIndex === 1) {
				groundBurst(this.feet().add(root.CFrame.LookVector.mul(2)), 1.2);
				if (chest) {
					bling(chest, 1.8, 0.02);
					splash(chest, 1.1, 0.03);
				}
			} else if (chest) {
				splash(chest, 0.8, 0.02);
			}
			this.hitIndex++;
		} else if (event === "retreat") {
			const look = root.CFrame.LookVector;
			dashBurst(root, this.feet(), new Vector3(-look.X, 0, -look.Z).Unit);
			this.wind.boost(0.4);
		}
	}

	private setHidden(hidden: boolean) {
		this.hidden = hidden;
		setBodyHidden(this.rig.model, this.weapon.model, hidden);
	}

	cleanup() {
		if (this.hidden) this.setHidden(false);
		this.dagger?.recall();
		this.dagger = undefined;
	}
}
