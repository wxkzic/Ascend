// src/shared/UI/SystemWindow/Typewriter.ts
// Types RichLines out: ceil(n / 50) units per 0.016 s tick; the newest 2 ticks show decode glyphs.
import { playSound } from "../Sounds";
import { Time } from "../Theme";
import type { RichLine } from "./RichLine";

export class Typewriter {
	typed = true;
	private lines: RichLine[] = [];
	private thread?: thread;

	/** Hide all lines, ready to type. Empty list = nothing to type. */
	prepare(lines: RichLine[]): void {
		this.cancel();
		this.lines = lines;
		this.typed = lines.size() === 0;
		for (const l of lines) l.setProgress(0, 0);
	}

	start(onDone?: () => void): void {
		if (this.typed) return;
		let total = 0;
		for (const l of this.lines) total += l.units;
		const per = math.max(1, math.ceil(total / 50));
		this.thread = task.spawn(() => {
			let i = 0;
			while (i < total) {
				task.wait(Time.typeTick);
				i = math.min(total, i + per);
				this.apply(i, per * 2);
				playSound("typeTick");
			}
			task.wait(0.06);
			this.thread = undefined;
			this.finish();
			onDone?.();
		});
	}

	private apply(shown: number, scramble: number) {
		let offset = 0;
		for (const l of this.lines) {
			const lineShown = math.clamp(shown - offset, 0, l.units);
			const scrambleStart = math.max(0, shown - scramble - offset);
			l.setProgress(lineShown, math.max(0, lineShown - scrambleStart));
			offset += l.units;
		}
	}

	finish(): void {
		this.cancel();
		for (const l of this.lines) l.setProgress(math.huge, 0);
		this.typed = true;
	}

	cancel(): void {
		if (this.thread && this.thread !== coroutine.running()) task.cancel(this.thread);
		this.thread = undefined;
	}
}
