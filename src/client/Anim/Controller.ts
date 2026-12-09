// Local player: speed tiers, dash/backstep, dagger combo input, and the physical
// bursts (lunges, hops) that clip events ask for. Everything it plays is sent to
// the server so other clients play the same animation.

import { Players, RunService, UserInputService, Workspace } from "@rbxts/services";
import { Camera as CameraConfig, Combo, Dash, Move } from "shared/Anim/Config";
import { ActionId, getAnimRemotes } from "shared/Anim/Net";
import { onAnimatorReady } from "./Characters";
import { CharacterAnimator } from "./CharacterAnimator";
import { AttackPicker } from "./AttackPicker";
import { ATTACK_KEYS, DASH_KEYS, HEAVY_KEYS, LOCK_KEYS, SKILL_KEYS, WALK_KEYS } from "./Keys";
import { Clips } from "./Clips";
import { Ease, EaseName } from "./Ease";
import * as Fx from "./Fx";
import { ShadowStepSkill } from "./ShadowStepSkill";
import { isLocked, startShiftLock, toggleLock } from "./ShiftLock";
import * as Crosshair from "../UI/Crosshair";

const player = Players.LocalPlayer;
const remotes = getAnimRemotes();

interface Burst {
	mover: LinearVelocity;
	dir: Vector3;
	from: number;
	to: number;
	duration: number;
	elapsed: number;
	afterimages: boolean;
	ghostTimer: number;
	ease: EaseName;
}

class LocalController {
	private animator?: CharacterAnimator;
	private sprintHeld = false;
	private sprintToggled = false;
	private walkToggled = false;
	private readonly picker = new AttackPicker();
	private readonly shadowStep = new ShadowStepSkill();
	private actionCancelAt = 0;
	private actionEnds = 0;
	private queued?: "light" | "heavy";
	private dashReadyAt = 0;
	private airDashesLeft = Dash.AirDashes;
	private burst?: Burst;

	constructor() {
		const bind = (character: Model) => onAnimatorReady(character, (a) => this.attach(a));
		if (player.Character) bind(player.Character);
		player.CharacterAdded.Connect(bind);
		UserInputService.InputBegan.Connect((input, processed) => this.onInput(input, processed, true));
		UserInputService.InputEnded.Connect((input) => this.onInput(input, false, false));
		RunService.Heartbeat.Connect((dt) => this.update(dt));
		Fx.startCameraFx();
		Crosshair.startCrosshair();
		startShiftLock();
		// Shift-lock: the body turns with the camera, except while a dash carries it.
		RunService.BindToRenderStep("AscendLockFacing", Enum.RenderPriority.Camera.Value + 6, () => this.faceCamera());
	}

	private attach(animator: CharacterAnimator) {
		this.animator = animator;
		this.picker.reset();
		this.shadowStep.reset();
		this.queued = undefined;
		this.endBurst();
		animator.onEvent = (id, event, value) => {
			if (id === "ShadowStep")
				this.shadowStep.onEvent(animator, event, value, (dir, from, to, duration) =>
					this.startBurst(dir, from, to, duration, false, true, "outCubic"),
				);
			if (event === "lunge" && value !== undefined)
				this.startBurst(this.facing(), value, value * 0.2, 0.16, false, false, "outCubic");
			else if (event === "hop" && value !== undefined) {
				const root = animator.rig.root;
				root.AssemblyLinearVelocity = new Vector3(
					root.AssemblyLinearVelocity.X,
					value,
					root.AssemblyLinearVelocity.Z,
				);
			} else if (event === "shake" && value !== undefined) Fx.shake(value);
			else if (event === "hit") Crosshair.flash();
		};
	}

	private alive(): CharacterAnimator | undefined {
		const a = this.animator;
		if (!a || !a.rig.model.Parent || a.rig.humanoid.Health <= 0) return undefined;
		return a;
	}

	private facing(): Vector3 {
		const look = this.animator!.rig.root.CFrame.LookVector;
		const flat = new Vector3(look.X, 0, look.Z);
		return flat.Magnitude > 1e-3 ? flat.Unit : new Vector3(0, 0, -1);
	}

