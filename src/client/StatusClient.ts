// src/client/StatusClient.ts
// Wires the Status window to the server: initial snapshot, live pushes, Confirm and Reset all.
import { getSystemRemotes } from "shared/Remotes";
import { ResetResult, SpendResult, StatusSnapshot } from "shared/StatFormulas";
import { StatusWindow } from "shared/UI/Status/StatusWindow";

const remotes = getSystemRemotes();

/** Call a RemoteFunction; a failed call (server error) returns undefined. */
function invoke<T>(fn: RemoteFunction, ...args: unknown[]): T | undefined {
	const [ok, result] = pcall(() => fn.InvokeServer(...args));
	if (!ok) {
		warn(`[Status] ${fn.Name} failed: ${tostring(result)}`);
		return undefined;
	}
	return result as T;
}

export const Status = new StatusWindow({
	spend: (points) => invoke<SpendResult>(remotes.statusSpend, points),
	resetAll: () => invoke<ResetResult>(remotes.statusReset),
});

remotes.statusChanged.OnClientEvent.Connect((snap: unknown) => {
	if (typeIs(snap, "table")) Status.applySnapshot(snap as StatusSnapshot);
});

task.spawn(() => {
	const snap = invoke<StatusSnapshot>(remotes.statusGet);
	if (snap) Status.applySnapshot(snap);
});
