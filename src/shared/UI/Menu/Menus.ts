// src/shared/UI/Menu/Menus.ts
// One menu window at a time. Opening a menu from another group closes the open one first; opening
// the open one does nothing. Registered as the SystemWindow menu host, so menus fold under System
// notifications and come back after them (or open folded if a notification is already up).
import { SystemWindow } from "../SystemWindow";
import { UILog } from "../Log";

/** A menu window the manager can drive (Status now; Equipment / Inventory and Skill Tree later). */
export interface MenuWindow {
	readonly name: string;
	/** Menu group (status / gear / tree). One window per group; its tabs switch in place inside it. */
	readonly group: string;
	/** Open motion. `restore` = back after a notification, state unchanged. */
	show(restore: boolean): void;
	fold(): void;
	/** Close motion; discard transient state (pending points). */
	hide(onDone: () => void): void;
}

type State = "closed" | "open" | "folded" | "closing";

let current: MenuWindow | undefined;
let state: State = "closed";
/** The current window was opened folded and has never been shown. */
let neverShown = false;
let afterClose: (() => void) | undefined;
const closedEvent = new Instance("BindableEvent");

function close(onDone?: () => void): void {
	const w = current;
	if (!w) {
		onDone?.();
		return;
	}
	if (state === "closing") {
		// Already closing: run this once it is closed.
		const prev = afterClose;
		afterClose = () => {
			prev?.();
			onDone?.();
		};
		return;
	}
	if (state === "folded") {
		// Can't happen from the UI (the menu is hidden while folded); keep the state consistent anyway.
		UILog.debug(`[${w.name}] close while folded`);
	}
	state = "closing";
	afterClose = onDone;
	w.hide(() => {
		current = undefined;
		state = "closed";
		const queued = afterClose;
		afterClose = undefined;
		closedEvent.Fire(w.name);
		queued?.();
	});
}

function open(w: MenuWindow): void {
	if (current === w && (state === "open" || state === "folded")) return;
	// A different window is a different group (a group's tabs live inside one window): close it first.
	if (current && current !== w) {
		close(() => open(w));
		return;
	}
	if (state === "closing") {
		close(() => open(w));
		return;
	}
	current = w;
	if (SystemWindow.deferMenu()) {
		state = "folded";
		neverShown = true;
		print(`[${w.name}] open deferred: a notification is on screen`);
		return;
	}
	state = "open";
	neverShown = false;
	w.show(false);
}

SystemWindow.setMenuHost({
	isOpen() {
		return current !== undefined && state === "open";
	},
	fold() {
		if (!current || state !== "open") return;
		state = "folded";
		current.fold();
	},
	restore() {
		if (!current || state !== "folded") return;
		state = "open";
		const first = neverShown;
		neverShown = false;
		current.show(!first);
	},
});

export const Menus = {
	open,
	close: (onDone?: () => void) => close(onDone),
	/** The open (or folded) menu window, if any. */
	current: () => current,
	isOpen: (w: MenuWindow) => current === w && state !== "closing",
	/** Fires with the window name after a menu has fully closed. */
	closed: closedEvent.Event as RBXScriptSignal<(name: string) => void>,
};
