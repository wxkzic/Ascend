// Cinematic camera for skills (local player only). A skill is a short list of
// "shots"; each frame the camera eases toward the active shot's position,
// focus point, roll and FOV at that shot's sharpness, so a cut between shots
// reads as a fast whip, not a jump. Shake and FOV punches from Fx stack on top.
//
// Handing control back: the last shot sits behind the player looking at the
// target, the camera is switched back to Custom with that look direction (the
// default camera adopts it), and the remaining offset is blended out.

import { RunService, Workspace } from "@rbxts/services";
import * as Fx from "./Fx";

export type ShotName = "windup" | "throw" | "blink" | "retreat";

interface Shot {
	pos: Vector3;
	focus: Vector3;
	roll: number;
	sharp: number;
	fov?: number;
}

const BLEND_OUT = 0.35;
/** Closest the camera may get to the player's body (studs). */
const KEEP_OUT = 5.5;
const UP = new Vector3(0, 1, 0);

let active = false;
let shot: ShotName = "windup";
let root: BasePart | undefined;
let target: BasePart | undefined;
let lastTarget = Vector3.zero;
/** Which side of the line of action the side shot sits on (keeps screen direction). */
let side = 1;
let pos = Vector3.zero;
let focus = Vector3.zero;
let roll = 0;
let blendLeft = 0;
let released = new CFrame();
let bound = false;

function flat(v: Vector3): Vector3 {
	const f = new Vector3(v.X, 0, v.Z);
	return f.Magnitude > 1e-3 ? f.Unit : new Vector3(0, 0, -1);
}

function targetPos(): Vector3 {
	if (target && target.Parent) lastTarget = target.Position;
	return lastTarget;
}

function desired(): Shot {
	const r = root!.CFrame;
	const t = targetPos();
	switch (shot) {
		case "windup":
			// Tight over the right shoulder, leaning toward the target.
			return {
				pos: r.PointToWorldSpace(new Vector3(3.4, 2.4, 8.5)),
				focus: r.Position.Lerp(t, 0.7).add(UP),
				roll: 0,
				sharp: 7,
				fov: 60,
			};
		case "throw":
			// Pushes in after the dagger.
			return {
				pos: r.PointToWorldSpace(new Vector3(2.8, 2, 6.4)),
				focus: t.add(UP.mul(0.8)),
				roll: -3,
				sharp: 10,
				fov: 64,
			};
		case "blink": {
			// Profile shot of both fighters, tilted, on the side the camera was already on.
			const mid = r.Position.Lerp(t, 0.5);
			const right = r.RightVector;
			return {
				pos: mid
					.add(right.mul(7.5 * side))
					.add(UP.mul(2))
					.sub(flat(r.LookVector).mul(0.8)),
				focus: mid.add(UP.mul(0.6)),
				roll: 6 * side,
				sharp: 18,
				fov: 62,
			};
		}
		case "retreat": {
			// Back-diagonal on the profile shot's side: the hop back crosses the frame
			// instead of flying into the lens, and the target stays in view. This is
			// the gameplay-like framing control is handed back to.
			const look = flat(t.sub(r.Position));
			const right = look.Cross(UP);
			return {
				pos: r.Position.sub(look.mul(7.5))
					.add(right.mul(5.5 * side))
					.add(UP.mul(3.6)),
				focus: r.Position.Lerp(t, 0.5).add(UP),
				roll: 0,
				sharp: 9,
			};
		}
	}
}

function frame(): CFrame {
	return CFrame.lookAt(pos, focus).mul(CFrame.Angles(0, 0, math.rad(roll)));
}

function step(dt: number) {
	const camera = Workspace.CurrentCamera;
	if (!camera) return;
	if (active && root && root.Parent) {
		const want = desired();
		const a = 1 - math.exp(-want.sharp * dt);
		pos = pos.Lerp(want.pos, a);
		// Never pass through the player: keep the camera outside a sphere around the body.
		const body = root.Position.add(UP.mul(1.2));
		const away = pos.sub(body);
		if (away.Magnitude < KEEP_OUT) pos = body.add((away.Magnitude > 1e-3 ? away.Unit : UP).mul(KEEP_OUT));
		focus = focus.Lerp(want.focus, a);
		roll += (want.roll - roll) * a;
		Fx.setFovOverride(want.fov);
		camera.CameraType = Enum.CameraType.Scriptable;
		camera.CFrame = frame();
	} else if (blendLeft > 0) {
		// The default camera has run this frame; ease from the last cinematic frame into it.
		blendLeft = math.max(0, blendLeft - dt);
		const k = 1 - blendLeft / BLEND_OUT;
		const eased = 1 - (1 - k) * (1 - k);
		camera.CFrame = released.Lerp(camera.CFrame, eased);
	}
}

/** Starts a skill shot sequence around `who`, aimed at `aim`. */
export function begin(who: BasePart, aim: BasePart) {
	const camera = Workspace.CurrentCamera;
	if (!camera) return;
	if (!bound) {
		bound = true;
		// After the default camera (Camera), before shake/FOV (Fx at Camera + 3).
		RunService.BindToRenderStep("AscendSkillCamera", Enum.RenderPriority.Camera.Value + 2, step);
	}
	root = who;
	target = aim;
	lastTarget = aim.Position;
	pos = camera.CFrame.Position;
	focus = pos.add(camera.CFrame.LookVector.mul(10));
	roll = 0;
	shot = "windup";
	blendLeft = 0;
	active = true;
}

export function cut(name: ShotName) {
	if (!active || !root) return;
	if (name === "blink") {
		// Stay on the camera's current side of the line between the fighters.
		const toCam = pos.sub(root.Position);
		side = toCam.Dot(root.CFrame.RightVector) >= 0 ? 1 : -1;
	}
	shot = name;
}

export function isActive() {
	return active;
}

/** Returns the camera to the player. */
export function finish() {
	if (!active) return;
	active = false;
	Fx.setFovOverride(undefined);
	const camera = Workspace.CurrentCamera;
	if (!camera) return;
	released = frame();
	camera.CFrame = released;
	camera.CameraType = Enum.CameraType.Custom;
	blendLeft = BLEND_OUT;
}
