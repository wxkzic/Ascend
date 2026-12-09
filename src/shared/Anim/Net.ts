import { ReplicatedStorage, RunService } from "@rbxts/services";

/** Every action a client may ask others to play. The server rejects anything else. */
export const ACTION_IDS = [
	"Slash1",
	"Slash2",
	"Slash3",
	"Slash4",
	"Heavy",
	"Flurry",
	"CrossCut",
	"Rush",
	"AirSlam",
	"ShadowStep",
	"Hurt",
	"Dash",
	"Backstep",
] as const;
export type ActionId = (typeof ACTION_IDS)[number];

export function isActionId(value: unknown): value is ActionId {
	return typeIs(value, "string") && (ACTION_IDS as readonly string[]).includes(value);
}

const FOLDER_NAME = "AnimRemotes";

export interface AnimRemotes {
	/** Client -> server: "I started this action". Server -> other clients: (player, action). */
	Action: RemoteEvent;
}

function getOrCreate(parent: Instance, name: string): RemoteEvent {
	let remote = parent.FindFirstChild(name);
	if (!remote) {
		remote = new Instance("RemoteEvent");
		remote.Name = name;
		remote.Parent = parent;
	}
	return remote as RemoteEvent;
}

/** Server creates the remotes; clients wait for them. */
export function getAnimRemotes(): AnimRemotes {
	if (RunService.IsServer()) {
		let folder = ReplicatedStorage.FindFirstChild(FOLDER_NAME);
		if (!folder) {
			folder = new Instance("Folder");
			folder.Name = FOLDER_NAME;
			folder.Parent = ReplicatedStorage;
		}
		return { Action: getOrCreate(folder, "Action") };
	}
	const folder = ReplicatedStorage.WaitForChild(FOLDER_NAME);
	return { Action: folder.WaitForChild("Action") as RemoteEvent };
}
