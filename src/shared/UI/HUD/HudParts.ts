// src/shared/UI/HUD/HudParts.ts
// Small helpers shared by the combat HUD pieces: plain text labels with a UIStroke glow, seconds text,
// opacity stacking and the per-update cost log behind /sysui debug. Spec: docs/ui/hud.md.
import { make } from "../Builder";
import { UILog } from "../Log";
import { fill, Strings } from "../Strings";
import { spaced, stroke } from "../SystemWindow/Text";
import type { HudTextRole } from "./HudTheme";

type LabelProps = Partial<WritableInstanceProperties<TextLabel>>;

/** Plain (non-RichText) label in a fixed box; the role's glow is a UIStroke (Contextual). */
export function hudText(role: HudTextRole, props: LabelProps = {}): TextLabel {
	const l = make("TextLabel", {
		BackgroundTransparency: 1,
		BorderSizePixel: 0,
		RichText: false,
		FontFace: role.font,
		TextSize: role.size,
		LineHeight: role.lineHeight,
		TextWrapped: false,
		Text: "",
		...props,
	});
	if (role.glow) stroke(l, role.glow);
	return l;
}

/** Text with the role's letter-spacing (trailing too, as CSS lays it out). Single-line text only. */
export const withTracking = (role: HudTextRole, text: string) =>
	role.tracking !== undefined ? spaced(text, role.tracking, true) : text;

/** Set a label's text only when it changed (avoids re-layout on every tick). */
export function setText(l: TextLabel, text: string): void {
	if (l.Text !== text) l.Text = text;
}

/** Transparency of something at `t` inside a parent faded to `extra` (CSS opacity multiplies). */
export const stackT = (t: number, extra: number) => 1 - (1 - t) * (1 - extra);

/** "12s" (whole, rounded up) from 10 s up when `wholeFrom10`, else "5.2s". */
export function secondsText(remaining: number, wholeFrom10: boolean): string {
	const r = math.max(0, remaining);
	if (wholeFrom10 && r >= 10) return fill(Strings.HUD.secondsWhole, { s: math.ceil(r) });
	return fill(Strings.HUD.secondsTenths, { s: string.format("%.1f", r) });
}

/** Run `fn`; with /sysui debug on, log how long it took (the HUD's per-update cost). */
export function timed<T>(what: string, fn: () => T): T {
	if (!UILog.isDebug()) return fn();
	const t0 = os.clock();
	const result = fn();
	UILog.debug(`[HUD] ${what} ${string.format("%.3f", (os.clock() - t0) * 1000)} ms`);
	return result;
}
