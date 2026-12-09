// Minimal shift-lock crosshair: a small dot cradled by a thin open "V" just
// below it. Shown while shift-lock is on. The V opens and drops a little on
// each attack and both flash violet on hit frames.

import { Players, TweenService, Workspace } from "@rbxts/services";

const COLOR = Color3.fromRGB(240, 236, 255);
const HIT_COLOR = Color3.fromRGB(170, 130, 255);
const OUTLINE = Color3.fromRGB(14, 8, 32);
/** Arm of the V: thickness x length in px, at 1080p. */
const ARM = new Vector2(2, 7);
/** Where the V's point sits below the dot, and the arms' angle from vertical. */
const DROP = 5;
const ANGLE = 42;

const gui = new Instance("ScreenGui");
gui.Name = "AscendCrosshair";
gui.ResetOnSpawn = false;
gui.IgnoreGuiInset = true;
gui.DisplayOrder = 5;
gui.Enabled = false;

const root = new Instance("Frame");
root.AnchorPoint = new Vector2(0.5, 0.5);
root.Position = UDim2.fromScale(0.5, 0.5);
root.Size = UDim2.fromOffset(0, 0);
root.BackgroundTransparency = 1;
root.Parent = gui;

const scale = new Instance("UIScale");
scale.Parent = root;

function piece(size: Vector2, round: boolean): Frame {
	const f = new Instance("Frame");
	f.AnchorPoint = new Vector2(0.5, 0.5);
	f.Size = UDim2.fromOffset(size.X, size.Y);
	f.BackgroundColor3 = COLOR;
	f.BorderSizePixel = 0;
	const stroke = new Instance("UIStroke");
	stroke.Color = OUTLINE;
	stroke.Transparency = 0.55;
	stroke.Thickness = 1;
	stroke.Parent = f;
	const corner = new Instance("UICorner");
	corner.CornerRadius = round ? new UDim(1, 0) : new UDim(0, 1);
	corner.Parent = f;
	f.Parent = root;
	return f;
}

const dot = piece(new Vector2(4, 4), true);
const arms = [piece(ARM, false), piece(ARM, false)];
for (const a of arms) a.BackgroundTransparency = 0.15;

/** 0 = at rest, 1 = fully open (attack). */
const spread = new Instance("NumberValue");
function layout() {
	const k = spread.Value;
	const drop = DROP + 3 * k;
	const angle = ANGLE + 10 * k;
	const rad = math.rad(angle);
	const half = ARM.Y / 2;
	[-1, 1].forEach((side, i) => {
		// Each arm starts at the V's point and rises outward.
		arms[i].Position = UDim2.fromOffset(side * math.sin(rad) * half, drop - math.cos(rad) * half);
		arms[i].Rotation = side * angle;
	});
}
spread.Changed.Connect(layout);
layout();

function rescale() {
	const size = Workspace.CurrentCamera?.ViewportSize ?? new Vector2(1920, 1080);
	scale.Scale = math.clamp(size.Y / 1080, 1, 1.5);
}

const OUT = new TweenInfo(0.05, Enum.EasingStyle.Quad, Enum.EasingDirection.Out);
const BACK = new TweenInfo(0.2, Enum.EasingStyle.Quad, Enum.EasingDirection.Out);
const FLASH = new TweenInfo(0.28, Enum.EasingStyle.Quad, Enum.EasingDirection.Out);
let spreadTween: Tween | undefined;

/** Opens the V for a moment (an attack). */
export function kick() {
	spreadTween?.Cancel();
	const out = TweenService.Create(spread, OUT, { Value: 1 });
	spreadTween = out;
	out.Completed.Connect((state) => {
		if (state !== Enum.PlaybackState.Completed) return;
		spreadTween = TweenService.Create(spread, BACK, { Value: 0 });
		spreadTween.Play();
	});
	out.Play();
}

/** Flashes the crosshair violet (a hit). */
export function flash() {
	for (const t of [...arms, dot]) {
		t.BackgroundColor3 = HIT_COLOR;
		TweenService.Create(t, FLASH, { BackgroundColor3: COLOR }).Play();
	}
}

const DENY_COLOR = Color3.fromRGB(120, 110, 140);

/** Grey blink and a small shake: nothing to use a skill on (or it is cooling down). */
export function deny() {
	for (const t of [...arms, dot]) {
		t.BackgroundColor3 = DENY_COLOR;
		TweenService.Create(t, FLASH, { BackgroundColor3: COLOR }).Play();
	}
	const nudge = new TweenInfo(0.05, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, 2, true);
	root.Position = UDim2.fromScale(0.5, 0.5).add(UDim2.fromOffset(-3, 0));
	TweenService.Create(root, nudge, { Position: UDim2.fromScale(0.5, 0.5).add(UDim2.fromOffset(3, 0)) }).Play();
	task.delay(0.22, () => (root.Position = UDim2.fromScale(0.5, 0.5)));
}

export function setCrosshairVisible(visible: boolean) {
	gui.Enabled = visible;
}

export function startCrosshair() {
	rescale();
	Workspace.CurrentCamera?.GetPropertyChangedSignal("ViewportSize").Connect(rescale);
	gui.Parent = Players.LocalPlayer.WaitForChild("PlayerGui");
}
