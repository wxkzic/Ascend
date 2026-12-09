// Light motion effects that sell speed: dash afterimages, camera shake and FOV.
// Everything here is cosmetic and client-only.

import { Debris, RunService, TweenService, Workspace } from "@rbxts/services";
import { Camera as CameraConfig } from "shared/Anim/Config";
import { Spring } from "./Spring";

const GHOST_COLOR = Color3.fromRGB(96, 70, 210);
const ghostFolder = new Instance("Folder");
ghostFolder.Name = "AscendAfterimages";
ghostFolder.Parent = Workspace;

const GHOST_FADE = new TweenInfo(0.24, Enum.EasingStyle.Quad, Enum.EasingDirection.Out);

/** Leaves a translucent violet copy of the body that fades out where it stood. */
export function afterimage(model: Model) {
	for (const child of model.GetChildren()) {
		if (!child.IsA("BasePart") || child.Name === "HumanoidRootPart" || child.Transparency >= 1) continue;
		const ghost = child.Clone();
		ghost.ClearAllChildren();
		ghost.Anchored = true;
		ghost.CanCollide = false;
		ghost.CanQuery = false;
		ghost.CanTouch = false;
		ghost.CastShadow = false;
		ghost.Material = Enum.Material.Neon;
		ghost.Color = GHOST_COLOR;
		ghost.Transparency = 0.82;
		if (ghost.IsA("MeshPart")) ghost.TextureID = "";
		ghost.CFrame = child.CFrame;
		ghost.Parent = ghostFolder;
		TweenService.Create(ghost, GHOST_FADE, { Transparency: 1 }).Play();
		Debris.AddItem(ghost, GHOST_FADE.Time + 0.05);
	}
}

// ---- Camera: trauma-based shake and a sprung field of view ----

let trauma = 0;
let fovTarget = CameraConfig.BaseFov;
const fov = new Spring(CameraConfig.BaseFov, 3.5, 0.8);
let started = false;

export function shake(amount: number) {
	trauma = math.min(1, trauma + amount);
}

export function setSprintFov(sprinting: boolean) {
	fovTarget = sprinting ? CameraConfig.SprintFov : CameraConfig.BaseFov;
}

export function fovKick(degrees: number) {
	fov.impulse(degrees * 35);
}

export function startCameraFx() {
	if (started) return;
	started = true;
	let t = 0;
	RunService.BindToRenderStep("AscendCameraFx", Enum.RenderPriority.Camera.Value + 1, (dt) => {
		const camera = Workspace.CurrentCamera;
		if (!camera) return;
		t += dt;
		fov.target = fovTarget;
		camera.FieldOfView = math.clamp(fov.step(dt), 40, 110);
		if (trauma > 0) {
			const k = trauma * trauma;
			const n = (seed: number) => math.noise(seed, t * 22) * 2;
			camera.CFrame = camera.CFrame.mul(
				CFrame.Angles(math.rad(n(1) * 1.6 * k), math.rad(n(2) * 1.6 * k), math.rad(n(3) * 2.4 * k)),
			);
			trauma = math.max(0, trauma - dt * 2.2);
		}
	});
}
