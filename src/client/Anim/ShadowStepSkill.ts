// Local player's Shadow Step: picks the target, owns the cooldown, teleports
// behind the target on "blink", starts the hop back on "retreat", hit-stop and
// impact frame on the big cut, and cues the cinematic camera on every beat.
// The server applies damage on its own clock (see skills.server.ts).

import { Workspace } from "@rbxts/services";
import { ShadowStep } from "shared/Anim/Config";
import { CharacterAnimator } from "./CharacterAnimator";
import { ClipEventName } from "./Clip";
import { Clips } from "./Clips";
import * as Fx from "./Fx";
import * as SkillCamera from "./SkillCamera";
import { behindCFrame, findTarget, targetRoot } from "./Targeting";

export type BurstFn = (dir: Vector3, from: number, to: number, duration: number) => void;

export class ShadowStepSkill {
	private readyAt = 0;
	private endsAt = 0;
	private target?: Model;

	active(now: number) {
		return now < this.endsAt;
	}

	/** Seconds until the skill can be used again (0 = ready). */
	cooldownLeft(now: number) {
		return math.max(0, this.readyAt - now);
	}

	/** Starts the skill if it is ready and something is in reach; returns the target. */
	tryStart(a: CharacterAnimator, now: number): Model | undefined {
		if (now < this.readyAt) return undefined;
		const root = a.rig.root;
		const look = Workspace.CurrentCamera?.CFrame.LookVector ?? root.CFrame.LookVector;
		const target = findTarget(a.rig.model, root.Position, look, ShadowStep.Range);
		const tRoot = target && targetRoot(target);
		if (!target || !tRoot) return undefined;
		this.target = target;
		this.readyAt = now + ShadowStep.Cooldown;
		this.endsAt = now + Clips.ShadowStep.length;
		// Square up to the target before the throw.
		const to = new Vector3(tRoot.Position.X, root.Position.Y, tRoot.Position.Z);
		root.CFrame = CFrame.lookAt(root.Position, to);
		root.AssemblyLinearVelocity = Vector3.zero;
		SkillCamera.begin(root, tRoot);
		return target;
	}

	onEvent(a: CharacterAnimator, event: ClipEventName, value: number | undefined, burst: BurstFn) {
		const root = a.rig.root;
		if (event === "throw") {
			Fx.fovKick(8);
			SkillCamera.cut("throw");
		} else if (event === "blink") {
			const tRoot = this.target && targetRoot(this.target);
			if (tRoot) {
				const height = a.rig.humanoid.HipHeight + root.Size.Y / 2;
				root.CFrame = behindCFrame(tRoot, a.rig.model, ShadowStep.Behind, height);
				root.AssemblyLinearVelocity = Vector3.zero;
			}
			Fx.fovKick(-5);
			SkillCamera.cut("blink");
		} else if (event === "hitstop") {
			a.hitstop(value ?? 0.08);
			Fx.impactFrame(1);
			Fx.fovKick(-7);
		} else if (event === "retreat") {
			const look = root.CFrame.LookVector;
			const away = new Vector3(-look.X, 0, -look.Z).Unit;
			burst(away, ShadowStep.RetreatSpeed, 8, 0.26);
			SkillCamera.cut("retreat");
		}
	}

	/** Hands the camera back a little before the clip ends, so it settles as control returns. */
	update(now: number) {
		if (SkillCamera.isActive() && now >= this.endsAt - 0.2) SkillCamera.finish();
	}

	/** Respawn / interruption: give the camera back at once. */
	reset() {
		this.endsAt = 0;
		this.target = undefined;
		SkillCamera.finish();
	}
}
