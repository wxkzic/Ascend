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
} as const;

export interface SystemRemotes {
	readonly notify: RemoteEvent;
	readonly choice: RemoteEvent;
	readonly debug?: RemoteEvent;
	readonly showcase?: RemoteEvent;
}

/** Server: create the remotes. Client: wait for them. */
export function getSystemRemotes(): SystemRemotes {
	if (RunService.IsServer()) {
		let folder = ReplicatedStorage.FindFirstChild(RemoteNames.Folder) as Folder | undefined;
		if (!folder) {
			folder = new Instance("Folder");
			folder.Name = RemoteNames.Folder;
			folder.Parent = ReplicatedStorage;
		}
		const remote = (name: string) => {
			const existing = folder!.FindFirstChild(name);
			if (existing?.IsA("RemoteEvent")) return existing;
			const r = new Instance("RemoteEvent");
			r.Name = name;
			r.Parent = folder;
			return r;
		};
		return {
			notify: remote(RemoteNames.Notify),
			choice: remote(RemoteNames.Choice),
			debug: RunService.IsStudio() ? remote(RemoteNames.Debug) : undefined,
			showcase: SHOWCASE_ENABLED ? remote(RemoteNames.Showcase) : undefined,
		};
	}
	const folder = ReplicatedStorage.WaitForChild(RemoteNames.Folder);
	return {
		notify: folder.WaitForChild(RemoteNames.Notify) as RemoteEvent,
		choice: folder.WaitForChild(RemoteNames.Choice) as RemoteEvent,
		debug: RunService.IsStudio()
			? (folder.WaitForChild(RemoteNames.Debug, 5) as RemoteEvent | undefined)
			: undefined,
		showcase: SHOWCASE_ENABLED
			? (folder.WaitForChild(RemoteNames.Showcase, 5) as RemoteEvent | undefined)
			: undefined,
	};
}
