// Wind traces: thin streaks off the hands and feet that appear when running
// and strengthen when sprinting or dashing, wind arcs peeling off the body at
// sprint, and the dash burst (shock ring, wind rings, speed lines, dust).

import { Move } from "shared/Anim/Config";
import { cseq, emitAt, flatAim, frameUp, Layer, Palette, seq } from "./Kit";
import { tex } from "./Textures";

type Tier = "off" | "run" | "sprint";

const TIERS: Record<Exclude<Tier, "off">, { transparency: NumberSequence; lifetime: number }> = {
	run: { transparency: seq([0, 0.84], [1, 1]), lifetime: 0.16 },
	sprint: { transparency: seq([0, 0.5], [0.5, 0.8], [1, 1]), lifetime: 0.3 },
};

/** Thin camera-facing streak between two attachments 0.12 studs apart on a limb. */
const STREAK_PARTS = ["LeftHand", "LeftFoot", "RightFoot", "UpperTorso"];

export class RigWind {
	private readonly trails: Trail[] = [];
	private readonly arcs?: ParticleEmitter;
	private tier: Tier = "off";
	private boostUntil = 0;

	constructor(model: Model) {
		for (const name of STREAK_PARTS) {
			const part = model.FindFirstChild(name);
			if (!part || !part.IsA("BasePart")) continue;
			const offset = name === "UpperTorso" ? new Vector3(0, 0.55, 0.3) : Vector3.zero;
			const a0 = new Instance("Attachment");
			a0.Name = "WindA";
			a0.Position = offset.add(new Vector3(0, 0.06, 0));
			a0.Parent = part;
			const a1 = new Instance("Attachment");
			a1.Name = "WindB";
			a1.Position = offset.sub(new Vector3(0, 0.06, 0));
			a1.Parent = part;
			const trail = new Instance("Trail");
			trail.Name = "AscendWind";
			trail.Attachment0 = a0;
			trail.Attachment1 = a1;
			trail.FaceCamera = true;
			trail.Texture = tex("TrailStreak");
			trail.LightEmission = 1;
			trail.LightInfluence = 0;
			trail.Color = cseq([0, Palette.White], [1, Palette.Lavender]);
			trail.WidthScale = seq([0, 1], [1, 0.2]);
			trail.MinLength = 0.05;
			trail.Enabled = false;
			trail.Parent = part;
			this.trails.push(trail);
		}

		const torso = model.FindFirstChild("UpperTorso");
		if (torso && torso.IsA("BasePart")) {
			const a = new Instance("Attachment");
			a.Name = "WindArcs";
			// Emits backwards (attachment up = +Z of the torso).
			a.CFrame = CFrame.fromMatrix(Vector3.zero, new Vector3(1, 0, 0), new Vector3(0, 0, 1));
			a.Parent = torso;
			const e = new Instance("ParticleEmitter");
			e.Texture = tex("WindArc");
			e.Rate = 7;
			e.Enabled = false;
			e.Lifetime = new NumberRange(0.22, 0.32);
			e.Speed = new NumberRange(10, 16);
			e.SpreadAngle = new Vector2(30, 30);
			e.Orientation = Enum.ParticleOrientation.VelocityParallel;
			e.Rotation = new NumberRange(-90);
			e.Size = seq([0, 1.6], [1, 2.8]);
			e.Transparency = seq([0, 0.55], [1, 1]);
			e.Color = new ColorSequence(Palette.White);
			e.LightEmission = 1;
			e.LightInfluence = 0;
			e.Brightness = 2;
			e.Parent = a;
			this.arcs = e;
		}
	}

	/** Briefly forces the strongest traces (dashes). */
	boost(seconds: number) {
		this.boostUntil = os.clock() + seconds;
	}

