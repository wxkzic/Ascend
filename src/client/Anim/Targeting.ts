// Picks a skill target and works out where "behind it" is. Used by the local
// controller (to aim and teleport) and by every client's effects (to place the
// thrown dagger and the reappear burst at the same spot).

import { Players, Workspace } from "@rbxts/services";

/** Widest angle (degrees) off the camera's look a target may be. */
const MAX_ANGLE = 50;

export function targetRoot(model: Model): BasePart | undefined {
	const root = model.FindFirstChild("HumanoidRootPart") ?? model.PrimaryPart;
	return root?.IsA("BasePart") ? root : undefined;
}

function aliveHumanoid(model: Model): Humanoid | undefined {
	const humanoid = model.FindFirstChildOfClass("Humanoid");
	return humanoid && humanoid.Health > 0 ? humanoid : undefined;
}

/**
 * The best living, non-player humanoid within range: closest to where the
 * camera looks, then closest in distance, with a clear line of sight.
 */
export function findTarget(attacker: Model, from: Vector3, look: Vector3, range: number): Model | undefined {
	const params = new OverlapParams();
	params.FilterType = Enum.RaycastFilterType.Exclude;
	params.FilterDescendantsInstances = [attacker];
	const flatLook = new Vector3(look.X, 0, look.Z).Unit;
	const seen = new Set<Model>();
	let best: Model | undefined;
	let bestScore = math.huge;
	for (const part of Workspace.GetPartBoundsInRadius(from, range, params)) {
		const model = part.FindFirstAncestorOfClass("Model");
		if (!model || seen.has(model)) continue;
		seen.add(model);
		if (Players.GetPlayerFromCharacter(model) || !aliveHumanoid(model)) continue;
		const root = targetRoot(model);
		if (!root) continue;
		const offset = root.Position.sub(from);
		const flat = new Vector3(offset.X, 0, offset.Z);
		if (flat.Magnitude < 1e-3 || offset.Magnitude > range) continue;
		const angle = math.deg(math.acos(math.clamp(flat.Unit.Dot(flatLook), -1, 1)));
		if (angle > MAX_ANGLE) continue;
		const score = angle + offset.Magnitude * 0.8;
		if (score >= bestScore) continue;
		const ray = new RaycastParams();
		ray.FilterType = Enum.RaycastFilterType.Exclude;
		ray.FilterDescendantsInstances = [attacker, model];
		if (Workspace.Raycast(from, offset, ray)) continue;
		best = model;
		bestScore = score;
	}
	return best;
}

/**
 * Where the attacker reappears: a few studs behind the target (opposite its
 * facing), pulled in if a wall is there, standing on the ground, facing it.
 */
export function behindCFrame(target: BasePart, attacker: Model, distance: number, rootHeight: number): CFrame {
	const look = target.CFrame.LookVector;
	let back = new Vector3(-look.X, 0, -look.Z);
	back = back.Magnitude > 1e-3 ? back.Unit : new Vector3(0, 0, 1);
	const ray = new RaycastParams();
	ray.FilterType = Enum.RaycastFilterType.Exclude;
	ray.FilterDescendantsInstances = [attacker, target.Parent ?? target];
	const origin = target.Position;
	const wall = Workspace.Raycast(origin, back.mul(distance + 1), ray);
	const reach = wall ? math.max(1.2, wall.Distance - 1) : distance;
	let pos = origin.add(back.mul(reach));
	const ground = Workspace.Raycast(pos.add(new Vector3(0, 4, 0)), new Vector3(0, -14, 0), ray);
	if (ground) pos = new Vector3(pos.X, ground.Position.Y + rootHeight, pos.Z);
	return CFrame.lookAt(pos, new Vector3(origin.X, pos.Y, origin.Z));
}
