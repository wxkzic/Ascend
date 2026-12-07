// src/server/Showcase.ts
// Plays /sysui presets requested by the showcase panel in the live game. Off unless SHOWCASE_ENABLED.
// Only the listed preset commands are accepted (no debug / fx), with a short per-player cooldown.
import { Players } from "@rbxts/services";
import { SHOWCASE_COMMANDS, SHOWCASE_ENABLED, ShowcaseCommand } from "shared/Config";
import { getSystemRemotes } from "shared/Remotes";
import { playPreset } from "./SystemUITest";

/** Ignore repeat clicks closer together than this (seconds). */
const COOLDOWN = 1;
const lastRequest = new Map<Player, number>();

export function startShowcase(): void {
	if (!SHOWCASE_ENABLED) return;
	const remote = getSystemRemotes().showcase;
	if (!remote) return;
	remote.OnServerEvent.Connect((player, cmd) => {
		if (!typeIs(cmd, "string") || !SHOWCASE_COMMANDS.includes(cmd as ShowcaseCommand)) {
			warn(`[SystemUI/showcase] ${player.Name} sent an unknown command`);
			return;
		}
		const now = os.clock();
		if (now - (lastRequest.get(player) ?? -math.huge) < COOLDOWN) return;
		lastRequest.set(player, now);
		print(`[SystemUI/showcase] ${player.Name}: ${cmd}`);
		playPreset(player, cmd as ShowcaseCommand);
	});
	Players.PlayerRemoving.Connect((player) => lastRequest.delete(player));
	warn("[SystemUI/showcase] SHOWCASE_ENABLED: any player can play showcase presets. Turn off before going public.");
}
