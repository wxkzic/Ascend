// Server side of skills. The client plays Shadow Step at once (teleport and
// all) for responsiveness; this script decides whether it does damage.
//
// Checks: cooldown, the target is a living non-player humanoid in range when
// the skill starts, and at each hit time the attacker is actually next to it
// (the teleport has replicated). Damage only ever goes to mobs, never players.

import { Players } from "@rbxts/services";
import { ShadowStep } from "shared/Anim/Config";
import { getAnimRemotes } from "shared/Anim/Net";
import { asMob, attackerRoot, damageMob } from "./Combat/Damage";

const remotes = getAnimRemotes();
/** Lag allowances: extra range at the start, and how long a hit may wait for the teleport. */
const RANGE_SLACK = 8;
const STRIKE_REACH = 11;
const HIT_GRACE = 0.6;
const COOLDOWN_SLACK = 0.5;
/** Push per hit (the second one launches the mob a little). */
const KNOCK = [4, 18];

const readyAt = new Map<Player, number>();
Players.PlayerRemoving.Connect((p) => readyAt.delete(p));

/** Waits (up to HIT_GRACE) for the attacker to be next to the target, then deals the hit. */
function strike(player: Player, humanoid: Humanoid, root: BasePart, damage: number, knock: number) {
	const deadline = os.clock() + HIT_GRACE;
	while (os.clock() <= deadline) {
		const me = attackerRoot(player);
		if (!me || humanoid.Health <= 0 || !root.Parent) return;
		if (me.Position.sub(root.Position).Magnitude <= STRIKE_REACH) {
			damageMob(humanoid, root, damage, me.Position, knock);
			return;
		}
		task.wait(0.05);
	}
}

remotes.Action.OnServerEvent.Connect((player, action, _dir, target) => {
	if (action !== "ShadowStep") return;
	const now = os.clock();
	if (now < (readyAt.get(player) ?? 0)) return;
	const found = asMob(target);
	const me = attackerRoot(player);
	if (!found || !me) return;
	const [, humanoid, root] = found;
	if (me.Position.sub(root.Position).Magnitude > ShadowStep.Range + RANGE_SLACK) return;
	readyAt.set(player, now + ShadowStep.Cooldown - COOLDOWN_SLACK);

	const times = ShadowStep.Times;
	task.delay(times.hit1, () => strike(player, humanoid, root, ShadowStep.Damage[0], KNOCK[0]));
	task.delay(times.hit2, () => strike(player, humanoid, root, ShadowStep.Damage[1], KNOCK[1]));
});
