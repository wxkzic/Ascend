// src/shared/UI/Preload.ts
// Preload every System UI image on join, as real ImageLabel instances (one per asset), plus the
// Montserrat faces the UI uses. Each asset is preloaded on its own so every callback can be
// attributed to the asset that caused it; ids that don't belong to the asset are logged as such.
import { ContentProvider } from "@rbxts/services";
import { Assets, UIImage } from "./Assets";
import { uri } from "./Builder";
import { TextRoles } from "./Theme";
import { UILog } from "./Log";
import { checkTextScale } from "./SystemWindow/TextMetrics";

interface Entry {
	readonly name: string;
	readonly id: string;
	readonly instance: Instance;
}

function imageEntries(): Entry[] {
	const out: Entry[] = [];
	const groups: [string, Record<string, UIImage>][] = [
		["Shared", Assets.Shared],
		["Notification", Assets.Notification],
		["Menu", Assets.Menu],
		["Status", Assets.Status],
		["HUD", Assets.HUD],
	];
	for (const [groupName, group] of groups) {
		for (const [name, image] of pairs(group)) {
			// PC first: phone-only art (the old 13 px MP bar and its glow) is not loaded until the phone layout exists.
			if (image.phoneOnly) continue;
			const id = uri(image);
			const full = `${groupName}_${name}`;
			if (id === "") {
				warn(`[SystemUI] preload ${full} has no id`);
				continue;
			}
			const label = new Instance("ImageLabel");
			label.Name = full;
			label.Image = id;
			out.push({ name: full, id, instance: label });
		}
	}
	return out;
}

function fontEntries(): Entry[] {
	const seen = new Set<string>();
	const out: Entry[] = [];
	for (const [roleName, role] of pairs(TextRoles)) {
		const key = `${role.font.Weight.Name} ${role.font.Style.Name}`;
		if (seen.has(key)) continue;
		seen.add(key);
		const label = new Instance("TextLabel");
		label.FontFace = role.font;
		label.Text = "Aa";
		out.push({ name: `Font Montserrat ${key} (${roleName})`, id: role.font.Family, instance: label });
	}
	return out;
}

export function preloadUI(): void {
	const images = imageEntries();
	const fonts = fontEntries();
	const t0 = os.clock();
	let loaded = 0;
	let failed = 0;
	let remaining = images.size();

	for (const entry of images) {
		task.spawn(() => {
			let ok = false;
			ContentProvider.PreloadAsync([entry.instance], (contentId, status) => {
				const mine = contentId === entry.id;
				if (mine) ok = status === Enum.AssetFetchStatus.Success;
				const line = `preload ${entry.name} ${mine ? "" : `(other id ${contentId}) `}${status.Name}`;
				if (status === Enum.AssetFetchStatus.Success) UILog.debug(line);
				else UILog.warn(line);
			});
			if (ok) loaded++;
			else failed++;
			entry.instance.Destroy();
			remaining--;
			if (remaining === 0) {
				const summary = `preload images done: ${loaded}/${images.size()} loaded, ${failed} failed, ${string.format("%.2f", os.clock() - t0)}s`;
				if (failed > 0) UILog.warn(summary);
				else UILog.debug(summary);
			}
		});
	}

	task.spawn(() => {
		ContentProvider.PreloadAsync(fonts.map((f) => f.instance));
		UILog.debug(`preload fonts done: ${fonts.size()} Montserrat faces`);
		for (const f of fonts) f.instance.Destroy();
		// Fonts are in: confirm the menu text size factor (warns only if Roblox disagrees).
		checkTextScale();
	});
}
