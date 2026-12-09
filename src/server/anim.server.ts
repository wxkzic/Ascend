// Relays cosmetic animation actions between clients.
// Animations are procedural and run on every client, so the only thing that
// crosses the network is "player X started action Y". Nothing here grants
// gameplay effects: damage, hitboxes and cooldowns must be validated by the
// combat service when it is built.

import { Players, StarterPlayer, Workspace } from "@rbxts/services";
import { Move } from "shared/Anim/Config";
import { getAnimRemotes, isActionId } from "shared/Anim/Net";

const remotes = getAnimRemotes();

// Left Shift is the sprint key.
if (Move.DisableShiftLock) {
	StarterPlayer.EnableMouseLockOption = false;
	const apply = (player: Player) => (player.DevEnableMouseLock = false);
	Players.PlayerAdded.Connect(apply);
	Players.GetPlayers().forEach(apply);
}

// Token bucket per player: at most BURST actions at once, refilling at RATE/s.
const RATE = 8;
const BURST = 6;
const buckets = new Map<Player, { tokens: number; last: number }>();

function allow(player: Player): boolean {
	const now = os.clock();
	const bucket = buckets.get(player) ?? { tokens: BURST, last: now };
	bucket.tokens = math.min(BURST, bucket.tokens + (now - bucket.last) * RATE);
	bucket.last = now;
	buckets.set(player, bucket);
	if (bucket.tokens < 1) return false;
	bucket.tokens -= 1;
	return true;
}

Players.PlayerRemoving.Connect((player) => buckets.delete(player));

remotes.Action.OnServerEvent.Connect((player, action, direction, target) => {
	if (!isActionId(action) || !allow(player)) return;
	const humanoid = player.Character?.FindFirstChildOfClass("Humanoid");
	if (!humanoid || humanoid.Health <= 0) return;

	// Only a flat, unit-ish direction is passed on.
	let dir = Vector3.zero;
	if (typeIs(direction, "Vector3") && direction.Magnitude === direction.Magnitude) {
		const flat = new Vector3(direction.X, 0, direction.Z);
		if (flat.Magnitude > 1e-3) dir = flat.Unit;
	}

	// A skill's target is passed on only if it is a model in the world.
	const aim =
		typeIs(target, "Instance") && target.IsA("Model") && target.IsDescendantOf(Workspace) ? target : undefined;

	for (const other of Players.GetPlayers()) {
		if (other !== player) remotes.Action.FireClient(other, player, action, dir, aim);
	}
});
