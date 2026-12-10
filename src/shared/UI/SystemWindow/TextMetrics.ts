// src/shared/UI/SystemWindow/TextMetrics.ts
// Confirms in-game how Roblox sizes Montserrat (Theme.LINE_PER_EM), which every menu text size depends on.
import { TextService } from "@rbxts/services";
import { LINE_PER_EM, montserrat } from "../Theme";

/** Reference for checkTextScale: advance width of this string in Montserrat Medium, in em (font file). */
const SCALE_REF = { text: "Available Stat Points", em: 10.44 };
let scaleReport = "text scale not checked yet";

/**
 * On join: measure SCALE_REF at TextSize 100 and compare with the font file. Confirms that Roblox
 * draws Montserrat at TextSize / LINE_PER_EM px per em (the menu roles depend on it); warns if not.
 */
export function checkTextScale(): void {
	const params = new Instance("GetTextBoundsParams");
	params.Text = SCALE_REF.text;
	params.Font = montserrat(Enum.FontWeight.Medium);
	params.Size = 100;
	params.Width = 100000;
	const [ok, bounds] = pcall(() => TextService.GetTextBoundsAsync(params));
	if (!ok) {
		scaleReport = "text scale check failed (TextService)";
		return;
	}
	const measured = (SCALE_REF.em * 100) / bounds.X;
	const off = math.abs(measured - LINE_PER_EM) / LINE_PER_EM;
	scaleReport = `text scale: TextSize per em measured ${string.format("%.3f", measured)}, Theme uses ${LINE_PER_EM} (line height at size 100: ${string.format("%.1f", bounds.Y)})`;
	if (off > 0.04) warn(`[SystemUI] ${scaleReport} — menu text sizes are off by ${string.format("%.0f", off * 100)} %; set LINE_PER_EM in Theme.ts to the measured value`);
}

/** Last checkTextScale() result, for the debug text audit. */
export const textScaleReport = () => scaleReport;
