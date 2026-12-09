// Resolves player attacks against mobs. The client animates at once; this
// script applies each hit of the move at its time from shared/Combat/Hits,
// using the attacker's position on the server at that moment.

import { Players } from "@rbxts/services";
import { Combo } from "shared/Anim/Config";
import { getAnimRemotes, isActionId } from "shared/Anim/Net";
import { HITS, HitSpec } from "shared/Combat/Hits";
import { attackerRoot, damageMob, mobsInHit } from "./Combat/Damage";

const remotes = getAnimRemotes();

/** Fastest a client may legitimately start attacks, and the move cooldowns (with lag slack). */
const MIN_INTERVAL = 0.2;
const COOLDOWNS: Partial<Record<string, number>> = {
	Heavy: Combo.HeavyCooldown - 0.2,
	Flurry: Combo.BranchCooldown - 0.15,
	CrossCut: Combo.BranchCooldown - 0.15,
	Rush: Combo.BranchCooldown - 0.15,
};
/** How long an air slam may take to touch down. */
const LANDING_WAIT = 1.2;

interface State {
	lastAttack: number;
	readyAt: Map<string, number>;
}
const states = new Map<Player, State>();
Players.PlayerRemoving.Connect((p) => states.delete(p));

function waitForLanding(player: Player): boolean {
	const deadline = os.clock() + LANDING_WAIT;
	while (os.clock() < deadline) {
		const humanoid = player.Character?.FindFirstChildOfClass("Humanoid");
		if (!humanoid || humanoid.Health <= 0) return false;
		if (humanoid.FloorMaterial !== Enum.Material.Air) return true;
		task.wait(0.03);
	}
	return false;
}

function resolve(player: Player, spec: HitSpec) {
	if (spec.onLanding && !waitForLanding(player)) return;
	const root = attackerRoot(player);
	if (!root) return;
	for (const [humanoid, mobRoot] of mobsInHit(root, spec)) {
		damageMob(humanoid, mobRoot, spec.damage, root.Position, spec.knock);
	}
}

remotes.Action.OnServerEvent.Connect((player, action) => {
	if (!isActionId(action)) return;
	const hits = HITS[action];
	if (!hits) return;
	const now = os.clock();
	const state = states.get(player) ?? { lastAttack: 0, readyAt: new Map() };
	states.set(player, state);
	if (now - state.lastAttack < MIN_INTERVAL) return;
	if (now < (state.readyAt.get(action) ?? 0)) return;
	state.lastAttack = now;
	const cooldown = COOLDOWNS[action];
	if (cooldown !== undefined) state.readyAt.set(action, now + cooldown);
	for (const spec of hits) task.delay(spec.t, () => resolve(player, spec));
});
