// src/shared/UI/Status/StatusWindow.ts
// The Status menu window: built once on first open, then every change only sets Text / Size.
// Talks to the server through a StatusBackend (wired in src/client/StatusClient.ts).
// Spec: docs/ui/status.md sections 3–4.
import { ResetResult, SpendResult, StatBlock, StatKey, StatusSnapshot } from "shared/StatFormulas";
import { playSound } from "../Sounds";
import { fill, Strings } from "../Strings";
import { SystemWindow } from "../SystemWindow";
import { MenuView } from "../Menu/MenuView";
import { Menus, MenuWindow } from "../Menu/Menus";
import { StatusModel } from "./StatusModel";
import { StatusSide } from "./StatusSide";
import { StatusStats, StatsActions } from "./StatusStats";
import { StatusTop } from "./StatusTop";

/** Server calls. Both yield; the window calls them from a spawned thread. */
export interface StatusBackend {
	readonly spend: (points: StatBlock) => SpendResult | undefined;
	readonly resetAll: () => ResetResult | undefined;
}

interface Built {
	readonly view: MenuView;
	readonly top: StatusTop;
	readonly stats: StatusStats;
	readonly side: StatusSide;
}

export class StatusWindow implements MenuWindow {
	readonly name = "Status";
	readonly group = "status";
	readonly model = new StatusModel();
	private built?: Built;

	constructor(private readonly backend: StatusBackend) {}

	/** Open (or do nothing if already open). */
	open(): void {
		Menus.open(this);
	}

	close(): void {
		if (Menus.isOpen(this)) Menus.close();
	}

	/** New snapshot from the server (live push or a call's reply). */
	applySnapshot(snap: StatusSnapshot): void {
		this.model.apply(snap);
		this.refresh(false);
	}

	// ===== MenuWindow =====

	show(restore: boolean): void {
		const b = this.build();
		if (!restore) this.refresh(true);
		b.view.open(restore);
	}

	fold(): void {
		this.built?.view.fold();
	}

	hide(onDone: () => void): void {
		// Closing discards pending points (spec §4 "Close").
		this.model.clearPending();
		this.model.selected = "STR";
		const b = this.built;
		if (!b) return onDone();
		b.view.close(() => {
			this.refresh(true);
			onDone();
		});
	}

	// ===== internals =====

	private build(): Built {
		if (this.built) return this.built;
		const view = new MenuView({ name: this.name, title: Strings.Status.title, mainWidth: 672 });
		view.onCloseClicked = () => this.close();
		const act: StatsActions = {
			select: (k) => this.select(k),
			add: (k) => this.change(k, 1),
			remove: (k) => this.change(k, -1),
			reset: () => this.reset(),
			confirm: () => this.confirm(),
			resetAll: () => this.resetAll(),
		};
		const top = new StatusTop(view.main);
		const stats = new StatusStats(view.main, act);
		const side = new StatusSide(view.side);
		this.built = { view, top, stats, side };
		return this.built;
	}

	/** Push the model into the labels. `instant`: bars jump instead of tweening (open / reset). */
	private refresh(instant: boolean): void {
		const b = this.built;
		if (!b) return;
		b.top.update(this.model, instant);
		b.stats.update(this.model);
		b.side.update(this.model);
	}

	private select(k: StatKey) {
		if (this.model.selected === k) return;
		this.model.selected = k;
		playSound("hover");
		this.refresh(false);
	}

	private change(k: StatKey, delta: 1 | -1) {
		const ok = delta > 0 ? this.model.add(k) : this.model.remove(k);
		if (ok) playSound("tick");
		this.refresh(false);
	}

	private reset() {
		if (!this.model.hasPending() || this.model.waiting) return;
		this.model.clearPending();
		playSound("decline");
		this.refresh(false);
	}

	private confirm() {
		const m = this.model;
		if (!m.hasPending() || m.waiting) return;
		const points = m.pendingBlock();
		const apBefore = m.snap.ap;
		m.waiting = true;
		this.refresh(false);
		task.spawn(() => {
			const r = this.backend.spend(points);
			m.waiting = false;
			if (r?.ok) {
				playSound("confirm");
				print(`[Status] confirm → ok · AP ${apBefore} → ${r.snapshot.ap}`);
			} else {
				playSound("decline");
				warn(`[Status] confirm → rejected: ${r?.reason ?? "no reply"}`);
			}
			m.clearPending();
			if (r) m.apply(r.snapshot);
			this.refresh(false);
		});
	}

	private resetAll() {
		const m = this.model;
		const n = m.snap.allocated;
		if (n <= 0 || m.waiting) return;
		const P = Strings.Status.resetPrompt;
		SystemWindow.notify({
			kind: "prompt",
			title: Strings.Common.notificationTitle,
			icon: true,
			lines: P.lines.map((l) => fill(l, { n })),
			actions: [
				{ id: "reset", label: P.reset, primary: true },
				{ id: "cancel", label: P.cancel, cancel: true },
			],
			onResolved: (choice) => {
				if (choice !== "reset") return;
				m.waiting = true;
				this.refresh(false);
				const r = this.backend.resetAll();
				m.waiting = false;
				print(`[Status] reset all → ${r?.ok ? "ok" : "rejected"} · AP ${r?.snapshot.ap ?? "?"}`);
				if (r?.ok) m.clearPending();
				if (r) m.apply(r.snapshot);
				this.refresh(false);
			},
		});
	}
}