	private onInput(input: InputObject, processed: boolean, began: boolean) {
		const key = input.KeyCode === Enum.KeyCode.Unknown ? input.UserInputType : input.KeyCode;
		if (key === Enum.KeyCode.LeftShift) this.sprintHeld = began;
		if (!began || processed) return;
		if (key === Enum.KeyCode.ButtonL3) this.sprintToggled = !this.sprintToggled;
		else if (LOCK_KEYS.has(key)) toggleLock();
		else if (WALK_KEYS.has(key)) this.walkToggled = !this.walkToggled;
		else if (ATTACK_KEYS.has(key)) this.request("light");
		else if (HEAVY_KEYS.has(key)) this.request("heavy");
		else if (DASH_KEYS.has(key)) this.dash();
		else if (SKILL_KEYS.has(key)) this.skill();
	}

	private busy(now: number) {
		return now < this.actionCancelAt;
	}

	private request(kind: "light" | "heavy") {
		const now = os.clock();
		if (this.busy(now)) {
			if (this.actionCancelAt - now <= Combo.Buffer) this.queued = kind;
			return;
		}
		this.attack(kind);
	}

	private attack(kind: "light" | "heavy") {
		const a = this.alive();
		if (!a) return;
		const now = os.clock();
		const sprinting = (this.sprintHeld || this.sprintToggled) && !this.walkToggled;
		const id = this.picker.pick(kind, now, {
			inCombo: now - this.actionCancelAt <= Combo.ResetAfter,
			grounded: a.locomotion.isGrounded(),
			rushReady: sprinting && a.locomotion.getSpeed() >= Combo.RushMinSpeed,
		});
		if (!id) return;
		// Attacks go where the camera looks.
		const look = Workspace.CurrentCamera?.CFrame.LookVector ?? this.facing();
		const flat = new Vector3(look.X, 0, look.Z);
		if (flat.Magnitude > 1e-3) {
			const root = a.rig.root;
			root.CFrame = CFrame.lookAt(root.Position, root.Position.add(flat.Unit));
		}
		this.begin(a, id, Vector3.zero);
		Crosshair.kick();
	}

	private faceCamera() {
		const a = this.alive();
		if (!a || !isLocked() || this.burst?.afterimages || a.rig.humanoid.Sit) return;
		if (this.shadowStep.active(os.clock())) return;
		const look = Workspace.CurrentCamera?.CFrame.LookVector;
		if (!look) return;
		const flat = new Vector3(look.X, 0, look.Z);
		if (flat.Magnitude < 1e-3) return;
		const root = a.rig.root;
		root.CFrame = CFrame.lookAt(root.Position, root.Position.add(flat.Unit));
	}

	private skill() {
		const a = this.alive();
		const now = os.clock();
		if (!a || this.busy(now)) return;
		const target = this.shadowStep.tryStart(a, now);
		if (!target) {
			Crosshair.deny();
			return;
		}
		this.queued = undefined;
		this.endBurst();
		this.begin(a, "ShadowStep", Vector3.zero, target);
	}

	private dash() {
		const a = this.alive();
		const now = os.clock();
		if (!a || now < this.dashReadyAt || this.shadowStep.active(now)) return;
		const grounded = a.locomotion.isGrounded();
		if (!grounded) {
			if (this.airDashesLeft <= 0) return;
			this.airDashesLeft--;
		}
		this.dashReadyAt = now + Dash.Cooldown;
		this.queued = undefined;
		const move = a.rig.humanoid.MoveDirection;
		const forward = move.Magnitude > 0.1;
		const dir = forward ? new Vector3(move.X, 0, move.Z).Unit : this.facing().mul(-1);
		const root = a.rig.root;
		if (forward) root.CFrame = CFrame.lookAt(root.Position, root.Position.add(dir));
		this.begin(a, forward ? "Dash" : "Backstep", dir);
		// inQuad decay: holds near top speed, then brakes, so the dash covers real distance.
		if (forward) this.startBurst(dir, Dash.StartSpeed, Dash.EndSpeed, Dash.Duration, !grounded, true, "inQuad");
		else
			this.startBurst(
				dir,
				Dash.StartSpeed * Dash.BackstepScale,
				Dash.EndSpeed * Dash.BackstepScale,
				Dash.Duration * 0.85,
				false,
				true,
				"inQuad",
			);
		Fx.fovKick(forward ? CameraConfig.DashFovKick : CameraConfig.DashFovKick * 0.5);
	}

