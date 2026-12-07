// src/server/StatusService.ts
// Player level, EXP, vitals and stats. In memory for now (persistence comes with the data store).
// Every change goes through here and is pushed to the client as a snapshot. Spec: docs/ui/status.md §5.
import { Players } from "@rbxts/services";
import { getSystemRemotes } from "shared/Remotes";
import {
	AP_PER_LEVEL,
	expMax,
	derive,
	noGear,
	ResetResult,
	SpendResult,
	START_STAT,
	STATS,
	StatBlock,
	statBlock,
	StatusSnapshot,
	sumStats,
	validateSpend,
} from "shared/StatFormulas";
import { levelUpPlayer } from "./SystemNotifications";

interface PlayerStatus {
	level: number;
	exp: number;
	job: string;
	title: string;
	hpFrac: number;
	mpFrac: number;
	fatigue: number;
	base: StatBlock;
	ap: number;
}

/** Calls per second a player may make to StatusSpend / StatusReset. */
const RATE_LIMIT = 5;

const remotes = getSystemRemotes();
const states = new Map<Player, PlayerStatus>();
const calls = new Map<Player, number[]>();

function fresh(): PlayerStatus {
	return {
		level: 1,
		exp: 0,
		job: "None",
		title: "None",
		hpFrac: 1,
		mpFrac: 1,
		fatigue: 0,
		base: statBlock(START_STAT),
		ap: 0,
	};
}

function get(player: Player): PlayerStatus {
	let s = states.get(player);
	if (!s) {
		s = fresh();
		states.set(player, s);
	}
	return s;
}

function snapshot(s: PlayerStatus): StatusSnapshot {
	const gear = noGear();
	const d = derive(s.level, s.base, gear);
	return {
		level: s.level,
		exp: s.exp,
		expMax: expMax(s.level),
		job: s.job,
		title: s.title,
		hp: math.round(d.maxHp * s.hpFrac),
		hpMax: d.maxHp,
		mp: math.round(d.maxMp * s.mpFrac),
		mpMax: d.maxMp,
		fatigue: s.fatigue,
		base: s.base,
		gear,
		ap: s.ap,
		allocated: sumStats(s.base) - START_STAT * STATS.size(),
	};
}

function push(player: Player): void {
	remotes.statusChanged.FireClient(player, snapshot(get(player)));
}

/** True if this call is within the per-player rate limit (sliding one-second window). */
function allowCall(player: Player): boolean {
	const now = os.clock();
	const recent = (calls.get(player) ?? []).filter((t) => now - t < 1);
	if (recent.size() >= RATE_LIMIT) {
		calls.set(player, recent);
		return false;
	}
	recent.push(now);
	calls.set(player, recent);
	return true;
}

remotes.statusGet.OnServerInvoke = (player) => snapshot(get(player));

remotes.statusSpend.OnServerInvoke = (player, raw): SpendResult => {
	const s = get(player);
	if (!allowCall(player)) {
		warn(`[Status/server] ${player.Name} spend ignored: rate limit`);
		return { ok: false, reason: "rate limit", snapshot: snapshot(s) };
	}
	const check = validateSpend(raw, s.ap);
	if (!check.ok) {
		warn(`[Status/server] ${player.Name} spend rejected: ${check.reason}`);
		return { ok: false, reason: check.reason, snapshot: snapshot(s) };
	}
	const spent = sumStats(check.spend);
	const base: Record<string, number> = { ...s.base };
	for (const k of STATS) base[k] += check.spend[k];
	s.base = base as StatBlock;
	s.ap -= spent;
	print(`[Status/server] ${player.Name} spent ${spent} AP → ${s.ap} left`);
	return { ok: true, snapshot: snapshot(s) };
};

remotes.statusReset.OnServerInvoke = (player): ResetResult => {
	const s = get(player);
	if (!allowCall(player)) {
		warn(`[Status/server] ${player.Name} reset ignored: rate limit`);
		return { ok: false, snapshot: snapshot(s) };
	}
	const refund = sumStats(s.base) - START_STAT * STATS.size();
	if (refund <= 0) return { ok: false, snapshot: snapshot(s) };
	s.base = statBlock(START_STAT);
	s.ap += refund;
	print(`[Status/server] ${player.Name} reset stats: ${refund} AP refunded → ${s.ap}`);
	return { ok: true, snapshot: snapshot(s) };
};

Players.PlayerRemoving.Connect((player) => {
	states.delete(player);
	calls.delete(player);
});

export const StatusService = {
	/** Add EXP; levels up while exp ≥ expMax (3 AP, HP/MP refilled, fatigue 0, one level-up notification each). */
	grantExp(player: Player, amount: number): void {
		if (amount <= 0 || amount % 1 !== 0) return;
		const s = get(player);
		s.exp += amount;
		let ups = 0;
		while (s.exp >= expMax(s.level)) {
			s.exp -= expMax(s.level);
			s.level++;
			s.ap += AP_PER_LEVEL;
			s.hpFrac = 1;
			s.mpFrac = 1;
			s.fatigue = 0;
			ups++;
			levelUpPlayer(player);
		}
		print(`[Status/server] ${player.Name} +${amount} EXP · ${ups} level(s) → level ${s.level}, AP ${s.ap}`);
		push(player);
	},

	/** Studio test: the mockup's state (level 18, Gate Walker, HP 72 %, MP 90 %, AP 5). */
	setDemo(player: Player): void {
		states.set(player, {
			level: 18,
			exp: 2600,
			job: "None",
			title: "Gate Walker",
			hpFrac: 0.72,
			mpFrac: 0.9,
			fatigue: 12,
			base: { STR: 22, VIT: 20, AGI: 18, INT: 12, PER: 14 },
			ap: 5,
		});
		print(`[Status/server] ${player.Name} demo state set`);
		push(player);
	},
};
