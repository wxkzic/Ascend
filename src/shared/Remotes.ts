// src/shared/Remotes.ts
// Remote names for the System UI. The server creates them; the client waits for them.
import { ReplicatedStorage, RunService } from "@rbxts/services";
import { SHOWCASE_ENABLED } from "./Config";

export const RemoteNames = {
	Folder: "SystemRemotes",
	/** server → client: (serverId: number, data: NotifyData). serverId 0 = level-up, no reply. */
	Notify: "SystemNotify",
	/** client → server: (serverId: number, choice: string) */
	Choice: "SystemChoice",
	/** server → client, Studio only: (command: string, arg: string) */
	Debug: "SystemDebug",
	/** client → server, only while SHOWCASE_ENABLED: (command: ShowcaseCommand) */
	Showcase: "SystemShowcase",
	/** RemoteFunction, client → server: () → StatusSnapshot. Called once when the client starts. */
	StatusGet: "StatusGet",
	/** server → client: (snapshot: StatusSnapshot) whenever anything changes. */
	StatusChanged: "StatusChanged",
	/** RemoteFunction, client → server: ({ STR, VIT, AGI, INT, PER }) → SpendResult. */
	StatusSpend: "StatusSpend",
	/** RemoteFunction, client → server: () → ResetResult. */
	StatusReset: "StatusReset",
} as const;

export interface SystemRemotes {
	readonly notify: RemoteEvent;
	readonly choice: RemoteEvent;
	readonly debug?: RemoteEvent;
	readonly showcase?: RemoteEvent;
	readonly statusGet: RemoteFunction;
	readonly statusChanged: RemoteEvent;
	readonly statusSpend: RemoteFunction;
	readonly statusReset: RemoteFunction;
}

type RemoteClass = "RemoteEvent" | "RemoteFunction";

/** Server: find or create a remote of the given class in the folder. */
function ensure<C extends RemoteClass>(folder: Folder, className: C, name: string): CreatableInstances[C] {
	const existing = folder.FindFirstChild(name);
	if (existing?.IsA(className)) return existing as CreatableInstances[C];
	const r = new Instance(className);
	r.Name = name;
	r.Parent = folder;
	return r;
}

let cached: SystemRemotes | undefined;

/** Server: create the remotes. Client: wait for them. Built once, then cached. */
export function getSystemRemotes(): SystemRemotes {
	if (!cached) cached = build();
	return cached;
}

function build(): SystemRemotes {
	if (RunService.IsServer()) {
		let folder = ReplicatedStorage.FindFirstChild(RemoteNames.Folder) as Folder | undefined;
		if (!folder) {
			folder = new Instance("Folder");
			folder.Name = RemoteNames.Folder;
			folder.Parent = ReplicatedStorage;
		}
		const event = (name: string) => ensure(folder!, "RemoteEvent", name);
		const fn = (name: string) => ensure(folder!, "RemoteFunction", name);
		return {
			notify: event(RemoteNames.Notify),
			choice: event(RemoteNames.Choice),
			debug: RunService.IsStudio() ? event(RemoteNames.Debug) : undefined,
			showcase: SHOWCASE_ENABLED ? event(RemoteNames.Showcase) : undefined,
			statusGet: fn(RemoteNames.StatusGet),
			statusChanged: event(RemoteNames.StatusChanged),
			statusSpend: fn(RemoteNames.StatusSpend),
			statusReset: fn(RemoteNames.StatusReset),
		};
	}
	const folder = ReplicatedStorage.WaitForChild(RemoteNames.Folder);
	const wait = <T extends Instance>(name: string) => folder.WaitForChild(name) as T;
	return {
		notify: wait<RemoteEvent>(RemoteNames.Notify),
		choice: wait<RemoteEvent>(RemoteNames.Choice),
		debug: RunService.IsStudio()
			? (folder.WaitForChild(RemoteNames.Debug, 5) as RemoteEvent | undefined)
			: undefined,
		showcase: SHOWCASE_ENABLED
			? (folder.WaitForChild(RemoteNames.Showcase, 5) as RemoteEvent | undefined)
			: undefined,
		statusGet: wait<RemoteFunction>(RemoteNames.StatusGet),
		statusChanged: wait<RemoteEvent>(RemoteNames.StatusChanged),
		statusSpend: wait<RemoteFunction>(RemoteNames.StatusSpend),
		statusReset: wait<RemoteFunction>(RemoteNames.StatusReset),
	};
}
