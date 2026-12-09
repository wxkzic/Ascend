// Custom shift-lock on Ctrl: mouse locked to the centre, camera moved over the
// right shoulder, crosshair shown. The character turning with the camera is
// done by the Controller, which knows when a dash should override it.

import { Players, RunService, UserInputService } from "@rbxts/services";
import { setCrosshairVisible } from "../UI/Crosshair";

const SHOULDER = new Vector3(1.7, 0.25, 0);
let locked = false;
let offset = Vector3.zero;

export function isLocked() {
	return locked;
}

export function setLocked(value: boolean) {
	if (locked === value) return;
	locked = value;
	setCrosshairVisible(value);
	UserInputService.MouseIconEnabled = !value;
	if (!value) UserInputService.MouseBehavior = Enum.MouseBehavior.Default;
}

export function toggleLock() {
	setLocked(!locked);
}

export function startShiftLock() {
	// After the camera scripts, which reset MouseBehavior each frame.
	RunService.BindToRenderStep("AscendShiftLock", Enum.RenderPriority.Camera.Value + 5, (dt) => {
		if (locked) UserInputService.MouseBehavior = Enum.MouseBehavior.LockCenter;
		const humanoid = Players.LocalPlayer.Character?.FindFirstChildOfClass("Humanoid");
		if (!humanoid) return;
		const target = locked ? SHOULDER : Vector3.zero;
		offset = offset.Lerp(target, 1 - math.exp(-14 * dt));
		humanoid.CameraOffset = offset;
	});
}
