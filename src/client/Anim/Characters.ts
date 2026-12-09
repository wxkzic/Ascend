// Finds every rig to animate (all player characters, plus models tagged
// "AscendAnimated" for NPCs), keeps one CharacterAnimator per rig and steps
// them all from a single PreSimulation connection.

import { CollectionService, Players, RunService, Workspace } from "@rbxts/services";
import { CharacterAnimator } from "./CharacterAnimator";
import { resolveRig } from "./Rig";

export const NPC_TAG = "AscendAnimated";
/** Rigs farther than this from the camera update at a reduced rate. */
const FAR_DISTANCE = 220;
const FAR_INTERVAL = 1 / 20;
/** How long to wait for a rig's joints to stream in before giving up. */
const RESOLVE_TIMEOUT = 10;

interface Entry {
	animator?: CharacterAnimator;
	accumulated: number;
	connections: RBXScriptConnection[];
}

const entries = new Map<Model, Entry>();
const readyCallbacks = new Map<Model, ((a: CharacterAnimator) => void)[]>();

function drop(model: Model) {
	const entry = entries.get(model);
	if (!entry) return;
	entries.delete(model);
	readyCallbacks.delete(model);
	entry.connections.forEach((c) => c.Disconnect());
	entry.animator?.destroy();
}

function track(model: Model) {
	if (entries.has(model)) return;
	const entry: Entry = { accumulated: 0, connections: [] };
	entries.set(model, entry);
	entry.connections.push(
		model.AncestryChanged.Connect(() => {
			if (!model.IsDescendantOf(Workspace)) drop(model);
		}),
	);

	task.spawn(() => {
		const started = os.clock();
		let rig = resolveRig(model);
		while (typeIs(rig, "number") && os.clock() - started < RESOLVE_TIMEOUT && entries.get(model) === entry) {
			task.wait(0.1);
			rig = resolveRig(model);
		}
		if (entries.get(model) !== entry) return;
		if (typeIs(rig, "number")) {
			// Leave Roblox's default animations running on rigs we can't drive.
			warn(`[Anim] ${model.Name}: only ${rig}/15 R15 joints found; keeping default animations`);
			return;
		}
		const animator = new CharacterAnimator(rig);
		entry.animator = animator;
		entry.connections.push(rig.humanoid.Died.Connect(() => drop(model)));
		readyCallbacks.get(model)?.forEach((cb) => cb(animator));
		readyCallbacks.delete(model);
	});
}

/** Calls back once the rig's animator exists (immediately if it already does). */
export function onAnimatorReady(model: Model, callback: (animator: CharacterAnimator) => void) {
	const existing = entries.get(model)?.animator;
	if (existing) return callback(existing);
	const list = readyCallbacks.get(model) ?? [];
	list.push(callback);
	readyCallbacks.set(model, list);
}

export function getAnimator(model: Model): CharacterAnimator | undefined {
	return entries.get(model)?.animator;
}

function watchPlayer(player: Player) {
	if (player.Character) track(player.Character);
	player.CharacterAdded.Connect(track);
	player.CharacterRemoving.Connect(drop);
}

export function startCharacters() {
	Players.GetPlayers().forEach(watchPlayer);
	Players.PlayerAdded.Connect(watchPlayer);
	const trackTagged = (inst: Instance) => {
		if (inst.IsA("Model")) track(inst);
	};
	CollectionService.GetTagged(NPC_TAG).forEach(trackTagged);
	CollectionService.GetInstanceAddedSignal(NPC_TAG).Connect(trackTagged);
	CollectionService.GetInstanceRemovedSignal(NPC_TAG).Connect((inst) => {
		if (inst.IsA("Model")) drop(inst);
	});

	RunService.PreSimulation.Connect((dt) => {
		const cameraPos = Workspace.CurrentCamera?.CFrame.Position ?? Vector3.zero;
		for (const [, entry] of entries) {
			const animator = entry.animator;
			if (!animator) continue;
			entry.accumulated += dt;
			const far = animator.rig.root.Position.sub(cameraPos).Magnitude > FAR_DISTANCE;
			if (far && entry.accumulated < FAR_INTERVAL) continue;
			const step = math.min(entry.accumulated, 0.1);
			entry.accumulated = 0;
			const [ok, err] = pcall(() => animator.step(step));
			if (!ok) warn(`[Anim] step failed on ${animator.rig.model.Name}: ${err}`);
		}
	});
}
