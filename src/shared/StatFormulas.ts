// src/shared/StatFormulas.ts
// Stats, EXP curve, derived values and spend validation. Shared so the client's previews and the
// server's checks run the same code. Spec: docs/ui/status.md section 5.

export const STATS = ["STR", "VIT", "AGI", "INT", "PER"] as const;
export type StatKey = (typeof STATS)[number];
export type StatBlock = { readonly [K in StatKey]: number };
/** Gear bonuses: stats plus physical / magic damage reduction (%). All 0 until Equipment exists. */
export type GearBonus = StatBlock & { readonly PDR: number; readonly MDR: number };

export const START_STAT = 10;
export const AP_PER_LEVEL = 3;

/** What the server sends to the client. */
export interface StatusSnapshot {
	readonly level: number;
	readonly exp: number;
	readonly expMax: number;
	readonly job: string;
	readonly title: string;
	readonly hp: number;
	readonly hpMax: number;
	readonly mp: number;
	readonly mpMax: number;
	readonly fatigue: number;
	readonly base: StatBlock;
	readonly gear: GearBonus;
	readonly ap: number;
	/** Points spent since start (enables Reset all). */
	readonly allocated: number;
}

export interface SpendResult {
	readonly ok: boolean;
	readonly reason?: string;
	readonly snapshot: StatusSnapshot;
}

export interface ResetResult {
	readonly ok: boolean;
	readonly snapshot: StatusSnapshot;
}

export function statBlock(value: number): StatBlock {
	return { STR: value, VIT: value, AGI: value, INT: value, PER: value };
}

export function noGear(): GearBonus {
	return { ...statBlock(0), PDR: 0, MDR: 0 };
}

export function sumStats(b: StatBlock): number {
	let n = 0;
	for (const k of STATS) n += b[k];
	return n;
}

/** EXP needed for the next level: round(120 × l^1.4 / 10) × 10 (level 18 → 6,860). */
export function expMax(level: number): number {
	return math.round((120 * level ** 1.4) / 10) * 10;
}

export interface Derived {
	readonly maxHp: number;
	readonly maxMp: number;
	readonly attack: number;
	readonly defence: number;
	/** %, 1 decimal. */
	readonly crit: number;
	/** %, 1 decimal. */
	readonly attackSpeed: number;
	/** /s, 1 decimal. */
	readonly mpRegen: number;
	readonly pdr: number;
	readonly mdr: number;
}

const round1 = (n: number) => math.round(n * 10) / 10;

/** Derived values from t(s) = base + pending + gear. */
export function derive(level: number, base: StatBlock, gear: GearBonus, pending?: StatBlock): Derived {
	const t = (k: StatKey) => base[k] + (pending ? pending[k] : 0) + gear[k];
	return {
		maxHp: 100 + 20 * t("VIT") + 10 * level,
		maxMp: 50 + 10 * t("INT") + 5 * level,
		attack: 3 * t("STR"),
		defence: math.round(1.5 * t("VIT")),
		crit: round1(5 + 0.2 * t("PER")),
		attackSpeed: round1(0.4 * t("AGI")),
		mpRegen: round1(1 + 0.1 * t("INT")),
		pdr: gear.PDR,
		mdr: gear.MDR,
	};
}

/** 1320 → "1,320"; 7.2 → "7.2"; 8.0 → "8". Thousands separators from 1,000. */
export function formatNumber(n: number): string {
	const rounded = round1(n);
	const whole = math.floor(math.abs(rounded));
	const frac = math.abs(rounded) - whole;
	let digits = tostring(whole);
	if (whole >= 1000) {
		const parts: string[] = [];
		while (digits.size() > 3) {
			parts.unshift(digits.sub(-3));
			digits = digits.sub(1, -4);
		}
		parts.unshift(digits);
		digits = parts.join(",");
	}
	const sign = rounded < 0 ? "-" : "";
	return frac > 0.05 ? `${sign}${digits}.${math.round(frac * 10)}` : `${sign}${digits}`;
}

/**
 * Server check for a spend request: exactly the five stat keys, each an integer 0…ap,
 * sum ≥ 1 and ≤ ap. Returns the clean block or the reason it was rejected.
 */
export function validateSpend(raw: unknown, ap: number): { ok: true; spend: StatBlock } | { ok: false; reason: string } {
	if (!typeIs(raw, "table")) return { ok: false, reason: "not a table" };
	const out: Record<string, number> = {};
	let keys = 0;
	for (const [k, v] of pairs(raw as Record<string, unknown>)) {
		if (!typeIs(k, "string") || !STATS.includes(k as StatKey)) return { ok: false, reason: `unknown key ${tostring(k)}` };
		if (!typeIs(v, "number") || v !== v || v % 1 !== 0) return { ok: false, reason: `${k} is not an integer` };
		if (v < 0 || v > ap) return { ok: false, reason: `${k} = ${v} outside 0…${ap}` };
		out[k] = v;
		keys++;
	}
	if (keys !== STATS.size()) return { ok: false, reason: `expected ${STATS.size()} keys, got ${keys}` };
	const spend = out as StatBlock;
	const total = sumStats(spend);
	if (total < 1) return { ok: false, reason: "nothing to spend" };
	if (total > ap) return { ok: false, reason: `spends ${total} but only ${ap} SP` };
	return { ok: true, spend };
}
