// Training mobs ("Shades"): dark R15 figures with violet eyes that stand their
// ground, turn to face the nearest player, take hits, die and respawn.
//
// Where they stand: every BasePart in a Workspace folder named "MobSpawns"
// (the part's position and facing). Without that folder, four spawn in a line
// a short walk in front of the SpawnLocation, facing it.

import { CollectionService, Players, RunService, Workspace } from "@rbxts/services";
import { MOB_TAG, NO_WEAPON_ATTRIBUTE } from "shared/Combat/Mobs";

/** Same tag the client animator uses for NPCs (Anim/Characters.ts). */
const ANIMATED_TAG = "AscendAnimated";
const MAX_HEALTH = 120;
const RESPAWN_DELAY = 4;
/** Players farther than this are ignored when choosing whom to face. */
const WATCH_RANGE = 45;
const SKIN = Color3.fromRGB(34, 28, 48);
const CLOTH = Color3.fromRGB(18, 14, 28);
const EYES = Color3.fromRGB(170, 120, 255);

const folder = new Instance("Folder");
folder.Name = "Mobs";
folder.Parent = Workspace;

function groundY(pos: Vector3): number {
	const params = new RaycastParams();
	params.FilterType = Enum.RaycastFilterType.Exclude;
	params.FilterDescendantsInstances = [folder];
	const hit = Workspace.Raycast(pos.add(new Vector3(0, 20, 0)), new Vector3(0, -80, 0), params);
	return hit ? hit.Position.Y : pos.Y;
}

function spawnPoints(): CFrame[] {
	const custom = Workspace.FindFirstChild("MobSpawns");
	if (custom) {
		const points = custom.GetChildren().filter((c): c is BasePart => c.IsA("BasePart"));
		if (points.size() > 0) return points.map((p) => p.CFrame);
	}
	const spawn = Workspace.FindFirstChildWhichIsA("SpawnLocation", true);
	const base = spawn ? spawn.CFrame : new CFrame(0, 0, 0);
	const flatLook = new Vector3(base.LookVector.X, 0, base.LookVector.Z);
	const look = flatLook.Magnitude > 1e-3 ? flatLook.Unit : new Vector3(0, 0, -1);
	const right = look.Cross(new Vector3(0, 1, 0));
	return [-10, -3.5, 3.5, 10].map((x, i) => {
		const pos = base.Position.add(look.mul(26 + (i % 2) * 3)).add(right.mul(x));
		return CFrame.lookAt(pos, pos.sub(look));
	});
}

function eye(head: BasePart, x: number) {
	const part = new Instance("Part");
	part.Name = "Eye";
	part.Size = new Vector3(0.22, 0.08, 0.05);
	part.Material = Enum.Material.Neon;
	part.Color = EYES;
	part.CanCollide = false;
	part.CanQuery = false;
	part.CanTouch = false;
	part.Massless = true;
	part.CastShadow = false;
	const weld = new Instance("Weld");
	weld.Part0 = head;
	weld.Part1 = part;
	weld.C0 = new CFrame(x, 0.12, -head.Size.Z / 2);
	weld.Parent = part;
	part.Parent = head;
}

function build(): Model {
	const desc = new Instance("HumanoidDescription");
	desc.HeadColor = SKIN;
	desc.LeftArmColor = SKIN;
	desc.RightArmColor = SKIN;
	desc.TorsoColor = CLOTH;
	desc.LeftLegColor = CLOTH;
	desc.RightLegColor = CLOTH;
	const model = Players.CreateHumanoidModelFromDescription(desc, Enum.HumanoidRigType.R15);
	model.Name = "Shade";
	const humanoid = model.FindFirstChildOfClass("Humanoid")!;
	humanoid.MaxHealth = MAX_HEALTH;
	humanoid.Health = MAX_HEALTH;
	humanoid.AutoRotate = false;
	humanoid.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.Viewer;
	humanoid.HealthDisplayType = Enum.HumanoidHealthDisplayType.AlwaysOn;
	model.FindFirstChild("Animate")?.Destroy();
	const head = model.FindFirstChild("Head");
	if (head?.IsA("BasePart")) {
		head.FindFirstChildOfClass("Decal")?.Destroy();
		eye(head, -0.2);
		eye(head, 0.2);
	}
	model.SetAttribute(NO_WEAPON_ATTRIBUTE, true);
	CollectionService.AddTag(model, MOB_TAG);
	CollectionService.AddTag(model, ANIMATED_TAG);
	return model;
}

/** Turns the mob toward the nearest living player in range (smoothly, via AlignOrientation). */
function faceNearest(root: BasePart, align: AlignOrientation) {
	let best: Vector3 | undefined;
	let bestDistance = WATCH_RANGE;
	for (const player of Players.GetPlayers()) {
		const character = player.Character;
		const humanoid = character?.FindFirstChildOfClass("Humanoid");
		const other = character?.FindFirstChild("HumanoidRootPart");
		if (!humanoid || humanoid.Health <= 0 || !other?.IsA("BasePart")) continue;
		const distance = other.Position.sub(root.Position).Magnitude;
		if (distance < bestDistance) {
			bestDistance = distance;
			best = other.Position;
		}
	}
	if (!best) return;
	const flat = new Vector3(best.X, root.Position.Y, best.Z);
	if (flat.sub(root.Position).Magnitude > 0.5) align.CFrame = CFrame.lookAt(root.Position, flat);
}

function spawnAt(point: CFrame) {
	const model = build();
	const humanoid = model.FindFirstChildOfClass("Humanoid")!;
	const root = model.FindFirstChild("HumanoidRootPart") as BasePart;
	const height = humanoid.HipHeight + root.Size.Y / 2;
	const pos = new Vector3(point.X, groundY(point.Position) + height, point.Z);
	model.PivotTo(CFrame.lookAt(pos, pos.add(new Vector3(point.LookVector.X, 0, point.LookVector.Z))));

	const attachment = new Instance("Attachment");
	attachment.Name = "FaceAttachment";
	attachment.Parent = root;
	const align = new Instance("AlignOrientation");
	align.Mode = Enum.OrientationAlignmentMode.OneAttachment;
	align.Attachment0 = attachment;
	align.Responsiveness = 12;
	align.MaxTorque = 1e6;
	align.CFrame = root.CFrame;
	align.Parent = root;

	model.Parent = folder;
	root.SetNetworkOwner(undefined);

	let timer = 0;
	const watch = RunService.Heartbeat.Connect((dt) => {
		timer += dt;
		if (timer < 0.1) return;
		timer = 0;
		faceNearest(root, align);
	});
	humanoid.Died.Connect(() => {
		watch.Disconnect();
		align.Destroy();
		task.delay(RESPAWN_DELAY, () => {
			model.Destroy();
			spawnAt(point);
		});
	});
}

// Let the map (and its SpawnLocation) load first.
task.defer(() => spawnPoints().forEach(spawnAt));
