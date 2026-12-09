// Minimal crosshair: a dot and four short ticks at screen centre, shown while
// shift-lock is on. Ticks spread on each attack and flash violet on hits.

import { Players, TweenService, Workspace } from "@rbxts/services";

const COLOR = Color3.fromRGB(255, 255, 255);
const HIT_COLOR = Color3.fromRGB(176, 140, 255);
const OUTLINE = Color3.fromRGB(14, 8, 32);
const GAP = 7;
const KICK_GAP = 12;
const TICK = new Vector2(2, 7);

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

function piece(size: Vector2, corner: boolean): Frame {
	const f = new Instance("Frame");
	f.AnchorPoint = new Vector2(0.5, 0.5);
	f.Size = UDim2.fromOffset(size.X, size.Y);
	f.BackgroundColor3 = COLOR;
	f.BackgroundTransparency = 0.08;
	f.BorderSizePixel = 0;
	const stroke = new Instance("UIStroke");
	stroke.Color = OUTLINE;
	stroke.Transparency = 0.45;
	stroke.Thickness = 1;
	stroke.Parent = f;
	if (corner) {
		const c = new Instance("UICorner");
		c.CornerRadius = new UDim(1, 0);
		c.Parent = f;
	}
	f.Parent = root;
	return f;
}

const dot = piece(new Vector2(3, 3), true);
dot.Position = UDim2.fromOffset(0, 0);
const DIRS = [new Vector2(0, -1), new Vector2(0, 1), new Vector2(-1, 0), new Vector2(1, 0)];
const ticks = DIRS.map((d) => piece(d.X === 0 ? TICK : new Vector2(TICK.Y, TICK.X), false));

const gap = new Instance("NumberValue");
gap.Value = GAP;
function layout() {
	DIRS.forEach((d, i) => {
		const reach = gap.Value + TICK.Y / 2;
		ticks[i].Position = UDim2.fromOffset(d.X * reach, d.Y * reach);
	});
}
gap.Changed.Connect(layout);
layout();

function rescale() {
	const size = Workspace.CurrentCamera?.ViewportSize ?? new Vector2(1280, 720);
	scale.Scale = math.max(0.75, math.min(size.X / 1280, size.Y / 720));
}

const OUT = new TweenInfo(0.05, Enum.EasingStyle.Quad, Enum.EasingDirection.Out);
const BACK = new TweenInfo(0.22, Enum.EasingStyle.Quad, Enum.EasingDirection.Out);
const FLASH = new TweenInfo(0.3, Enum.EasingStyle.Quad, Enum.EasingDirection.Out);
let kickTween: Tween | undefined;

/** Spreads the ticks for a moment (an attack). */
export function kick() {
	kickTween?.Cancel();
	const out = TweenService.Create(gap, OUT, { Value: KICK_GAP });
	kickTween = out;
	out.Completed.Connect((state) => {
		if (state !== Enum.PlaybackState.Completed) return;
		kickTween = TweenService.Create(gap, BACK, { Value: GAP });
		kickTween.Play();
	});
	out.Play();
}

/** Flashes the ticks violet (a hit). */
export function flash() {
	for (const t of [...ticks, dot]) {
		t.BackgroundColor3 = HIT_COLOR;
		TweenService.Create(t, FLASH, { BackgroundColor3: COLOR }).Play();
	}
}

export function setCrosshairVisible(visible: boolean) {
	gui.Enabled = visible;
}

export function startCrosshair() {
	rescale();
	Workspace.CurrentCamera?.GetPropertyChangedSignal("ViewportSize").Connect(rescale);
	gui.Parent = Players.LocalPlayer.WaitForChild("PlayerGui");
}
