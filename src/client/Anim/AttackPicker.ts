// Decides which move an attack press becomes. Order: air (Air Slam), then M2
// combo branches (Flurry after light hit 1/2 or Rush, Cross Cut after hit 3),
// then the plain heavy; for M1, Rush while sprinting, else the next combo step.

import { Combo } from "shared/Anim/Config";
import { ActionId } from "shared/Anim/Net";
import { COMBO } from "./Clips";

export interface PickContext {
	/** The last action's cancel point was within Combo.ResetAfter. */
	inCombo: boolean;
	grounded: boolean;
	/** Sprinting fast enough for Rush. */
	rushReady: boolean;
}

export class AttackPicker {
	private comboIndex = 0;
	private heavyReadyAt = 0;
	private branchReadyAt = 0;
	private lastAttack?: ActionId;
	private airSlamUsed = false;

	reset() {
		this.comboIndex = 0;
		this.lastAttack = undefined;
	}

	/** Call while grounded (and not mid-slam): the air slam is available again. */
	landed() {
		this.airSlamUsed = false;
	}

	pick(kind: "light" | "heavy", now: number, ctx: PickContext): ActionId | undefined {
		const id = this.choose(kind, now, ctx);
		if (id) this.lastAttack = id;
		return id;
	}

	private branch(now: number): boolean {
		if (now < this.branchReadyAt) return false;
		this.branchReadyAt = now + Combo.BranchCooldown;
		return true;
	}

	private choose(kind: "light" | "heavy", now: number, ctx: PickContext): ActionId | undefined {
		if (!ctx.inCombo) this.comboIndex = 0;
		if (!ctx.grounded) {
			if (this.airSlamUsed) return undefined;
			this.airSlamUsed = true;
			this.comboIndex = 0;
			return "AirSlam";
		}
		if (kind === "heavy") {
			const last = ctx.inCombo ? this.lastAttack : undefined;
			const flurry = last === "Slash1" || last === "Slash2" || last === "Rush";
			if ((flurry || last === "Slash3") && this.branch(now)) {
				this.comboIndex = 0;
				return flurry ? "Flurry" : "CrossCut";
			}
			if (now < this.heavyReadyAt) return undefined;
			this.heavyReadyAt = now + Combo.HeavyCooldown;
			this.comboIndex = 0;
			return "Heavy";
		}
		if (this.comboIndex === 0 && ctx.rushReady && this.branch(now)) {
			// Rush opens the combo: the next M1 is the second slash.
			this.comboIndex = 1;
			return "Rush";
		}
		const id = COMBO[this.comboIndex];
		this.comboIndex = (this.comboIndex + 1) % COMBO.size();
		return id;
	}
}
