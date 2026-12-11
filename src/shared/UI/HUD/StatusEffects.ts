// src/shared/UI/HUD/StatusEffects.ts
// Buffs and debuffs (docs/ui/hud.md §5.3): a chip in the tray for the effect's life, plus a short card
// (max 2 at once, 2.4 s). Same name again stacks and refreshes instead of adding. The spec calls this
// `Effects`; it is `StatusEffects` here because `Effects` is already the Full / Reduced / Off setting.
// Seconds on chips and cards refresh from ONE 0.15 s loop, running only while effects exist.
import { UILog } from "../Log";
import { playSound } from "../Sounds";
import { fill, Strings } from "../Strings";
import { descriptionLines, EffectCard } from "./EffectCard";
import { EffectChip, EffectKind } from "./EffectChip";
import { timed } from "./HudParts";

export interface StatusEffect {
	readonly kind: EffectKind;
	readonly name: string;
	readonly level: number;
	/** Seconds. */
	readonly duration: number;
	/** poison | burn | slow | weak | haste | shield (unknown → shield). */
	readonly icon: string;
	readonly desc: string;
}

interface Active {
	readonly effect: StatusEffect;
	stacks: number;
	endAt: number;
	readonly chip: EffectChip;
	card?: EffectCard;
	cardThread?: thread;
	expireThread?: thread;
}

const CARD_TIME = 2.4;
const MAX_CARDS = 2;
const TICK = 0.15;

let tray: Frame | undefined;
let column: Frame | undefined;
const active = new Map<string, Active>();
const openCards = new Set<EffectCard>();
let counter = 0;
let looping = false;
let cardRest = 0;

function cancel(t?: thread) {
	if (t) task.cancel(t);
}

function refreshSeconds() {
	const now = os.clock();
	for (const [, a] of active) {
		const left = a.endAt - now;
		a.chip.setSeconds(left);
		if (a.card && !a.card.closing) a.card.setSeconds(left);
	}
}

function ensureLoop() {
	if (looping) return;
	looping = true;
	task.spawn(() => {
		while (active.size() > 0) {
			refreshSeconds();
			task.wait(TICK);
		}
		looping = false;
	});
}

function dropCard(a: Active) {
	const card = a.card;
	if (!card) return;
	a.card = undefined;
	cancel(a.cardThread);
	a.cardThread = undefined;
	openCards.delete(card);
	card.close();
	// Still alive: the chip takes over, with a pulse.
	if (active.get(a.effect.name) === a) a.chip.pulse();
}

function armCard(a: Active) {
	cancel(a.cardThread);
	a.cardThread = task.delay(CARD_TIME, () => {
		a.cardThread = undefined;
		dropCard(a);
	});
}

function armExpire(a: Active) {
	cancel(a.expireThread);
	a.expireThread = task.delay(math.max(a.endAt - os.clock(), 0), () => {
		a.expireThread = undefined;
		remove(a);
	});
}

function remove(a: Active) {
	if (active.get(a.effect.name) !== a) return;
	active.delete(a.effect.name);
	cancel(a.expireThread);
	cancel(a.cardThread);
	if (a.card) {
		openCards.delete(a.card);
		a.card.close();
		a.card = undefined;
	}
	a.chip.expire();
	UILog.debug(`[HUD] effect expired: ${a.effect.kind} ${a.effect.name}`);
}

function apply(effect: StatusEffect): void {
	if (!tray || !column) return;
	// Measure first (may yield once per new text), then change state without yielding.
	const lines = descriptionLines(effect.desc);
	timed(`effect ${effect.name}`, () => {
		const now = os.clock();
		const level = fill(Strings.HUD.level, { n: effect.level });
		const existing = active.get(effect.name);
		if (existing) {
			existing.stacks++;
			existing.endAt = now + effect.duration;
			existing.chip.setStacks(existing.stacks);
			existing.chip.restartDrain(effect.duration);
			existing.chip.pulse();
			const card = existing.card;
			if (card && !card.closing) {
				card.setStacks(existing.stacks);
				card.restartDrain(effect.duration);
				armCard(existing);
			}
			armExpire(existing);
			refreshSeconds();
			playSound("tick");
			UILog.debug(`[HUD] effect stacked: ${effect.name} ×${existing.stacks}, timer ${effect.duration}s`);
			return;
		}
		counter++;
		const chip = new EffectChip(tray!, -counter, effect.kind, effect.icon);
		const a: Active = { effect, stacks: 1, endAt: now + effect.duration, chip };
		active.set(effect.name, a);
		chip.setStacks(1);
		chip.restartDrain(effect.duration);
		chip.appear();
		if (openCards.size() < MAX_CARDS) {
			const card = new EffectCard(column!, counter, { kind: effect.kind, name: effect.name, level, desc: effect.desc, lines });
			a.card = card;
			openCards.add(card);
			card.setStacks(1);
			card.restartDrain(effect.duration);
			card.open(cardRest);
			armCard(a);
		} else {
			chip.pulse();
		}
		armExpire(a);
		refreshSeconds();
		ensureLoop();
		playSound("tick");
		UILog.debug(`[HUD] effect ${effect.kind} ${effect.name} ${level} ${effect.duration}s${a.card ? "" : " (tray only)"}`);
	});
}

export const StatusEffects = {
	/** HUD build: where chips and cards go. */
	mount(trayFrame: Frame, cardColumn: Frame) {
		tray = trayFrame;
		column = cardColumn;
	},
	apply,
	/** Remove an effect now (chip and card go). */
	clear(name: string) {
		const a = active.get(name);
		if (a) remove(a);
	},
	/** Card rest transparency: 0, or 0.45 while the HUD is dimmed. New cards open at it. */
	setCardRest(rest: number) {
		cardRest = rest;
		for (const c of openCards) c.setRest(rest);
	},
	count: () => active.size(),
};
