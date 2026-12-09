// Builds the dagger on a rig's right hand in a reverse grip and owns its blade trail.
// Art swap without code changes: put a Model at ReplicatedStorage/AscendAssets/Weapons/Dagger
// with a part named Handle (grip centre, blade along +Z) and Attachments named
// TrailBase and TrailTip on the blade.

import { ReplicatedStorage } from "@rbxts/services";

const STEEL = Color3.fromRGB(34, 34, 44);
const GLOW = Color3.fromRGB(110, 80, 200);
/** Hand -> handle: grip centre in the fist, blade out of the pinky side, tipped down a little. */
const GRIP = new CFrame(0, -0.18, 0.02).mul(CFrame.Angles(math.rad(14), 0, 0));

function piece(
	model: Model,
	handle: BasePart | undefined,
	props: Partial<WritableInstanceProperties<Part>>,
	offset: CFrame,
): Part {
	const part = new Instance("Part");
	part.CanCollide = false;
	part.CanQuery = false;
	part.CanTouch = false;
	part.Massless = true;
	part.CastShadow = false;
	part.TopSurface = Enum.SurfaceType.Smooth;
	part.BottomSurface = Enum.SurfaceType.Smooth;
	for (const [key, value] of pairs(props)) (part as unknown as Record<string, unknown>)[key] = value;
	if (handle) {
		const weld = new Instance("Weld");
		weld.Part0 = handle;
		weld.Part1 = part;
		weld.C0 = offset;
		weld.Parent = part;
	}
	part.Parent = model;
	return part;
}

function buildDefault(): Model {
	const model = new Instance("Model");
	const handle = piece(
		model,
		undefined,
		{
			Name: "Handle",
			Size: new Vector3(0.15, 0.15, 0.42),
			Color: Color3.fromRGB(24, 20, 28),
			Material: Enum.Material.Fabric,
		},
		new CFrame(),
	);
	model.PrimaryPart = handle;
	piece(
		model,
		handle,
		{
			Name: "Pommel",
			Shape: Enum.PartType.Ball,
			Size: new Vector3(0.2, 0.2, 0.2),
			Color: STEEL,
			Material: Enum.Material.Metal,
		},
		new CFrame(0, 0, -0.25),
	);
	piece(
		model,
		handle,
		{ Name: "Guard", Size: new Vector3(0.1, 0.44, 0.09), Color: STEEL, Material: Enum.Material.Metal },
		new CFrame(0, 0, 0.25),
	);
	const blade = piece(
		model,
		handle,
		{
			Name: "Blade",
			Size: new Vector3(0.04, 0.2, 1.1),
			Color: STEEL,
			Material: Enum.Material.Metal,
			Reflectance: 0.12,
		},
		new CFrame(0, 0, 0.84),
	);
	// Diamond tip: a square rotated 45 degrees reads as a point at this size.
	piece(
		model,
		handle,
		{
			Name: "Tip",
			Size: new Vector3(0.04, 0.142, 0.142),
			Color: STEEL,
			Material: Enum.Material.Metal,
			Reflectance: 0.12,
		},
		new CFrame(0, 0, 1.39).mul(CFrame.Angles(math.rad(45), 0, 0)),
	);
	// Faint violet edges.
	for (const side of [-1, 1]) {
		piece(
			model,
			handle,
			{
				Name: "Edge",
				Size: new Vector3(0.045, 0.018, 1.08),
				Color: GLOW,
				Material: Enum.Material.Neon,
				Transparency: 0.6,
			},
			new CFrame(0, side * 0.1, 0.83),
		);
	}
	const base = new Instance("Attachment");
	base.Name = "TrailBase";
	base.Position = new Vector3(0, 0, -0.35);
	base.Parent = blade;
	const tip = new Instance("Attachment");
	tip.Name = "TrailTip";
	tip.Position = new Vector3(0, 0, 0.6);
	tip.Parent = blade;
	return model;
}

function sourceModel(): Model {
	const custom = ReplicatedStorage.FindFirstChild("AscendAssets")
		?.FindFirstChild("Weapons")
		?.FindFirstChild("Dagger");
	if (custom && custom.IsA("Model") && custom.FindFirstChild("Handle")) {
		const clone = custom.Clone();
		for (const d of clone.GetDescendants()) {
			if (d.IsA("BasePart")) {
				d.Anchored = false;
				d.CanCollide = false;
				d.CanQuery = false;
				d.Massless = true;
			}
		}
		return clone;
	}
	return buildDefault();
}

export class Weapon {
	readonly model: Model;
	private readonly trail?: Trail;

	constructor(character: Model, hand: BasePart) {
		this.model = sourceModel();
		this.model.Name = "AscendDagger";
		const handle = this.model.FindFirstChild("Handle") as BasePart;

		const grip = new Instance("Weld");
		grip.Name = "Grip";
		grip.Part0 = hand;
		grip.Part1 = handle;
		grip.C0 = GRIP;
		grip.Parent = handle;

		const base = this.model.FindFirstChild("TrailBase", true);
		const tip = this.model.FindFirstChild("TrailTip", true);
		if (base?.IsA("Attachment") && tip?.IsA("Attachment")) {
			const trail = new Instance("Trail");
			trail.Attachment0 = base;
			trail.Attachment1 = tip;
			trail.Lifetime = 0.17;
			trail.MinLength = 0;
			trail.FaceCamera = false;
			trail.LightEmission = 0.9;
			trail.LightInfluence = 0;
			trail.Color = new ColorSequence([
				new ColorSequenceKeypoint(0, Color3.fromRGB(255, 255, 255)),
				new ColorSequenceKeypoint(0.35, Color3.fromRGB(196, 170, 255)),
				new ColorSequenceKeypoint(1, Color3.fromRGB(90, 50, 200)),
			]);
			trail.Transparency = new NumberSequence([
				new NumberSequenceKeypoint(0, 0.05),
				new NumberSequenceKeypoint(0.5, 0.55),
				new NumberSequenceKeypoint(1, 1),
			]);
			trail.WidthScale = new NumberSequence([
				new NumberSequenceKeypoint(0, 1),
				new NumberSequenceKeypoint(1, 0.35),
			]);
			trail.Enabled = false;
			trail.Parent = handle;
			this.trail = trail;
		}
		this.model.Parent = character;
	}

	/** World position of the blade tip, if the model has a TrailTip attachment. */
	tipPosition(): Vector3 | undefined {
		const tip = this.model.FindFirstChild("TrailTip", true);
		return tip?.IsA("Attachment") ? tip.WorldPosition : undefined;
	}

	/** Hides the dagger in the hand (while a thrown copy is in flight). Local only. */
	setVisible(visible: boolean) {
		for (const d of this.model.GetDescendants()) {
			if (d.IsA("BasePart")) d.LocalTransparencyModifier = visible ? 0 : 1;
		}
		if (!visible) this.setTrail(false);
	}

	setTrail(on: boolean) {
		if (this.trail) this.trail.Enabled = on;
	}

	destroy() {
		this.model.Destroy();
	}
}
