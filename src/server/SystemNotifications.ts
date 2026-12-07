// src/server/SystemNotifications.ts
// Server side of System notifications: fires them to a player and validates the choice that comes back.
// Rewards and other data changes happen here, after the check, never on the client.
import { Players } from "@rbxts/services";
import { getSystemRemotes } from "shared/Remotes";
import { allowedChoices, NotifyChoice, NotifyData } from "shared/UI/SystemWindow/Types";

interface Pending {
	readonly kind: string;
	readonly allowed: Set<string>;
	readonly onChoice?: (choice: NotifyChoice) => void;
}

const remotes = getSystemRemotes();
const pending = new Map<Player, Map<number, Pending>>();
let nextId = 0;

/** Send a notification. `onChoice` runs only for a choice the notification actually offered. */
export function notifyPlayer(player: Player, data: NotifyData, onChoice?: (choice: NotifyChoice) => void): void {
	if (data.kind === "levelup") {
		remotes.notify.FireClient(player, 0, data);
		return;
	}
	const id = ++nextId;
	let map = pending.get(player);
	if (!map) {
		map = new Map();
		pending.set(player, map);
	}
	map.set(id, { kind: data.kind, allowed: allowedChoices(data), onChoice });
	remotes.notify.FireClient(player, id, data);
}

/** One level gained (merges on the client). */
export function levelUpPlayer(player: Player): void {
	remotes.notify.FireClient(player, 0, { kind: "levelup" } satisfies NotifyData);
}

remotes.choice.OnServerEvent.Connect((player, id, choice) => {
	if (!typeIs(id, "number") || !typeIs(choice, "string")) return;
	const entry = pending.get(player)?.get(id);
	if (!entry) {
		warn(`[SystemUI/server] ${player.Name} sent a choice for unknown #${id}`);
		return;
	}
	if (!entry.allowed.has(choice)) {
		warn(`[SystemUI/server] ${player.Name} sent "${choice}" for #${id} (${entry.kind}); not offered`);
		return;
	}
	pending.get(player)?.delete(id);
	print(`[SystemUI/server] #${id} ${entry.kind} → ${choice} (${player.Name})`);
	if (entry.onChoice) task.spawn(entry.onChoice, choice);
});

Players.PlayerRemoving.Connect((player) => pending.delete(player));
