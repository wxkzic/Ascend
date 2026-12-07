// src/shared/UI/Sounds.ts
// Sound hooks for the System UI. IDs come later: an empty id is a silent no-op.
import { SoundService } from "@rbxts/services";

export type UISound =
	| "open"
	| "typeTick"
	| "hover"
	| "confirm"
	| "decline"
	| "countdownTick"
	| "penaltyAlarm"
	| "glitch"
	| "levelUp"
	| "tick"
	| "close";

const IDS: Record<UISound, string> = {
	open: "",
	typeTick: "",
	hover: "",
	confirm: "",
	decline: "",
	countdownTick: "",
	penaltyAlarm: "",
	glitch: "",
	levelUp: "",
	tick: "",
	close: "",
};

const cache = new Map<UISound, Sound>();

export function playSound(name: UISound): void {
	const id = IDS[name];
	if (id === "") return;
	let sound = cache.get(name);
	if (!sound) {
		sound = new Instance("Sound");
		sound.Name = `SystemUI_${name}`;
		sound.SoundId = `rbxassetid://${id}`;
		sound.Parent = SoundService;
		cache.set(name, sound);
	}
	sound.TimePosition = 0;
	sound.Play();
}
