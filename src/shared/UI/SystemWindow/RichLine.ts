// src/shared/UI/SystemWindow/RichLine.ts
// A RichText label split into tags / visible characters so it can be typed out, decoded and carry a countdown.
// The full text is always laid out (MaxVisibleGraphemes hides the rest), so typing never reflows the window.
import { GLYPHS, Hex, strokeTag, TextGlow } from "../Theme";

type Token =
	| { readonly kind: "tag"; readonly text: string }
	| { readonly kind: "char"; readonly text: string; readonly space: boolean }
	| { readonly kind: "timer" };

const rng = new Random();

function randomGlyph(): string {
	const i = rng.NextInteger(1, GLYPHS.size());
	const g = GLYPHS.sub(i, i);
	return g === "<" ? "&lt;" : g === ">" ? "&gt;" : g;
}

function tokenize(source: string): Token[] {
	const tokens: Token[] = [];
	const n = source.size();
	let i = 1;
	while (i <= n) {
		const c = source.sub(i, i);
		if (c === "<") {
			const [, close] = source.find(">", i, true);
			if (close !== undefined) {
				tokens.push({ kind: "tag", text: source.sub(i, close) });
				i = close + 1;
				continue;
			}
		}
		if (source.sub(i, i + 6) === "[timer]") {
			tokens.push({ kind: "timer" });
			i += 7;
			continue;
		}
		if (c === "&") {
			const [, close] = source.find("^&#?%w+;", i);
			if (close !== undefined) {
				tokens.push({ kind: "char", text: source.sub(i, close), space: false });
				i = close + 1;
				continue;
			}
		}
		const [ch] = source.match(`^${utf8.charpattern}`, i);
		const text = ch !== undefined ? tostring(ch) : c;
		tokens.push({ kind: "char", text, space: text.match("^%s$")[0] !== undefined });
		i += math.max(1, text.size());
	}
	return tokens;
}

export class RichLine {
	/** Typeable units: non-space characters and the countdown. */
	readonly units: number;
	readonly hasTimer: boolean;
	private readonly tokens: Token[];
	private shown = math.huge;
	private scramble = 0;
	private timerText = "";
	private timerDim = false;

	/** `glow`: base glow wrapped around the whole line (coloured words inside carry their own). */
	constructor(
		readonly label: TextLabel,
		source: string,
		private readonly glow?: TextGlow,
	) {
		this.tokens = tokenize(source);
		let units = 0;
		let timer = false;
		for (const t of this.tokens) {
			if (t.kind === "timer") {
				units++;
				timer = true;
			} else if (t.kind === "char" && !t.space) units++;
		}
		this.units = units;
		this.hasTimer = timer;
		this.render();
	}

	/** Show the first `shown` units; the last `scramble` of them as decode glyphs. */
	setProgress(shown: number, scramble: number): void {
		if (shown === this.shown && scramble === 0 && this.scramble === 0) return;
		this.shown = shown;
		this.scramble = scramble;
		this.render();
	}

	setTimer(text: string, dim: boolean): void {
		if (text === this.timerText && dim === this.timerDim) return;
		this.timerText = text;
		this.timerDim = dim;
		this.render();
	}

	private render() {
		const parts: string[] = [];
		let unit = 0;
		let graphemes = 0;
		let visible = this.shown > 0;
		const firstScrambled = this.shown - this.scramble;
		for (const t of this.tokens) {
			if (t.kind === "tag") {
				parts.push(t.text);
				continue;
			}
			if (t.kind === "timer") {
				const dim = this.timerDim ? ' transparency="0.5"' : "";
				parts.push(`<font face="RobotoMono"${dim}>${this.timerText}</font>`);
				if (visible) {
					unit++;
					graphemes += this.timerText.size();
					if (unit >= this.shown) visible = false;
				}
				continue;
			}
			if (t.space) {
				parts.push(t.text);
				if (visible) graphemes++;
				continue;
			}
			const scrambled = visible && this.scramble > 0 && unit >= firstScrambled;
			parts.push(scrambled ? `<font color="${Hex.Glyph}"><b>${randomGlyph()}</b></font>` : t.text);
			if (visible) {
				unit++;
				graphemes++;
				if (unit >= this.shown) visible = false;
			}
		}
		const text = parts.join("");
		this.label.Text = this.glow ? strokeTag(this.glow, text) : text;
		this.label.MaxVisibleGraphemes = this.shown >= this.units ? -1 : this.shown <= 0 ? 0 : graphemes;
	}
}
