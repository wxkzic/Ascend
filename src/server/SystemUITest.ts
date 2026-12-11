// src/server/SystemUITest.ts
// Studio-only chat command to fire every notification kind through the real remotes.
// The presets are also played by the showcase panel (see Showcase.ts) through `playPreset`.
//   /sysui prompt | info | class | quest | rewards | rewards7 | levelup | level3 | chain | all
//   /sysui status | statusdemo | exp <n>
//   /sysui hud | hp <0-100> | effect poison|burn|slow|weak|haste|shield|spam   combat HUD test data (docs/ui/hud.md)
//   /sysui fx full | reduced | off
//   /sysui debug [on | off]   every System window: overlay (bar lines, layers, text + spec boxes) + layout and text logs
import { Players, RunService, TextChatService } from "@rbxts/services";
import { getSystemRemotes } from "shared/Remotes";
import { SHOWCASE_COMMANDS, ShowcaseCommand } from "shared/Config";
import { Strings } from "shared/UI/Strings";
import type { NotifyData } from "shared/UI/SystemWindow/Types";
import { StatusService } from "./StatusService";
import { levelUpPlayer, notifyPlayer } from "./SystemNotifications";

const T = Strings.Test;
const C = Strings.Common;
const confirm = [{ id: "ok", check: true, primary: true, cancel: true }];
const yesNo = [
	{ id: "yes", label: C.yes, primary: true },
	{ id: "no", label: C.no, cancel: true },
];

const PRESETS: Record<string, NotifyData> = {
	prompt: {
		kind: "prompt",
		title: C.notificationTitle,
		icon: true,
		lines: [...T.prompt.lines],
		actions: yesNo,
		timeout: 10,
	},
	info: {
		kind: "info",
		title: C.notificationTitle,
		icon: true,
		lines: [...T.info.lines],
	},
	class: {
		kind: "class",
		title: C.notificationTitle,
		icon: true,
		lines: [...T.classChange.lines],
		from: T.classChange.from,
		to: T.classChange.to,
		actions: confirm,
	},
	quest: {
		kind: "quest",
		title: T.quest.title,
		icon: true,
		sub: T.quest.sub,
		goals: [
			{ name: T.quest.goals[0], have: 30, need: 30 },
			{ name: T.quest.goals[1], have: 1, need: 1 },
			{ name: T.quest.goals[2], have: 6, need: 10 },
		],
		warn: T.quest.warn,
		actions: confirm,
	},
	rewards: {
		kind: "rewards",
		title: T.rewards.title,
		icon: false,
		lines: [...T.rewards.lines],
		items: [...T.rewards.items],
		ask: T.rewards.ask,
		actions: yesNo,
	},
	rewards7: {
		kind: "rewards",
		title: T.rewards.title,
		icon: false,
		lines: [...T.rewards.lines],
		items: [...T.rewards.items, ...T.rewards.extraItems],
		ask: T.rewards.ask,
		actions: yesNo,
	},
};

/** Play one showcase preset for `player`. Same code path as `/sysui <cmd>`. */
export function playPreset(player: Player, cmd: ShowcaseCommand): void {
	const preset = PRESETS[cmd];
	if (preset) {
		notifyPlayer(player, preset);
	} else if (cmd === "levelup") {
		levelUpPlayer(player);
	} else if (cmd === "level3") {
		for (const at of [0, 0.4, 0.8]) task.delay(at, () => levelUpPlayer(player));
	} else if (cmd === "chain") {
		notifyPlayer(player, PRESETS.class);
		notifyPlayer(player, PRESETS.rewards);
		notifyPlayer(player, PRESETS.info);
	} else if (cmd === "all") {
		for (const name of ["prompt", "info", "class", "quest", "rewards"]) notifyPlayer(player, PRESETS[name]);
		levelUpPlayer(player);
	} else if (cmd === "status") {
		// Opens the window only. Studio: through the debug remote (the showcase panel opens it client-side).
		getSystemRemotes().debug?.FireClient(player, "status", "open");
	}
}

const isPreset = (cmd: string): cmd is ShowcaseCommand => SHOWCASE_COMMANDS.includes(cmd as ShowcaseCommand);

function run(player: Player, args: string[]) {
	const cmd = args[0] ?? "";
	if (isPreset(cmd)) {
		playPreset(player, cmd);
	} else if (cmd === "statusdemo") {
		StatusService.setDemo(player);
	} else if (cmd === "exp") {
		const n = tonumber(args[1]);
		if (n !== undefined && n > 0) StatusService.grantExp(player, math.floor(n));
		else print("[SystemUI/test] /sysui exp <n>");
	} else if (cmd === "hud" || cmd === "hp" || cmd === "effect") {
		getSystemRemotes().debug?.FireClient(player, cmd, args[1] ?? "");
	} else if (cmd === "debug") {
		getSystemRemotes().debug?.FireClient(player, "debug", args[1] ?? "toggle");
	} else if (cmd === "fx") {
		getSystemRemotes().debug?.FireClient(player, "fx", args[1] ?? "full");
	} else {
		print(
			"[SystemUI/test] /sysui prompt|info|class|quest|rewards|rewards7|levelup|level3|chain|all  ·  /sysui status|statusdemo|exp <n>  ·  /sysui hud|hp <0-100>|effect <name|spam>  ·  /sysui fx full|reduced|off  ·  /sysui debug [on|off]",
		);
	}
}

export function startSystemUITest(): void {
	if (!RunService.IsStudio()) return;
	const command = new Instance("TextChatCommand");
	command.Name = "SystemUITest";
	command.PrimaryAlias = "/sysui";
	command.Triggered.Connect((source, text) => {
		const player = Players.GetPlayerByUserId(source.UserId);
		if (!player) return;
		const args = text.split(" ").filter((s) => s !== "");
		args.shift();
		print(`[SystemUI/test] ${player.Name}: ${text}`);
		run(
			player,
			args.map((a) => a.lower()),
		);
	});
	command.Parent = TextChatService.FindFirstChild("TextChatCommands") ?? TextChatService;
	print("[SystemUI/test] Studio command ready: /sysui");
}
