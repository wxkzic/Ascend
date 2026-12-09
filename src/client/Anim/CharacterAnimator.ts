// Drives one R15 rig: locomotion base layer, one action clip on top, then a
// damped spring per joint for follow-through, written to the joints each frame.

import { ActionId, isActionId } from "shared/Anim/Net";
import { Clip, ClipEventName, clipWeight, sampleTrack, spinAngle } from "./Clip";
import { Clips } from "./Clips";
import { Locomotion } from "./Locomotion";
import { JOINTS, JointName, JointPose, LEG_JOINTS, lerpJoint, toCFrame } from "./Pose";
import { Rig, setTransform, silenceDefaultAnimations } from "./Rig";
import { Spring3 } from "./Spring";
import { Weapon } from "./Weapon";
import { RigFx } from "../Vfx/RigFx";
import { NO_WEAPON_ATTRIBUTE } from "shared/Combat/Mobs";

/** Spring frequency (Hz) and damping per joint. Lower damping = more overshoot. */
const SPRING: Record<JointName, [number, number]> = {
	Root: [10, 0.85],
	Waist: [9, 0.75],
	Neck: [6.5, 0.7],
	RightShoulder: [9, 0.72],
	RightElbow: [9.5, 0.66],
	RightWrist: [8, 0.55],
	LeftShoulder: [8, 0.72],
	LeftElbow: [8.5, 0.66],
	LeftWrist: [7, 0.55],
	RightHip: [13, 0.9],
	RightKnee: [13, 0.9],
	RightAnkle: [12, 0.85],
	LeftHip: [13, 0.9],
	LeftKnee: [13, 0.9],
	LeftAnkle: [12, 0.85],
};

/** Seconds the guard stance lingers after an action. */
const COMBAT_LINGER = 4;

interface ActiveAction {
	id: ActionId;
	clip: Clip;
	time: number;
	nextEvent: number;
	/** Pose the rig was in when this action started, to fade from. */
	from: Map<JointName, JointPose>;
}

export type ActionEventHandler = (id: ActionId, event: ClipEventName, value: number | undefined) => void;

export class CharacterAnimator {
	readonly rig: Rig;
	readonly locomotion: Locomotion;
	readonly weapon: Weapon;
	private readonly rot = new Map<JointName, Spring3>();
	private readonly pos = new Map<JointName, Spring3>();
	private readonly last = new Map<JointName, JointPose>();
	private action?: ActiveAction;
	private combatTimer = 0;
	/** os.clock() until which the current action is frozen (hit-stop). */
	private stopUntil = 0;
	private readonly unsilence: () => void;
	private readonly fx: RigFx;
	onEvent?: ActionEventHandler;

	constructor(rig: Rig) {
		this.rig = rig;
		this.locomotion = new Locomotion(rig);
		for (const j of JOINTS) {
			const [f, d] = SPRING[j];
			this.rot.set(j, new Spring3(Vector3.zero, f, d));
			this.pos.set(j, new Spring3(Vector3.zero, f, d));
		}
		this.unsilence = silenceDefaultAnimations(rig);
		this.weapon = new Weapon(rig.model, rig.model.FindFirstChild("RightHand") as BasePart);
		// Mobs get the animation but not the dagger.
		if (rig.model.GetAttribute(NO_WEAPON_ATTRIBUTE) === true) this.weapon.setVisible(false);
		this.fx = new RigFx(rig, this.weapon);
	}

	/** Plays an action. target: the model a skill is aimed at (Shadow Step). */
	play(id: ActionId, target?: Model) {
		const previous = this.action;
		if (previous) this.weapon.setTrail(false);
		this.action = { id, clip: Clips[id], time: 0, nextEvent: 0, from: table.clone(this.last) };
		this.combatTimer = COMBAT_LINGER;
		this.stopUntil = 0;
		this.fx.onStart(id, target);
	}

	/** Freezes the current action's clock for a moment (hit-stop). */
	hitstop(seconds: number) {
		this.stopUntil = os.clock() + seconds;
	}

	current(): ActionId | undefined {
		return this.action?.id;
	}

	/** Seconds into the current action, or undefined. */
	actionTime(): number | undefined {
		return this.action?.time;
	}

