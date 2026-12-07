// src/shared/UI/SystemWindow/Glitch.ts
// Horizontal slice glitch + red/cyan border split. Copies are pre-built (Layers) and only shown during a glitch.
import { Effects } from "../Effects";
import { playSound } from "../Sounds";
import type { WindowParts } from "./Layers";

const rng = new Random();

export class Glitch {
	/** Glitches shown since the window last opened (for the Effects = Off check). */
	count = 0;
	/** Called with true at glitch start and false at the end (title fringe ±2 px). */
	onGlitch?: (active: boolean) => void;
	private pairs: [TextLabel, TextLabel][] = [];
	private token = 0;

	constructor(
		private readonly parts: WindowParts,
		private readonly width: () => number,
	) {}

	/** Re-clone the content into every slice. Call after the content changes. */
	syncContent(): void {
		this.pairs = [];
		const source = this.parts.content;
		const sourceLabels = source.GetDescendants().filter((d): d is TextLabel => d.IsA("TextLabel"));
		for (const slice of this.parts.slices) {
			slice.inner.FindFirstChild("ContentCopy")?.Destroy();
			if (Effects.get() === "Off") continue;
			const copy = source.Clone();
			copy.Name = "ContentCopy";
			copy.Parent = slice.inner;
			const copyLabels = copy.GetDescendants().filter((d): d is TextLabel => d.IsA("TextLabel"));
			sourceLabels.forEach((label, i) => {
				const twin = copyLabels[i];
				if (twin) this.pairs.push([label, twin]);
			});
		}
	}

	trigger(strong: boolean, duration: number): void {
		if (Effects.get() === "Off") return;
		const token = ++this.token;
		this.count++;
		for (const [label, twin] of this.pairs) {
			twin.Text = label.Text;
			twin.MaxVisibleGraphemes = label.MaxVisibleGraphemes;
			twin.Visible = label.Visible;
		}
		const groupHeight = this.parts.group.Size.Y.Offset;
		const W = this.width();
		const n = strong ? rng.NextInteger(3, 5) : rng.NextInteger(1, 3);
		const maxH = strong ? 0.08 : 0.045;
		const maxDx = strong ? 0.035 : 0.02;
		this.parts.slices.forEach((slice, i) => {
			if (i >= n) {
				slice.clip.Visible = false;
				return;
			}
			const h = math.max(2, groupHeight * rng.NextNumber(0.01, maxH));
			const y = rng.NextNumber(0, math.max(0, groupHeight - h));
			const dx = W * rng.NextNumber(-maxDx, maxDx);
			slice.clip.Position = UDim2.fromOffset(0, y);
			slice.clip.Size = new UDim2(1, 0, 0, h);
			slice.inner.Position = UDim2.fromOffset(dx, -y);
			slice.inner.Size = UDim2.fromOffset(this.parts.group.Size.X.Offset, groupHeight);
			slice.clip.Visible = true;
		});
		const split = strong ? 5 : 3;
		const [red, cyan] = this.parts.tints;
		red.Position = UDim2.fromOffset(-split, 0);
		cyan.Position = UDim2.fromOffset(split, 0);
		red.Visible = true;
		cyan.Visible = true;
		this.onGlitch?.(true);
		if (duration > 0.06) playSound("glitch");

		task.delay(duration, () => {
			if (token !== this.token) return;
			this.hide();
		});
	}

	hide(): void {
		this.token++;
		for (const slice of this.parts.slices) slice.clip.Visible = false;
		for (const t of this.parts.tints) t.Visible = false;
		this.onGlitch?.(false);
	}
}