	private begin(a: CharacterAnimator, id: ActionId, dir: Vector3, target?: Model) {
		const clip = Clips[id];
		const now = os.clock();
		this.actionCancelAt = now + clip.cancelAt;
		this.actionEnds = now + clip.length;
		a.play(id, target);
		remotes.Action.FireServer(id, dir, target);
	}

	private startBurst(
		dir: Vector3,
		from: number,
		to: number,
		duration: number,
		holdHeight: boolean,
		afterimages: boolean,
		ease: EaseName,
	) {
		const a = this.alive();
		if (!a) return;
		this.endBurst();
		const root = a.rig.root;
		let attachment = root.FindFirstChild("RootAttachment") as Attachment | undefined;
		if (!attachment) {
			attachment = new Instance("Attachment");
			attachment.Parent = root;
		}
		const mover = new Instance("LinearVelocity");
		mover.Name = "AscendBurst";
		mover.Attachment0 = attachment;
		mover.RelativeTo = Enum.ActuatorRelativeTo.World;
		mover.VelocityConstraintMode = Enum.VelocityConstraintMode.Vector;
		mover.ForceLimitMode = Enum.ForceLimitMode.PerAxis;
		const force = root.AssemblyMass * 4000;
		mover.MaxAxesForce = new Vector3(force, holdHeight ? force : 0, force);
		mover.VectorVelocity = dir.mul(from);
		mover.Parent = root;
		this.burst = { mover, dir, from, to, duration, elapsed: 0, afterimages, ghostTimer: 0, ease };
		if (afterimages) Fx.afterimage(a.rig.model);
	}

	private endBurst() {
		this.burst?.mover.Destroy();
		this.burst = undefined;
	}

	private update(dt: number) {
		const a = this.alive();
		if (!a) return;
		const now = os.clock();
		const humanoid = a.rig.humanoid;
		if (a.locomotion.isGrounded()) {
			this.airDashesLeft = Dash.AirDashes;
			if (a.current() !== "AirSlam") this.picker.landed();
		}

		// Speed tier. Attacks slow you down; turning is locked until the cancel point.
		const current = a.current();
		const attacking = now < this.actionEnds && current !== "Dash" && current !== "Backstep" && current !== "Rush";
		const sprinting = (this.sprintHeld || this.sprintToggled) && !this.walkToggled;
		let speed = this.walkToggled ? Move.WalkSpeed : sprinting ? Move.SprintSpeed : Move.RunSpeed;
		if (attacking) speed = Move.AttackSpeed;
		// The skill moves the body itself; the player only gets control back at its end.
		const casting = this.shadowStep.active(now);
		if (casting) speed = 0;
		this.shadowStep.update(now);
		humanoid.WalkSpeed = speed;
		humanoid.AutoRotate = !casting && !isLocked() && !(attacking && now < this.actionCancelAt);
		Fx.setSprintFov(sprinting && !attacking && humanoid.MoveDirection.Magnitude > 0.1);

		// Buffered input fires the moment the current action can be cancelled.
		if (this.queued && !this.busy(now)) {
			const kind = this.queued;
			this.queued = undefined;
			this.attack(kind);
		}

		const burst = this.burst;
		if (burst) {
			burst.elapsed += dt;
			const t = math.clamp(burst.elapsed / burst.duration, 0, 1);
			burst.mover.VectorVelocity = burst.dir.mul(burst.from + (burst.to - burst.from) * Ease[burst.ease](t));
			if (burst.afterimages) {
				burst.ghostTimer += dt;
				if (burst.ghostTimer >= Dash.AfterimageInterval) {
					burst.ghostTimer = 0;
					Fx.afterimage(a.rig.model);
				}
			}
			if (t >= 1) this.endBurst();
		}
	}
}

export function startController() {
	new LocalController();
}