	/**
	 * Dev aid for posing: set the string attribute AnimFreeze = "Slash1@0.19" on a
	 * character to hold that clip at that time. Clear it to resume.
	 */
	private frozenFrame(): [ActionId, number] | undefined {
		const value = this.rig.model.GetAttribute("AnimFreeze");
		if (!typeIs(value, "string")) return undefined;
		const [id, t] = value.match("^(%w+)@([%d%.]+)$");
		if (!isActionId(id) || !typeIs(t, "string")) return undefined;
		return [id, math.min(tonumber(t) ?? 0, Clips[id].length - 1e-3)];
	}

	private fire(action: ActiveAction) {
		const events = action.clip.events;
		if (!events || action.nextEvent >= events.size()) return;
		while (action.nextEvent < events.size() && events[action.nextEvent].t <= action.time) {
			const e = events[action.nextEvent];
			action.nextEvent++;
			if (e.name === "trailOn") this.weapon.setTrail(true);
			else if (e.name === "trailOff") this.weapon.setTrail(false);
			this.fx.onEvent(action.id, e.name);
			this.onEvent?.(action.id, e.name, e.value);
		}
	}

	step(dt: number) {
		this.combatTimer = math.max(0, this.combatTimer - dt);
		const loco = this.locomotion;
		loco.combat += ((this.combatTimer > 0 ? 1 : 0) - loco.combat) * (1 - math.exp(-4 * dt));
		const base = loco.update(dt);
		this.fx.step(loco.getSpeed(), loco.isGrounded(), loco.lastImpact);

		let snap = 1;
		let spin = 0;
		const frozen = this.frozenFrame();
		if (frozen && (this.action?.id !== frozen[0] || this.action.time !== frozen[1])) {
			this.play(frozen[0]);
			this.action!.time = frozen[1];
			// Skip events up to the frozen time; later ones fire once the freeze is released.
			this.action!.nextEvent = (this.action!.clip.events ?? []).filter((e) => e.t <= frozen[1]).size();
		}
		const action = this.action;
		if (action) {
			if (!frozen && os.clock() >= this.stopUntil) action.time += dt;
			this.fire(action);
			const clip = action.clip;
			if (action.time >= clip.length) {
				this.weapon.setTrail(false);
				this.action = undefined;
			} else {
				const w = clipWeight(clip, action.time);
				const fadeIn = clip.fadeIn > 0 ? math.clamp(action.time / clip.fadeIn, 0, 1) : 1;
				const moving = math.clamp(loco.getSpeed() / 8, 0, 1) * (loco.isGrounded() ? 1 : 0);
				const legFollow = (clip.legsFollowMove ?? 0) * moving;
				for (const [joint, keys] of clip.tracks) {
					const sampled = sampleTrack(keys, action.time);
					// Fade in from wherever the previous action left the joint.
					const startFrom = action.from.get(joint);
					const origin = startFrom && fadeIn < 1 ? lerpJoint(startFrom, base[joint], fadeIn) : base[joint];
					let weight = w;
					if (LEG_JOINTS.has(joint)) weight *= 1 - legFollow;
					base[joint] = lerpJoint(origin, sampled, weight);
				}
				snap = 1 + ((clip.snap ?? 1) - 1) * w;
				spin = spinAngle(clip, action.time);
			}
		}

		for (const j of JOINTS) {
			const target = base[j];
			const rs = this.rot.get(j)!;
			const ps = this.pos.get(j)!;
			rs.target = target.r;
			ps.target = target.p;
			const jp = { r: rs.step(dt, snap), p: ps.step(dt, snap) };
			this.last.set(j, target);
			let cf = toCFrame(jp);
			if (j === "Root" && spin !== 0) cf = CFrame.Angles(0, math.rad(spin), 0).mul(cf);
			setTransform(this.rig.joints[j], cf);
		}
	}

	destroy() {
		this.unsilence();
		this.fx.destroy();
		this.weapon.destroy();
		for (const j of JOINTS) {
			const joint = this.rig.joints[j];
			if (joint.Parent) setTransform(joint, new CFrame());
		}
	}
}
