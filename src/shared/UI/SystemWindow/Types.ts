// src/shared/UI/SystemWindow/Types.ts
// Typed data for System notifications. Shared by client (window) and server (remotes).

export interface NotifyAction {
	readonly id: string;
	readonly label?: string;
	/** Square confirm button with the check icon. */
	readonly check?: boolean;
	readonly primary?: boolean;
	readonly cancel?: boolean;
}

export interface QuestGoal {
	readonly name: string;
	readonly have: number;
	readonly need: number;
}

interface NotifyBase {
	readonly title?: string;
	readonly icon?: boolean;
	readonly actions?: readonly NotifyAction[];
	/** Seconds on screen. "[timer]" in a line becomes the countdown. */
	readonly timeout?: number;
}

export interface LinesNotify extends NotifyBase {
	readonly kind: "prompt" | "info";
	/** RichText. */
	readonly lines: readonly string[];
}

export interface ClassNotify extends NotifyBase {
	readonly kind: "class";
	readonly lines: readonly string[];
	readonly from: string;
	readonly to: string;
}

export interface QuestNotify extends NotifyBase {
	readonly kind: "quest";
	/** RichText sub line, e.g. "[Daily Quest: <b><i>Gate Patrol</i></b> has arrived.]" */
	readonly sub: string;
	readonly goals: readonly QuestGoal[];
	readonly warn?: string;
}

export interface RewardsNotify extends NotifyBase {
	readonly kind: "rewards";
	readonly lines: readonly string[];
	/** RichText, numbered automatically. */
	readonly items: readonly string[];
	readonly ask: string;
}

export interface LevelUpNotify extends NotifyBase {
	readonly kind: "levelup";
	readonly count?: number;
}

/** What the server sends. */
export type NotifyData = LinesNotify | ClassNotify | QuestNotify | RewardsNotify | LevelUpNotify;
export type NotifyKind = NotifyData["kind"];

/** action id | "timeout" | "auto" | "dismiss" */
export type NotifyChoice = string;

/** Client API input. */
export type NotifyOptions = NotifyData & { readonly onResolved?: (choice: NotifyChoice) => void };

/** Runtime state of one notification (queued or on screen). */
export interface NotificationState {
	readonly id: number;
	readonly data: NotifyOptions;
	/** Level-ups merged into this window. */
	count: number;
	shownAt: number;
	done: boolean;
	timerEnd?: number;
	lastTickSecond?: number;
	autoThread?: thread;
}

/** The character menu (built later) folds under notifications and comes back after them. */
export interface MenuHost {
	isOpen(): boolean;
	fold(): void;
	restore(): void;
}

/** Choices the server accepts for a notification. */
export function allowedChoices(data: NotifyData): Set<string> {
	const allowed = new Set<string>();
	for (const a of data.actions ?? []) allowed.add(a.id);
	if (data.timeout !== undefined && data.timeout > 0) allowed.add("timeout");
	const actions = data.actions ?? [];
	// No actions: a click anywhere dismisses it; with no timer either, it also auto-closes.
	if (actions.size() === 0) allowed.add("dismiss");
	if (actions.size() === 0 && (data.timeout === undefined || data.timeout <= 0)) allowed.add("auto");
	return allowed;
}
