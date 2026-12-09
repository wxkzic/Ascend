// Every texture the effects use. Drawn by vfx/textures/textures.py.
//
// Until uploaded, textures load from Studio's content folder (run
// `python vfx/textures/install_local.py`), which only works in Studio on this
// computer. Before players see the effects: upload vfx/textures/out/*.png under
// the group that owns the game and paste each rbxassetid:// below.

export type TexName =
	"Crescent" | "CrescentCore" | "Glint" | "Spark" | "Glow" | "Ring" | "WindArc" | "TrailStreak" | "Dust" | "Splash";

const FILES: Record<TexName, string> = {
	Crescent: "Crescent.png",
	CrescentCore: "CrescentCore.png",
	Glint: "Glint.png",
	Spark: "Spark.png",
	Glow: "Glow.png",
	Ring: "Ring.png",
	WindArc: "WindArc.png",
	TrailStreak: "TrailStreak.png",
	Dust: "Dust.flipbook.png",
	Splash: "Splash.flipbook.png",
};

/** Paste uploaded ids here, e.g. Crescent: "rbxassetid://123". */
const UPLOADED: Partial<Record<TexName, string>> = {};

export const FLIPBOOKS: ReadonlySet<TexName> = new Set<TexName>(["Dust", "Splash"]);

export function tex(name: TexName): string {
	return UPLOADED[name] ?? `rbxasset://textures/ascend/${FILES[name]}`;
}
