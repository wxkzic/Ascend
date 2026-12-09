// Server-side damage to mobs. Only models tagged as mobs (or, for skills that
// name a target, any non-player humanoid) can be hurt; players never are.

import { CollectionService, Players, Workspace } from "@rbxts/services";
import { HitSpec } from "shared/Combat/Hits";
import { MOB_TAG } from "shared/Combat/Mobs";

export function rootOf(model: Model): BasePart | undefined {
	const root = model.FindFirstChild("HumanoidRootPart") ?? model.PrimaryPart;
	return root?.IsA("BasePart") ? root : undefined;
}

/** A living, non-player humanoid model in the world, with its humanoid and root. */
export function asMob(target: unknown): [Model, Humanoid, BasePart] | undefined {
	if (!typeIs(target, "Instance") || !target.IsA("Model") || !target.IsDescendantOf(Workspace)) return undefined;
	if (Players.GetPlayerFromCharacter(target)) return undefined;
	const humanoid = target.FindFirstChildOfClass("Humanoid");
	const root = rootOf(target);
	if (!humanoid || humanoid.Health <= 0 || !root) return undefined;
	return [target, humanoid, root];
}

/** The attacker's root if their character is alive. */
export function attackerRoot(player: Player): BasePart | undefined {
	const character = player.Character;
	const humanoid = character?.FindFirstChildOfClass("Humanoid");
	if (!character || !humanoid || humanoid.Health <= 0) return undefined;
	return rootOf(character);
}

/** Deals damage and pushes the mob away from `from` (flat). */
export function damageMob(humanoid: Humanoid, root: BasePart, damage: number, from: Vector3, knock: number) {
	humanoid.TakeDamage(damage);
	if (knock <= 0 || humanoid.Health <= 0) return;
	const away = root.Position.sub(from);
	const flat = new Vector3(away.X, 0, away.Z);
	if (flat.Magnitude < 1e-3) return;
	root.ApplyImpulse(flat.Unit.mul(knock * root.AssemblyMass));
}

/** Every tagged mob inside the hit's range and cone in front of the attacker. */
export function mobsInHit(attacker: BasePart, spec: HitSpec): [Humanoid, BasePart][] {
	const look = attacker.CFrame.LookVector;
	const flatLook = new Vector3(look.X, 0, look.Z).Unit;
	const result: [Humanoid, BasePart][] = [];
	for (const model of CollectionService.GetTagged(MOB_TAG)) {
		const found = asMob(model);
		if (!found) continue;
		const [, humanoid, root] = found;
		const offset = root.Position.sub(attacker.Position);
		if (math.abs(offset.Y) > 6) continue;
		const flat = new Vector3(offset.X, 0, offset.Z);
		// Measured to the mob's near side, not its centre.
		if (flat.Magnitude - 1 > spec.range) continue;
		if (spec.arc < 180 && flat.Magnitude > 1.5) {
			const angle = math.deg(math.acos(math.clamp(flat.Unit.Dot(flatLook), -1, 1)));
			if (angle > spec.arc) continue;
		}
		result.push([humanoid, root]);
	}
	return result;
}
