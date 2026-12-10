// src/shared/UI/SystemWindow/index.ts
// Client API for System windows: notification queue, level-up merging, menu fold/restore.
// Spec: docs/ui/notification.md "Notification behaviour".
import { UserInputService } from "@rbxts/services";
import { playSound } from "../Sounds";
import { fill, Strings } from "../Strings";
import { Time } from "../Theme";
import { FilledContent, NotifyView } from "./NotifyView";
import { Screen } from "./Screen";
import { Typewriter } from "./Typewriter";
import type { MenuHost, NotificationState, NotifyChoice, NotifyOptions } from "./Types";
import { UILog } from "../Log";
import { WindowFrame } from "./WindowFrame";

export * from "./Types";
export { WindowFrame } from "./WindowFrame";
export { Ambient } from "./Ambient";

let view: NotifyView | undefined;
let nextId = 0;
/** The notification on screen (or about to be). Non-undefined = busy. */
let active: NotificationState | undefined;
let filled: FilledContent | undefined;
const queue: NotificationState[] = [];
const typewriter = new Typewriter();
let menuHost: MenuHost | undefined;
let menuFolded = false;
let clickConn: RBXScriptConnection | undefined;
let debugOn = false;
/** Fires when the last notification has closed and nothing is waiting. */
const idleEvent = new Instance("BindableEvent");

const fmt = (t: number) => string.format("%.2f", t);
const timerText = (seconds: number) => fill(Strings.Common.seconds, { s: fmt(seconds) });
const isLevelUp = (n: NotificationState) => n.data.kind === "levelup";
const hasActions = (n: NotificationState) => (n.data.actions ?? []).size() > 0;
const timeoutOf = (n: NotificationState) => n.data.timeout ?? 0;

function armAuto(n: NotificationState) {
	if (n.autoThread) task.cancel(n.autoThread);
	const delay = isLevelUp(n) ? Time.autoCloseLevelUp : Time.autoCloseInfo;
	n.autoThread = task.delay(delay, () => {
		n.autoThread = undefined;
		resolve(n, "auto");
	});
}

function tickTimer(n: NotificationState, now: number) {
	if (n.done || n.timerEnd === undefined) return;
	const left = math.max(0, n.timerEnd - now);
	const hot = left < 3;
	filled?.timer?.setTimer(timerText(left), hot && math.floor(now / 0.25) % 2 === 1);
	if (hot) {
		const second = math.ceil(left);
		if (second !== n.lastTickSecond) {
			n.lastTickSecond = second;
			playSound("countdownTick");
		}
	}
	if (left <= 0) resolve(n, "timeout");
}

function onClick(input: InputObject) {
	const n = active;
	if (!n || n.done || !view) return;
	const t = input.UserInputType;
	if (t !== Enum.UserInputType.MouseButton1 && t !== Enum.UserInputType.Touch) return;
	if (view.hit(new Vector2(input.Position.X, input.Position.Y)) !== "window") return;
	if (!typewriter.typed) typewriter.finish();
	if (!hasActions(n)) resolve(n, "dismiss");
}

function show(n: NotificationState) {
	active = n;
	n.shownAt = os.clock();
	const firstBuild = view === undefined;
	const v = view ?? new NotifyView();
	view = v;
	UILog.debug(firstBuild ? "build notification window" : "reuse notification window");

	Screen.setDim(true);
	v.frame.prepare();
	const content = v.fill(n, (id) => resolve(n, id));
	filled = content;
	typewriter.prepare(content.lines);
	content.timer?.setTimer(timerText(timeoutOf(n)), false);

	// Let the layout settle once, then size the panel to the content.
	v.waitForLayout();
	if (n.done) return;
	v.fit();
	v.frame.glitch.syncContent();

	playSound(isLevelUp(n) ? "levelUp" : "open");
	UILog.info(`shown #${n.id} ${n.data.kind}`);
	clickConn?.Disconnect();
	clickConn = UserInputService.InputBegan.Connect(onClick);
	v.frame.ambient.onFrame = (now) => tickTimer(n, now);

	v.frame.open(() => {
		if (n.done) return;
		// Mouse-first: no button starts selected. Box at rest, BoxHover only under the cursor.
		for (const [action, btn] of content.buttons) {
			if (btn.syncHover()) UILog.debug(`button ${action.id}: opened under cursor, hover on`);
		}
		typewriter.start();
		if (timeoutOf(n) > 0) n.timerEnd = os.clock() + timeoutOf(n);
		if (isLevelUp(n) || (!hasActions(n) && timeoutOf(n) <= 0)) armAuto(n);
	});
}

