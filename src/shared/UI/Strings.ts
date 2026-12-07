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
	},

	/** Test notifications fired by /sysui and the showcase panel. */
	Test: {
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
