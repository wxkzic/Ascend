// src/shared/UI/Effects.ts
// Player Effects setting: Full / Reduced / Off. Default comes from the graphics quality.
import { UILog } from "./Log";
export type EffectsLevel = "Full" | "Reduced" | "Off";

function defaultLevel(): EffectsLevel {
	const [ok, quality] = pcall(() => UserSettings().GetService("UserGameSettings").SavedQualityLevel);
	if (!ok || quality === Enum.SavedQualitySetting.Automatic) return "Full";
	const value = quality.Value;
	if (value >= 7) return "Full";
	if (value >= 4) return "Reduced";
	return "Off";
}

let level: EffectsLevel = defaultLevel();
const listeners = new Set<(l: EffectsLevel) => void>();

export const Effects = {
	get: (): EffectsLevel => level,
	set(value: EffectsLevel) {
		if (value === level) return;
		level = value;
		UILog.debug(`effects = ${level}`);
		for (const fn of listeners) task.spawn(fn, level);
	},
	onChanged(fn: (l: EffectsLevel) => void): () => void {
		listeners.add(fn);
		return () => listeners.delete(fn);
	},
	/** Spark pool size for a level. */
	sparkCount: (l: EffectsLevel): number => (l === "Full" ? 28 : l === "Reduced" ? 10 : 0),
};