	step(speed: number, grounded: boolean) {
		let tier: Tier = "off";
		if (os.clock() < this.boostUntil || speed > Move.SprintSpeed - 3) tier = "sprint";
		else if (speed > Move.RunSpeed - 3) tier = "run";
		if (tier === this.tier) {
			if (this.arcs) this.arcs.Enabled = tier === "sprint" && grounded;
			return;
		}
		this.tier = tier;
		for (const trail of this.trails) {
			if (tier === "off") {
				trail.Enabled = false;
				continue;
			}
			// Properties change only when the tier changes, never per frame.
			trail.Transparency = TIERS[tier].transparency;
			trail.Lifetime = TIERS[tier].lifetime;
			trail.Enabled = true;
		}
		if (this.arcs) this.arcs.Enabled = tier === "sprint" && grounded;
	}

	destroy() {
		for (const trail of this.trails) {
			trail.Attachment0?.Destroy();
			trail.Attachment1?.Destroy();
			trail.Destroy();
		}
		this.arcs?.Parent?.Destroy();
	}
}

/** Burst at the start of a dash: `dir` is the travel direction. */
export function dashBurst(root: BasePart, ground: Vector3, dir: Vector3) {
	const chest = root.Position.add(new Vector3(0, 0.6, 0));
	const [normal, rotation] = flatAim(dir, new Vector3(0, 1, 0));
	const back = dir.mul(-1);
	const windRing = (delay: number, size: number): Layer => ({
		tex: "Ring",
		count: 1,
		delay,
		lifetime: 0.3,
		orientation: Enum.ParticleOrientation.VelocityPerpendicular,
		rotation,
		size: seq([0, size * 0.3], [1, size]),
		transparency: seq([0, 0.35], [1, 1]),
		color: Palette.White,
		brightness: 2,
	});
	// Wind rings stay where the dash began, perpendicular to it.
	emitAt(frameUp(chest, normal), [windRing(0, 7), windRing(0.05, 9.5)]);
	// Speed lines streaming backwards.
	emitAt(frameUp(chest.add(dir.mul(1.5)), back), [
		{
			tex: "Spark",
			count: 9,
			lifetime: [0.12, 0.2],
			orientation: Enum.ParticleOrientation.VelocityParallel,
			rotation: -90,
			speed: [60, 95],
			spread: 14,
			size: seq([0, 0.5], [1, 0.1]),
			squash: seq([0, -3], [1, -1.5]),
			transparency: seq([0, 0.25], [1, 1]),
			color: cseq([0, Palette.White], [1, Palette.Lavender]),
			brightness: 3,
		},
		{
			tex: "WindArc",
			count: 3,
			delay: 0.02,
			lifetime: [0.22, 0.32],
			orientation: Enum.ParticleOrientation.VelocityParallel,
			rotation: -90,
			speed: [18, 28],
			spread: 35,
			drag: 5,
			size: seq([0, 2.5], [1, 4]),
			transparency: seq([0, 0.4], [1, 1]),
			color: Palette.White,
			brightness: 2,
		},
	]);
	// Kick-off dust and a ground ring.
	emitAt(frameUp(ground.add(new Vector3(0, 0.15, 0)), new Vector3(0, 1, 0)), [
		{
			tex: "Ring",
			count: 1,
			lifetime: 0.26,
			orientation: Enum.ParticleOrientation.VelocityPerpendicular,
			size: seq([0, 1], [1, 7]),
			transparency: seq([0, 0.3], [1, 1]),
			color: Palette.Lavender,
			brightness: 1.5,
		},
	]);
	emitAt(frameUp(ground.add(new Vector3(0, 0.5, 0)), back.add(new Vector3(0, 0.5, 0))), [
		{
			tex: "Dust",
			count: 3,
			lifetime: [0.6, 0.9],
			speed: [8, 14],
			spread: 40,
			drag: 4,
			size: seq([0, 1.6], [1, 3.4]),
			transparency: seq([0, 0.4], [0.6, 0.6], [1, 1]),
			color: Palette.Dust,
			lightEmission: 0,
			timeScale: 0.85,
		},
	]);
}
