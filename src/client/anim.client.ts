// Entry point for character animation: animates every rig on this client,
// runs the local player's controls, and replays other players' actions.

import { getAnimRemotes, isActionId } from "shared/Anim/Net";
import { getAnimator, startCharacters } from "./Anim/Characters";
import { startController } from "./Anim/Controller";
import { Dash } from "shared/Anim/Config";
import * as Fx from "./Anim/Fx";
import { startMobFx } from "./Combat/MobFx";

startCharacters();
startController();
startMobFx();

const remotes = getAnimRemotes();
remotes.Action.OnClientEvent.Connect((who: unknown, action: unknown, _dir: unknown, target: unknown) => {
	if (!typeIs(who, "Instance") || !who.IsA("Player") || !isActionId(action)) return;
	const character = who.Character;
	const animator = character && getAnimator(character);
	if (!animator) return;
	animator.play(action, typeIs(target, "Instance") && target.IsA("Model") ? target : undefined);
	if (action === "Dash" || action === "Backstep") {
		// Their movement replicates by physics; the afterimages are drawn here.
		task.spawn(() => {
			for (let t = 0; t < Dash.Duration; t += Dash.AfterimageInterval) {
				if (!character.Parent) break;
				Fx.afterimage(character);
				task.wait(Dash.AfterimageInterval);
			}
		});
	}
});
