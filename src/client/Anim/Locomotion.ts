// Turns a rig's physical motion (velocity, ground contact) into a base pose:
// speed-blended gaits sharing one phase, airborne poses, landing dips, lean
// into acceleration, and hips turned toward the direction of travel.

import { Workspace } from "@rbxts/services";
import { Move } from "shared/Anim/Config";
import { smoothstep } from "./Ease";
import * as Gaits from "./Gaits";
import { add, emptyPose, Pose } from "./Pose";
import { Rig } from "./Rig";
import { Spring } from "./Spring";

const DEG = 180 / math.pi;

/** Exponential smoothing that behaves the same at any frame rate. */
function approach(current: number, target: number, rate: number, dt: number) {
	return target + (current - target) * math.exp(-rate * dt);
}

export class Locomotion {
	private phase = 0;
	private time = math.random() * 10;
	private speed = 0;
	private moveYaw = 0;
	private prevVel = Vector3.zero;
	private accel = Vector3.zero;
	private grounded = true;
	private airWeight = new Spring(0, 5, 0.9);
	private landing = new Spring(0, 3.2, 0.62);
	private readonly rayParams = new RaycastParams();

	/** 0..1, raised by the animator after combat actions to show the guard stance. */
	combat = 0;
	/** Vertical speed when the rig last touched down, for effects. */
	lastImpact = 0;

	constructor(private readonly rig: Rig) {
		this.rayParams.FilterType = Enum.RaycastFilterType.Exclude;
		this.rayParams.FilterDescendantsInstances = [rig.model];
		this.rayParams.IgnoreWater = true;
	}

	isGrounded() {
		return this.grounded;
	}

	getSpeed() {
		return this.speed;
	}

	private probeGround(vy: number): boolean {
		const root = this.rig.root;
		const reach = this.rig.humanoid.HipHeight + root.Size.Y / 2 + (vy > 2 ? 0.25 : 0.7);
		return Workspace.Raycast(root.Position, new Vector3(0, -reach, 0), this.rayParams) !== undefined;
	}

	update(dt: number): Pose {
		const pose = emptyPose();
		const root = this.rig.root;
		const vel = root.AssemblyLinearVelocity;
		const flat = new Vector3(vel.X, 0, vel.Z);
		const localVel = root.CFrame.VectorToObjectSpace(flat);
		this.time += dt;

		// Ground contact and landing impact.
		const wasGrounded = this.grounded;
		this.grounded = this.probeGround(vel.Y);
		if (this.grounded && !wasGrounded) {
			const impact = math.max(0, -this.prevVel.Y);
			this.lastImpact = impact;
			if (impact > 8) this.landing.impulse(math.min(impact * 0.4, 22));
		}
		this.airWeight.target = this.grounded ? 0 : 1;
		const airW = math.clamp(this.airWeight.step(dt), 0, 1);
		const landDepth = math.clamp(this.landing.step(dt), 0, 1.1);

		// Smoothed speed and acceleration (in the rig's local space).
		const rawSpeed = flat.Magnitude;
		this.speed = approach(this.speed, rawSpeed, 12, dt);
		const instantAccel = flat.sub(new Vector3(this.prevVel.X, 0, this.prevVel.Z)).div(math.max(dt, 1e-3));
		this.accel = this.accel.Lerp(instantAccel, 1 - math.exp(-7 * dt));
		this.prevVel = vel;
		const accelLocal = root.CFrame.VectorToObjectSpace(this.accel);

		// Direction of travel relative to facing. Backpedalling plays the cycle in reverse.
		let yaw = 0;
		let direction = 1;
		if (rawSpeed > 1) {
			yaw = math.atan2(-localVel.X, -localVel.Z) * DEG;
			if (math.abs(yaw) > 100) {
				direction = -1;
				yaw -= math.sign(yaw) * 180;
			}
			yaw = math.clamp(yaw, -55, 55);
		}
		this.moveYaw = approach(this.moveYaw, yaw, 10, dt);

		// Gait weights by speed.
		const s = this.speed;
		const moveW = smoothstep(0.4, Move.WalkSpeed * 0.6, s);
		const runW = smoothstep(Move.WalkSpeed, Move.RunSpeed, s);
		const sprintW = smoothstep(Move.RunSpeed + 1, Move.SprintSpeed, s);
		const walkW = moveW * (1 - runW);
		const runOnly = moveW * runW * (1 - sprintW);
		const sprintOnly = moveW * runW * sprintW;
		const idleW = 1 - moveW;

		const stride =
			Move.Stride.Walk +
			(Move.Stride.Run - Move.Stride.Walk) * runW +
			(Move.Stride.Sprint - Move.Stride.Run) * sprintW;
		this.phase = (this.phase + (s / stride) * dt * direction) % 1;
		const ph = this.phase * 2 * math.pi;

		// Ground layer.
		const groundW = 1 - airW;
		const combat = math.clamp(this.combat, 0, 1);
		Gaits.idle(pose, groundW * idleW * (1 - combat), this.time);
		Gaits.guard(pose, groundW * idleW * combat, this.time);
		Gaits.walk(pose, groundW * walkW, ph);
		Gaits.run(pose, groundW * runOnly, ph);
		Gaits.sprint(pose, groundW * sprintOnly, ph);

		// Air layer.
		const rise = math.clamp(vel.Y / 35, 0, 1);
		const fall = math.clamp(-vel.Y / 45, 0, 1);
		Gaits.air(pose, airW, rise, fall, this.time);
		Gaits.land(pose, landDepth);

		// Lean into acceleration (and therefore into turns), stronger at speed.
		const leanScale = (0.35 + 0.65 * math.min(1, s / Move.RunSpeed)) * (1 - airW * 0.6);
		const leanX = math.clamp(accelLocal.Z * 0.32, -14, 12) * leanScale;
		const leanZ = math.clamp(-accelLocal.X * 0.28, -16, 16) * leanScale;
		add(pose, "Root", leanX, 0, leanZ);
		add(pose, "Neck", -leanX * 0.5, 0, -leanZ * 0.4);

		// Hips face travel direction; chest and head stay a little closer to facing.
		const turn = this.moveYaw * moveW * groundW;
		add(pose, "Root", 0, turn, 0);
		add(pose, "Waist", 0, -turn * 0.45, 0);
		add(pose, "Neck", 0, -turn * 0.3, 0);

		return pose;
	}
}
