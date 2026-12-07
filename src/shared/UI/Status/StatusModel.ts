// src/shared/UI/Status/StatusModel.ts
// Client-side Status state: the last server snapshot, pending points and the selected stat.
// The window reads it; nothing here touches instances. Spec: docs/ui/status.md section 4.
import {
	derive,
	Derived,
	noGear,
	START_STAT,
	STATS,
	StatBlock,
	StatKey,
	statBlock,
	StatusSnapshot,
	sumStats,
} from "shared/StatFormulas";

/** Before the first snapshot arrives: a fresh level 1 player. */
function emptySnapshot(): StatusSnapshot {
	const gear = noGear();
	const d = derive(1, statBlock(START_STAT), gear);
	return {
		level: 1,
		exp: 0,
		expMax: 120,
		job: "None",
		title: "None",
		hp: d.maxHp,
		hpMax: d.maxHp,
		mp: d.maxMp,
		mpMax: d.maxMp,
		fatigue: 0,
		base: statBlock(START_STAT),
		gear,
		ap: 0,
		allocated: 0,
	};
}

export class StatusModel {
	snap: StatusSnapshot = emptySnapshot();
	readonly pending: Record<StatKey, number> = { STR: 0, VIT: 0, AGI: 0, INT: 0, PER: 0 };
	selected: StatKey = "STR";
	/** A Confirm or Reset-all call is waiting for the server. */
	waiting = false;

	pendingSum(): number {
		return sumStats(this.pending);
	}

	/** AP not yet assigned to a pending point. */
	left(): number {
		return this.snap.ap - this.pendingSum();
	}

	total(k: StatKey): number {
		return this.snap.base[k] + this.pending[k] + this.snap.gear[k];
	}

	canAdd(): boolean {
		return !this.waiting && this.left() > 0;
	}

	canRemove(k: StatKey): boolean {
		return !this.waiting && this.pending[k] > 0;
	}

	hasPending(): boolean {
		return this.pendingSum() > 0;
	}

	add(k: StatKey): boolean {
		this.selected = k;
		if (!this.canAdd()) return false;
		this.pending[k]++;
		return true;
	}

	remove(k: StatKey): boolean {
		this.selected = k;
		if (!this.canRemove(k)) return false;
		this.pending[k]--;
		return true;
	}

	clearPending(): void {
		for (const k of STATS) this.pending[k] = 0;
	}

	pendingBlock(): StatBlock {
		return { ...this.pending };
	}

	/** Derived values now (false) or with pending points applied (true). */
	derived(withPending: boolean): Derived {
		const s = this.snap;
		return derive(s.level, s.base, s.gear, withPending ? this.pending : undefined);
	}

	/** New snapshot from the server. Pending points are kept, clamped so their sum never exceeds AP. */
	apply(snap: StatusSnapshot): void {
		this.snap = snap;
		let over = this.pendingSum() - snap.ap;
		for (let i = STATS.size() - 1; i >= 0 && over > 0; i--) {
			const k = STATS[i];
			const take = math.min(this.pending[k], over);
			this.pending[k] -= take;
			over -= take;
		}
	}
}
