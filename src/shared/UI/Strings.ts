// src/shared/UI/Strings.ts
// Every piece of text the player sees, grouped by window. Edit the text in quotes; nothing else needs to change.
//
// How to edit:
//  - Change only the words inside the quotes. Keep the names on the left (e.g. `title:`) as they are.
//  - {n}, {s} and [timer] are filled in by the game (a number, the seconds left). Keep them where the value should go.
//  - Rich text tags are allowed: <b>bold</b>, <i>italic</i>, <u>underline</u>.
//  - Coloured, glowing words: ${red("word")} (danger red) or ${green("word")} (gain green).
//    Change only the words inside the quotes; the colour and glow come from Theme (Glows.Red / Glows.Green).
//  - Keep new text about as long as the old text so it fits the same window and button sizes.
//  - No exact Solo Leveling names or lines (see CLAUDE.md). Genre words are fine.
import { glowText, Glows } from "./Theme";

/** Danger-red word with a red glow (Theme Glows.Red). */
const red = (text: string) => glowText(Glows.Red, text);
/** Gain-green word with a green glow (Theme Glows.Green). */
const green = (text: string) => glowText(Glows.Green, text);

export const Strings = {
	/** Shared by every System window. */
	Common: {
		notificationTitle: "Notification",
		yes: "Yes",
		no: "No",
		/** Countdown in timed prompts. {s} = seconds with two decimals. */
		seconds: "{s} seconds",
		/** Badge, bottom right, when notifications are waiting. {n} = how many. */
		queued: "+{n} queued",
	},

	/** Level-up window. One line per level, up to 4. */
	LevelUp: {
		line: "<b><i>Leveled up!</i></b>",
	},

	/** Quest info window. */
	Quest: {
		goalHeading: "<u>GOAL</u>",
	},

	/** Shared by every menu window (Status, Equipment / Inventory, Skill Tree). */
	Menu: {
		/** Detail card title prefix for items (Inventory / Equipment). */
		itemPrefix: "ITEM: ",
		/** Close button glyph (U+00D7, in Montserrat). */
		close: "×",
	},

	/** Status window. {n} = a number the game fills in. */
	Status: {
		title: "Status",
		level: "LEVEL",
		job: "JOB:",
		titleLabel: "TITLE:",
		exp: "EXP",
		hp: "HP",
		mp: "MP",
		fatigue: "FATIGUE",
		/** Stat key in a row, {k} = STR, VIT, … */
		statKey: "{k}:",
		/** Caption under the stat points number: two centred lines, broken like the mockup ("Available / …"). */
		availablePoints: ["Available", "Stat Points"],
		resetAll: "Reset all stats",
		reset: "Reset",
		confirm: "Confirm",
		notePendingOne: "1 point pending",
		notePendingMany: "{n} points pending",
		noteSpendOne: "1 point to spend",
		noteSpendMany: "{n} points to spend",
		noteNone: "No points to spend",
		details: "DETAILS",
		detailRows: {
			maxHp: "Max HP",
			maxMp: "Max MP",
			attack: "Attack",
			defence: "Defence",
			crit: "Critical rate",
			attackSpeed: "Attack speed",
			mpRegen: "MP regen",
			damageTaken: "Damage taken",
		},
		/** Preview after a DETAILS value while points are pending. If ▲ shows as a box in-game, use "+{n}". */
		detailUp: "▲{n}",
		/** Stat card meta row. */
		metaBase: "Base {n}",
		metaGear: "Gear +{n}",
		metaPending: "Pending +{n}",
		/** Current / max under bars. */
		ratio: "{a} / {b}",
		/** DETAILS "Damage taken": physical / magic reduction. */
		damageTaken: "−{a}% / −{b}%",
		plus: "+",
		minus: "−",
		/** Gear chip and pending chip in a stat row. */
		gearChip: "+{n}",
		pendingChip: "(+{n})",
		stats: {
			STR: { name: "Strength", desc: "Raises physical attack. 1 STR = 3 ATK." },
			VIT: { name: "Vitality", desc: "Raises max HP and defence. 1 VIT = 20 HP." },
			AGI: { name: "Agility", desc: "Raises attack and movement speed." },
			INT: { name: "Intelligence", desc: "Raises max MP and mana regeneration. 1 INT = 10 MP." },
			PER: { name: "Perception", desc: "Raises critical rate and detection range." },
		},
		/** "Reset all stats" confirmation (System prompt). */
		resetPrompt: {
			lines: [
				"Reset all stats?",
				`${red("{n} stat points")} will return to the pool.`,
				"This cannot be undone.",
			],
			reset: "Reset",
			cancel: "Cancel",
		},
	},

	/** Combat HUD (docs/ui/hud.md). */
	HUD: {
		/** Identity block level: {n} = level. */
		level: "Lv.{n}",
		/** Identity block under the title: {p} = EXP percent with one decimal. */
		expPercent: "EXP {p}%",
		hp: "HP",
		mp: "MP",
		/** Bar numbers: current / max with thousands commas. */
		ratio: "{a} / {b}",
		/** Ultimate slot name. */
		ultimate: "ULT",
		/** Key hints in the slot corners: skills Q E R F + ultimate T, then quick slots 1-3. */
		skillKeys: ["Q", "E", "R", "F", "T"],
		quickKeys: ["1", "2", "3"],
		/** Stack count on a chip and after a card name. {n} = stacks. */
		stacks: "×{n}",
		stacksAfterName: " ×{n}",
		/** Seconds left: whole seconds (10 s and up on chips) and one decimal. */
		secondsWhole: "{s}s",
		secondsTenths: "{s}s",
		buff: "[Buff]",
		debuff: "[Debuff]",
	},

	/** Showcase panel buttons (live game, only while SHOWCASE_ENABLED). One per /sysui preset. */
	Showcase: {
		prompt: "Prompt",
		info: "Info",
		class: "Class change",
		quest: "Quest",
		rewards: "Rewards",
		rewards7: "Rewards (7 rows)",
		levelup: "Level up",
		level3: "Level up x3",
		chain: "Chain (3)",
		all: "Play all",
		status: "Status window",
		/** Client-only HUD buttons (the test HUD, docs/ui/hud.md). */
		hudShow: "Show HUD",
		hudHide: "Hide HUD",
		hpLow: "HUD: low HP",
		hpFull: "HUD: full HP",
		effects: "HUD: effects",
	},

	/** Test notifications fired by /sysui and the showcase panel. */
	Test: {
		/** /sysui hud test loadout (from the mockup). */
		hud: {
			title: "Gate Walker",
			skills: {
				rend: "Rending Strike",
				swift: "Swift Step",
				veil: "Shadow Veil",
				eclipse: "Eclipse Edge",
			},
			healingPotion: "Healing Potion",
			manaPotion: "Mana Potion",
			/** Effects: name, level, description. */
			effects: {
				swift: { name: "Swift Step", desc: "Movement speed +25%." },
				veil: { name: "Shadow Veil", desc: "Monsters lose track of you." },
				regen: { name: "Regeneration", desc: "Restore 3% of max HP every second." },
				manaFlow: { name: "Mana Flow", desc: "Restore 4% of max MP every second." },
				poison: { name: "Poison", desc: "Lose 1% of max HP every second." },
				burn: { name: "Burn", desc: "Lose 2% of max HP every second." },
				slow: { name: "Slow", desc: "Movement speed −30%." },
				weak: { name: "Weakness", desc: "Attack −15%." },
				haste: { name: "Haste", desc: "Movement and attack speed +20%." },
				barrier: { name: "Barrier", desc: "Absorbs the next 300 damage." },
			},
		},
		prompt: {
			lines: [
				"You have been registered as a Player.",
				`The offer expires in ${red("[timer]")}.`,
				"Will you accept?",
			],
		},
		info: {
			lines: ["You have entered a <b>safe zone</b>."],
		},
		classChange: {
			lines: ["Your class has changed"],
			from: "Wanderer",
			to: "Gatebreaker",
		},
		quest: {
			title: "Quest info",
			sub: "[Daily Quest issued: <b><i>Gate Patrol</i></b>]",
			goals: ["Defeat gate monsters", "Clear an E-rank gate", "Collect mana crystals"],
			warn: `WARNING: Finish your daily quests before reset, or face a ${red("penalty")}.`,
		},
		rewards: {
			title: "Quest rewards",
			lines: ["You received rewards."],
			items: ["HP/MP Restored", "Stat Points +5", "Skill: <b><i>Swift Step</i></b>"],
			ask: "Accept these rewards?",
			/** Extra rows for /sysui rewards7 (checks the list scrolls past 5 rows). */
			extraItems: ["Mana Crystal x3", "Gold +500", "Gate Key (E-rank)", "Healing Potion x2"],
		},
	},
} as const;

/** Fill {name} placeholders: fill("+{n} queued", { n: 3 }) → "+3 queued". */
export function fill(text: string, values: Record<string, string | number>): string {
	const [out] = text.gsub("{(%w+)}", (key: string) => {
		const v = values[key];
		return v !== undefined ? tostring(v) : `{${key}}`;
	});
	return out;
}
