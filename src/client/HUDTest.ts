// src/client/HUDTest.ts
// Test data for the combat HUD (docs/ui/hud.md §5.2, §6), driven by /sysui hud | hp | effect in Studio and by
// the showcase panel's HUD buttons in the live game (ShowcasePanel.ts).
// Casting is faked locally here (MP spent, cooldowns, buffs); the real combat / item code will ask the
// server instead and call the same HUD API.
import { HUD, HudQuick, HudSkill, SlotKey, StatusEffect, StatusEffects } from "shared/UI/HUD";
import { playSound } from "shared/UI/Sounds";
import { Strings } from "shared/UI/Strings";

const T = Strings.Test.hud;
const E = T.effects;
const HP_MAX = 1320;
const MP_MAX = 640;
const POTION_CD = 5;

type Fx = Pick<StatusEffect, "kind" | "level" | "duration" | "icon"> & { readonly text: { name: string; desc: string } };
const fx = (f: Fx): StatusEffect => ({ kind: f.kind, level: f.level, duration: f.duration, icon: f.icon, name: f.text.name, desc: f.text.desc });

/** Effects for /sysui effect (the mockup's F.debuff / F.buff / F.spam data). */
const EFFECTS: Record<string, StatusEffect> = {
	poison: fx({ kind: "debuff", level: 2, duration: 6, icon: "poison", text: E.poison }),
	burn: fx({ kind: "debuff", level: 1, duration: 5, icon: "burn", text: E.burn }),
	slow: fx({ kind: "debuff", level: 3, duration: 5, icon: "slow", text: E.slow }),
	weak: fx({ kind: "debuff", level: 1, duration: 6, icon: "weak", text: E.weak }),
	haste: fx({ kind: "buff", level: 1, duration: 8, icon: "haste", text: E.haste }),
	shield: fx({ kind: "buff", level: 2, duration: 9, icon: "shield", text: E.barrier }),
};
const SPAM = ["poison", "burn", "haste", "poison", "slow", "shield", "poison", "burn", "slow", "poison"];

interface TestSkill extends HudSkill {
	readonly cooldown: number;
	readonly buff?: StatusEffect;
}
const SKILLS: (TestSkill | undefined)[] = [
	{ id: "rend", name: T.skills.rend, learned: true, cost: 80, cooldown: 7 },
	{ id: "swift", name: T.skills.swift, learned: true, cost: 120, cooldown: 30, buff: fx({ kind: "buff", level: 1, duration: 9, icon: "haste", text: E.swift }) },
	{ id: "veil", name: T.skills.veil, learned: true, cost: 200, cooldown: 20, buff: fx({ kind: "buff", level: 1, duration: 4, icon: "shield", text: E.veil }) },
	undefined,
	{ id: "eclipse", name: T.skills.eclipse, learned: false, cost: 300, cooldown: 60 },
];
const POTION_FX: Record<string, StatusEffect> = {
	hpot: fx({ kind: "buff", level: 1, duration: 8, icon: "shield", text: E.regen }),
	mpot: fx({ kind: "buff", level: 1, duration: 8, icon: "haste", text: E.manaFlow }),
};
/** Quick slots 1-3 with their starting counts (a fresh list each call; slot 3 empty). */
const quickStart = (): (HudQuick | undefined)[] => [
	{ id: "hpot", label: Strings.HUD.hp, count: 3 },
	{ id: "mpot", label: Strings.HUD.mp, count: 2 },
	undefined,
];
let QUICK = quickStart();

let started = false;
let visible = false;
let hp = HP_MAX * 0.72;
let mp = MP_MAX * 0.9;

const pushVitals = () => HUD.setVitals(hp, HP_MAX, mp, MP_MAX);

function onSlot(slot: SlotKey) {
	const quickIndex = ["1", "2", "3"].indexOf(slot);
	if (quickIndex >= 0) {
		const q = QUICK[quickIndex];
		if (!q || q.count <= 0) return HUD.flashNo(slot);
		QUICK[quickIndex] = { ...q, count: q.count - 1 };
		HUD.setQuick(QUICK);
		HUD.startCooldown(slot, POTION_CD);
		const effect = POTION_FX[q.id];
		if (effect) StatusEffects.apply(effect);
		playSound("tick");
		return;
	}
	const skill = SKILLS[["Q", "E", "R", "F", "T"].indexOf(slot)];
	if (!skill || !skill.learned || mp < (skill.cost ?? 0)) return HUD.flashNo(slot);
	mp -= skill.cost ?? 0;
	pushVitals();
	HUD.startCooldown(slot, skill.cooldown);
	if (skill.buff) StatusEffects.apply(skill.buff);
	playSound("tick");
}

/** Show the HUD with the test loadout (first call) or reset it to the test values. */
function show() {
	hp = HP_MAX * 0.72;
	mp = MP_MAX * 0.9;
	QUICK = quickStart();
	visible = true;
	HUD.setVisible(true);
	HUD.setLevel(18, T.title);
	HUD.setExp(38, 100);
	HUD.setSkills(SKILLS);
	HUD.setQuick(QUICK);
	pushVitals();
	if (!started) {
		started = true;
		HUD.onSlotActivated.Connect(onSlot);
	}
	print("[HUD/test] test HUD: HP 72 %, MP 90 %, Lv.18, EXP 38 % · Q E R cast, F empty, T locked, 1-2 potions");
}

export const HUDTest = {
	/** /sysui hud | hp <0-100> | effect <name|spam> */
	run(command: string, arg: string) {
		if (command === "hud" || !started) show();
		if (command === "hp") {
			const n = tonumber(arg);
			if (n === undefined) return print("[HUD/test] /sysui hp <0-100>");
			hp = (HP_MAX * math.clamp(n, 0, 100)) / 100;
			pushVitals();
		} else if (command === "effect") {
			if (arg === "spam") {
				SPAM.forEach((name, i) => task.delay(i * 0.22, () => StatusEffects.apply(EFFECTS[name])));
				return;
			}
			const effect = EFFECTS[arg];
			if (!effect) return print("[HUD/test] /sysui effect poison|burn|slow|weak|haste|shield|spam");
			StatusEffects.apply(effect);
		}
	},
	/** Showcase panel: show the test HUD (reset to the test values) or hide it. Returns whether it is shown. */
	toggle(): boolean {
		if (visible) {
			visible = false;
			HUD.setVisible(false);
		} else show();
		return visible;
	},
	/** Showcase panel: HP to 20 % (red, pulsing) or back to full. Returns whether HP is now low. */
	toggleLowHp(): boolean {
		const low = hp / HP_MAX >= 0.3;
		HUDTest.run("hp", low ? "20" : "100");
		return low;
	},
};
