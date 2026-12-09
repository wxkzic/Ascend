// Shadow Step effects: the thrown dagger, the shadow burst where the body
// vanishes, the flash where it reappears, and a white hit flash on the target.

import { Debris, RunService, TweenService, Workspace } from "@rbxts/services";
import { Weapon } from "../Anim/Weapon";
import { bling, splash } from "./Combat";
import { cseq, emitAt, frameUp, Layer, Palette, seq } from "./Kit";

const UP = new Vector3(0, 1, 0);

export interface ThrownDagger {
	/** Removes the dagger with a glint (it "returns" to the hand). */
	recall: () => void;
}

/**
 * Flies a copy of the dagger from the hand to `to()` in `flight` seconds, blade
 * first and spinning, then leaves it stuck in the target until recalled.
 */
export function throwDagger(weapon: Weapon, to: () => Vector3, flight: number): ThrownDagger {
	const copy = weapon.model.Clone();
	const handle = copy.FindFirstChild("Handle") as BasePart;
	handle.FindFirstChild("Grip")?.Destroy();
	handle.Anchored = true;
	const trail = handle.FindFirstChildOfClass("Trail");
	if (trail) {
		trail.Lifetime = 0.22;
		trail.Enabled = true;
	}
	const from = handle.Position;
	copy.Parent = Workspace.FindFirstChild("AscendVfx") ?? Workspace;
	weapon.setVisible(false);

	let elapsed = 0;
	let stuck = false;
	const connection = RunService.Heartbeat.Connect((dt) => {
		elapsed += dt;
		const goal = to();
		const t = math.min(elapsed / flight, 1);
		const dir = goal.sub(from);
		const unit = dir.Magnitude > 1e-3 ? dir.Unit : new Vector3(0, 0, -1);
		if (t < 1) {
			// Slight arc, blade (+Z) leading, fast spin around the flight axis.
			const p = from.add(dir.mul(t)).add(UP.mul(math.sin(t * math.pi) * 0.7));
			handle.CFrame = CFrame.lookAt(p, p.sub(unit)).mul(CFrame.Angles(0, 0, elapsed * 40));
		} else if (!stuck) {
			stuck = true;
			const p = goal.sub(unit.mul(0.5));
			handle.CFrame = CFrame.lookAt(p, p.sub(unit));
			if (trail) trail.Enabled = false;
			bling(goal, 1.3);
			splash(goal, 0.7, 0.01);
		}
	});
	let done = false;
	return {
		recall: () => {
			if (done) return;
			done = true;
			connection.Disconnect();
			if (copy.Parent) bling(handle.Position, 0.8);
			copy.Destroy();
			weapon.setVisible(true);
		},
	};
}

function shadowLayers(white: boolean): Layer[] {
	return [
		// Flash: violet where the body leaves, white where it arrives.
		{
			tex: "Glow",
			count: 1,
			lifetime: 0.16,
			size: seq([0, white ? 7 : 5.5], [1, 0.5]),
			transparency: seq([0, 0.2], [1, 1]),
			color: white ? Palette.White : Palette.Violet,
			brightness: white ? 5 : 3,
		},
		// Ground ring.
		{
			tex: "Ring",
			count: 1,
			lifetime: 0.3,
			orientation: Enum.ParticleOrientation.VelocityPerpendicular,
			size: seq([0, 1.5], [0.4, 7], [1, 8.5]),
			transparency: seq([0, 0.15], [1, 1]),
			color: cseq([0, Palette.Lavender], [1, Palette.Violet]),
			brightness: 2,
		},
		// Ink smoke: the shadow the body dissolves into / out of.
		{
			tex: "Dust",
			count: 6,
			delay: 0.01,
			lifetime: [0.45, 0.7],
			speed: [3, 8],
			spread: 180,
			drag: 4,
			acceleration: new Vector3(0, 3, 0),
			rotation: [0, 360],
			rotSpeed: [-60, 60],
			size: seq([0, 2.4], [1, 5]),
			transparency: seq([0, 0.25], [0.6, 0.5], [1, 1]),
			color: Palette.Ink,
			lightEmission: 0,
		},
		// Needles thrown out.
		{
			tex: "Spark",
			count: white ? 10 : 7,
			delay: 0.02,
			lifetime: [0.14, 0.26],
			orientation: Enum.ParticleOrientation.VelocityParallel,
			rotation: -90,
			speed: [30, 55],
			spread: 90,
			drag: 6,
			size: seq([0, 0.45], [1, 0]),
			squash: seq([0, -1.5], [1, -0.5]),
			transparency: seq([0, 0], [1, 0.4]),
			color: cseq([0, Palette.White], [1, Palette.Violet]),
			brightness: 5,
		},
	];
}

/** Shadow burst where the body vanishes (pos = feet). */
export function vanishBurst(pos: Vector3) {
	emitAt(frameUp(pos.add(new Vector3(0, 0.2, 0)), UP), shadowLayers(false));
}

/** Bright arrival flash and glint behind the target (pos = feet). */
export function appearBurst(pos: Vector3) {
	emitAt(frameUp(pos.add(new Vector3(0, 0.2, 0)), UP), shadowLayers(true));
	bling(pos.add(new Vector3(0, 2.6, 0)), 1.2, 0.02);
}

const FLASH = new TweenInfo(0.28, Enum.EasingStyle.Quad, Enum.EasingDirection.Out);

/** A quick white flash over the target's body (a hit landed). */
export function hitFlash(model: Model) {
	const h = new Instance("Highlight");
	h.FillColor = Palette.White;
	h.OutlineColor = Palette.Violet;
	h.FillTransparency = 0.15;
	h.OutlineTransparency = 0;
	h.DepthMode = Enum.HighlightDepthMode.Occluded;
	h.Adornee = model;
	h.Parent = model;
	TweenService.Create(h, FLASH, { FillTransparency: 1, OutlineTransparency: 1 }).Play();
	Debris.AddItem(h, FLASH.Time + 0.05);
}

/** Hides or shows a rig's body (not the HumanoidRootPart, not the weapon). Local only. */
export function setBodyHidden(model: Model, weapon: Model, hidden: boolean) {
	const value = hidden ? 1 : 0;
	for (const d of model.GetDescendants()) {
		if (d.IsDescendantOf(weapon)) continue;
		if ((d.IsA("BasePart") && d.Name !== "HumanoidRootPart") || d.IsA("Decal")) d.LocalTransparencyModifier = value;
	}
}
