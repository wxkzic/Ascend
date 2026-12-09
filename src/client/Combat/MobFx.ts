// Client reactions to server-confirmed damage on mobs: flinch animation, white
// hit flash, damage number; on death, a shadow burst and the body fading out.

import { CollectionService, TweenService } from "@rbxts/services";
import { MOB_TAG } from "shared/Combat/Mobs";
import { getAnimator } from "../Anim/Characters";
import { targetRoot } from "../Anim/Targeting";
import { popDamage } from "../UI/DamageNumbers";
import { hitFlash, vanishBurst } from "../Vfx/SkillFx";

/** A hit this big or bigger shows a heavy number. */
const HEAVY_HIT = 14;
const FADE = new TweenInfo(1.1, Enum.EasingStyle.Quad, Enum.EasingDirection.In);

function dissolve(model: Model) {
	const root = targetRoot(model);
	if (root) vanishBurst(root.Position.sub(new Vector3(0, 2.5, 0)));
	task.delay(0.6, () => {
		for (const d of model.GetDescendants()) {
			if (d.IsA("BasePart") || d.IsA("Decal")) TweenService.Create(d, FADE, { Transparency: 1 }).Play();
		}
	});
}

function watch(inst: Instance) {
	if (!inst.IsA("Model")) return;
	const model = inst;
	const humanoid = model.FindFirstChildOfClass("Humanoid") ?? (model.WaitForChild("Humanoid", 5) as Humanoid);
	if (!humanoid) return;
	let last = humanoid.Health;
	humanoid.HealthChanged.Connect((health) => {
		const lost = last - health;
		last = health;
		if (lost <= 0.01) return;
		const root = targetRoot(model);
		hitFlash(model);
		if (root) popDamage(root, lost, lost >= HEAVY_HIT);
		if (health > 0) getAnimator(model)?.play("Hurt");
	});
	humanoid.Died.Connect(() => dissolve(model));
}

export function startMobFx() {
	CollectionService.GetTagged(MOB_TAG).forEach((m) => task.spawn(watch, m));
	CollectionService.GetInstanceAddedSignal(MOB_TAG).Connect((m) => task.spawn(watch, m));
}