function resolve(n: NotificationState, choice: NotifyChoice) {
	if (n.done) return;
	n.done = true;
	if (n.autoThread) task.cancel(n.autoThread);
	n.autoThread = undefined;
	typewriter.cancel();
	clickConn?.Disconnect();
	clickConn = undefined;
	UILog.info(`resolved #${n.id} ${choice} t=${fmt(os.clock() - n.shownAt)}s`);

	const action = (n.data.actions ?? []).find((a) => a.id === choice);
	if (choice === "timeout") playSound("penaltyAlarm");
	else if (action?.cancel && !action.primary) playSound("decline");
	else playSound("confirm");
	if (choice === "timeout" && hasActions(n)) Screen.penaltyFlash();

	const callback = n.data.onResolved;
	if (callback) task.spawn(callback, choice);

	const v = view;
	if (!v) return;
	v.frame.ambient.onFrame = undefined;
	task.delay(0.07, () => playSound("close"));
	v.frame.close(() => {
		filled = undefined;
		const upNext = queue.shift();
		if (upNext) {
			Screen.setBadge(queue.size());
			active = upNext;
			task.delay(Time.nextInQueue, () => show(upNext));
			return;
		}
		active = undefined;
		Screen.setDim(false);
		idleEvent.Fire();
		if (menuFolded) {
			menuFolded = false;
			menuHost?.restore();
			UILog.debug("menu restored");
		}
	});
}

/** Show a System notification (queued if one is already open). Returns its id. */
function notify(opts: NotifyOptions): number {
	const n: NotificationState = {
		id: ++nextId,
		data: opts,
		count: opts.kind === "levelup" ? (opts.count ?? 1) : 0,
		shownAt: 0,
		done: false,
	};
	if (active) {
		queue.push(n);
		UILog.debug(`queued #${n.id} ${opts.kind}`);
		Screen.setBadge(queue.size());
	} else if (menuHost && menuHost.isOpen() && !menuFolded) {
		active = n;
		menuFolded = true;
		menuHost.fold();
		UILog.debug("menu folded");
		task.delay(Time.menuFold, () => show(n));
	} else {
		active = n;
		task.spawn(show, n);
	}
	return n.id;
}

/** One level gained: merges into an open (or queued) level-up window. */
function levelUp(): void {
	const a = active;
	if (a && !a.done && isLevelUp(a)) {
		a.count++;
		UILog.debug(`merged #${a.id} now ${a.count} levels`);
		if (view && filled) {
			view.setLevelUps(a.count);
			view.frame.glitch.syncContent();
			view.frame.glitch.trigger(false, Time.mergeGlitch);
			playSound("levelUp");
			if (a.autoThread) armAuto(a);
		}
		return;
	}
	const queued = queue.find(isLevelUp);
	if (queued) {
		queued.count++;
		UILog.debug(`merged #${queued.id} (queued) now ${queued.count} levels`);
		return;
	}
	notify({ kind: "levelup", title: Strings.Common.notificationTitle, icon: true, count: 1 });
}

/**
 * A menu is opening. If a notification is on screen (or queued), the menu must open folded:
 * this marks it folded so it is restored when the queue empties. Returns true when it must wait.
 */
function deferMenu(): boolean {
	if (!active) return false;
	menuFolded = true;
	UILog.debug("menu opens folded (notification on screen)");
	return true;
}

/** Register the character menu so it folds under notifications and comes back after them. */
function setMenuHost(host: MenuHost | undefined): void {
	menuHost = host;
}

/** Layout debug overlay (target bar lines, layer and text outlines) + layout logs on every System window. Off by default. */
function setDebug(on: boolean): void {
	debugOn = on;
	UILog.setDebug(on);
	// Every System window (notification, Status, later menus), including ones built after this.
	WindowFrame.setDebugAll(on);
}

export const SystemWindow = {
	notify,
	levelUp,
	setMenuHost,
	deferMenu,
	setDebug,
	isDebug: () => debugOn,
	/** Open notification + waiting ones. */
	pending: () => queue.size() + (active ? 1 : 0),
	/** Fires once the screen is clear: last window closed, queue empty. */
	idle: idleEvent.Event as RBXScriptSignal<() => void>,
};
