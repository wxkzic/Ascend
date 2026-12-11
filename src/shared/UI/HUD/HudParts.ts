// src/shared/UI/HUD/HudParts.ts
// Small helpers shared by the combat HUD pieces: plain text labels with a UIStroke glow, seconds text,
// opacity stacking and the per-update cost log behind /sysui debug. Spec: docs/ui/hud.md.
import { make } from "../Builder";
import { UILog } from "../Log";
import { fill, Strings } from "../Strings";
import { spaced, stroke } from "../SystemWindow/Text";
import { LINE_PER_EM } from "../Theme";
import { HudText, HudTextRole, MONTSERRAT_RAISE_EM } from "./HudTheme";

type LabelProps = Partial<WritableInstanceProperties<TextLabel>>;

/**
 * Plain (non-RichText) label in its CSS box; the role's glow is a UIStroke (Contextual). The label is drawn
 * `role.raise` px above the box it was given (Montserrat sits low in Roblox, HudTheme.MONTSERRAT_RAISE_EM),
 * so callers always pass the mockup's box.
 */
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
	l.Position = l.Position.add(UDim2.fromOffset(0, -role.raise));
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

/** /sysui debug: every HUD text style (TextSize, weight, CSS box, raise), to check against hud.md §8. */
export function logTextRoles(scale: number): void {
	const out = [`[HUD] text styles (design px; screen px = × UIScale ${string.format("%.3f", scale)}; raise ${MONTSERRAT_RAISE_EM} em)`];
	for (const [name, r] of pairs(HudText)) {
		const em = r.size / LINE_PER_EM;
		out.push(
			`  ${name}: TextSize ${r.size} (em ${string.format("%.2f", em)}, ${string.format("%.1f", r.size * scale)} on screen) · ${r.font.Weight.Name} · box h ${string.format("%.2f", r.box)} · raised ${string.format("%.2f", r.raise)}`,
		);
	}
	print(out.join("\n"));
}
