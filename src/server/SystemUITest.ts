// src/server/SystemUITest.ts
// Studio-only chat command to fire every notification kind through the real remotes.
//   /sysui prompt | info | class | quest | rewards | levelup | level3 | chain | all
//   /sysui fx full | reduced | off
//   /sysui debug [on | off]   layout overlay: target bar lines + layer outlines
import { Players, RunService, TextChatService } from "@rbxts/services";
import { getSystemRemotes } from "shared/Remotes";
import type { NotifyData } from "shared/UI/SystemWindow/Types";
import { levelUpPlayer, notifyPlayer } from "./SystemNotifications";

const PRESETS: Record<string, NotifyData> = {
	prompt: {
		kind: "prompt",
		title: "Notification",
		icon: true,
		lines: [
			"You have qualified to become a Player.",
			'The offer expires in <font color="#FF3D5E">[timer]</font>.',
			"Will you accept?",
		],
		actions: [
			{ id: "yes", label: "Yes", primary: true },
			{ id: "no", label: "No", cancel: true },
		],
		timeout: 10,
	},
	info: {
		kind: "info",
		title: "Notification",
		icon: true,
		lines: ["You have entered a <b>safe zone</b>."],
	},
	class: {
		kind: "class",
		title: "Notification",
		icon: true,
		lines: ["Your class has changed"],
		from: "Wanderer",
		to: "Gatebreaker",
		actions: [{ id: "ok", check: true, primary: true, cancel: true }],
	},
	quest: {
		kind: "quest",
		title: "Quest info",
		icon: true,
		sub: "[Daily Quest: <b><i>Gate Patrol</i></b> has arrived.]",
		goals: [
			{ name: "Defeat gate monsters", have: 30, need: 30 },
			{ name: "Clear an E-rank gate", have: 1, need: 1 },
			{ name: "Collect mana crystals", have: 6, need: 10 },
		],
		warn: 'WARNING: Unfinished daily quests carry a <font color="#FF3D5E">penalty</font> at reset.',
		actions: [{ id: "ok", check: true, primary: true, cancel: true }],
	},
	rewards: {
		kind: "rewards",
		title: "Quest rewards",
		icon: false,
		lines: ["You received rewards."],
		items: ["Full Recovery", "Ability Points +5", "Skill: <b><i>Swift Step</i></b>"],
		ask: "Accept these rewards?",
		actions: [
			{ id: "yes", label: "Yes", primary: true },
			{ id: "no", label: "No", cancel: true },
		],
	},
};

function run(player: Player, args: string[]) {
	const cmd = args[0] ?? "";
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
	} else if (cmd === "debug") {
		getSystemRemotes().debug?.FireClient(player, "debug", args[1] ?? "toggle");
	} else if (cmd === "fx") {
		getSystemRemotes().debug?.FireClient(player, "fx", args[1] ?? "full");
	} else {
		print(
			"[SystemUI/test] /sysui prompt|info|class|quest|rewards|levelup|level3|chain|all  ·  /sysui fx full|reduced|off  ·  /sysui debug [on|off]",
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
