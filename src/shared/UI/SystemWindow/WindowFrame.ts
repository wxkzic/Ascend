// src/shared/UI/SystemWindow/WindowFrame.ts
// The reusable holographic frame: built once, resized per content, open/close sequences, glitch, ambient.
import { Effects, EffectsLevel } from "../Effects";
import { Ease, Time, tween } from "../Theme";
import { Ambient, Geometry } from "./Ambient";
import { Glitch } from "./Glitch";
import { BarParts, buildLayers, WindowParts } from "./Layers";
import { layoutLayers, layoutMotion, Motion, windowSize } from "./Layout";
import { logBarsLive, logLayout, logSlabsLive } from "./LayoutLog";
import { DebugOverlay } from "./DebugOverlay";
import { Screen } from "./Screen";
import { UILog } from "../Log";

const rng = new Random();
/** The panel never gets smaller than the size the art was cut at. */
export const MIN_PANEL_H = 176;

const fmt = (t: number) => string.format("%.2f", t);

export class WindowFrame {
	readonly parts: WindowParts;
	readonly glitch: Glitch;
	readonly ambient: Ambient;
	readonly debug: DebugOverlay;
	/** Area inside the panel box; the caller fills it. */
	readonly content: Frame;
	private readonly geo: Geometry;
	private isOpen = false;
	private gen = 0;
	private level: EffectsLevel = "Full";
	/** Open progress; the tweens drive these values and the layout follows the current panel size. */
	private readonly motion: Motion = { barX: 0, sep: 0 };
	private readonly barXValue: NumberValue;
	private readonly sepValue: NumberValue;
	private readonly loggedSizes = new Set<number>();

	constructor(
		readonly name: string,
		panelW: number,
	) {
		this.parts = buildLayers(Screen.get().root);
		this.parts.root.Name = name;
		this.content = this.parts.content;
		this.geo = { panelW, panelH: MIN_PANEL_H };
		this.glitch = new Glitch(this.parts, () => windowSize(this.geo.panelW, this.geo.panelH).X);
		this.ambient = new Ambient(this.parts, this.geo);
		this.debug = new DebugOverlay(this.parts);
		this.barXValue = new Instance("NumberValue");
		this.sepValue = new Instance("NumberValue");
		this.barXValue.Changed.Connect((v) => {
			this.motion.barX = v;
			this.applyMotion();
		});
		this.sepValue.Changed.Connect((v) => {
			this.motion.sep = v;
			this.applyMotion();
		});
		layoutLayers(this.parts, panelW, MIN_PANEL_H, this.motion);
	}

	private applyMotion() {
		layoutMotion(this.parts, this.geo.panelW, this.geo.panelH, this.motion);
	}

	setDebug(on: boolean): void {
		this.debug.set(on, this.geo.panelW, this.geo.panelH);
	}

	panelSize(): Vector2 {
		return new Vector2(this.geo.panelW, this.geo.panelH);
	}

	/** Largest panel height that fits the safe area (window = panel + 84, plus bar glow). */
	maxPanelHeight(): number {
		return math.max(MIN_PANEL_H, Screen.safeSize().Y - 84 - 40);
	}

	setPanelHeight(h: number): void {
		const ph = math.clamp(math.round(h), MIN_PANEL_H, this.maxPanelHeight());
		if (ph === this.geo.panelH) return;
		this.geo.panelH = ph;
		layoutLayers(this.parts, this.geo.panelW, ph, this.motion);
		this.debug.update(this.geo.panelW, ph);
		this.ambient.refresh();
	}

	/** Make the window present but collapsed, so its content can be laid out and measured. */
	prepare(): void {
		const p = this.parts;
		p.root.Visible = true;
		p.group.GroupTransparency = 1;
		this.barXValue.Value = 0;
		this.sepValue.Value = 0;
		this.motion.barX = 0;
		this.motion.sep = 0;
		layoutLayers(p, this.geo.panelW, this.geo.panelH, this.motion);
		this.debug.update(this.geo.panelW, this.geo.panelH);
	}

	/** Open sequence. `onContentStart` fires at contentStart (0.52 s). */
	open(onContentStart: () => void): void {
		const gen = ++this.gen;
		const level = Effects.get();
		this.level = level;
		this.isOpen = true;
		this.glitch.count = 0;
		this.prepare();
		const p = this.parts;
		const t0 = os.clock();
		const step = (label: string) => UILog.debug(`open ${label} t=${fmt(os.clock() - t0)}s`);
		const later = (at: number, fn: () => void) =>
			task.delay(at, () => {
				if (gen === this.gen) fn();
			});

		// 0: bars draw out from the centre, a spark on each growing tip.
		step("barsDraw");
		tween(this.barXValue, Ease.out(Time.barsDraw), { Value: 1 });
		if (level !== "Off") for (const bar of [p.barTop, p.barBottom]) this.runTips(bar);
		this.ambient.start(level);

		// 0.17: bars split while the body clip grows from the middle.
		later(Time.barsSplitAt, () => {
			step("barsSplit");
			tween(this.sepValue, Ease.out(Time.barsSplit), { Value: 1 });
		});

		// Settled (split ends 0.47, flicker ends 0.59): log the final boxes once per panel size.
		later(Time.flickerAt + Time.flicker + 0.03, () => {
			if (!UILog.isDebug() || this.loggedSizes.has(this.geo.panelH)) return;
			this.loggedSizes.add(this.geo.panelH);
			logLayout(this.parts, this.geo.panelW, this.geo.panelH, Screen.scale());
			logBarsLive(this.parts, Screen.scale());
			logSlabsLive(this.parts, Screen.scale());
		});

		// 0.33: glass flicker (Off: plain fade).
		later(Time.flickerAt, () => {
			step("glassFlicker");
			this.flicker(gen, level);
		});

		// 0.52: content.
		later(Time.contentStart, () => {
			step("contentStart");
			onContentStart();
		});

		if (level !== "Off") {
			const glitches = rng.NextInteger(2, 3);
			for (let i = 0; i < glitches; i++) {
				later(rng.NextNumber(0, Time.openGlitchWindow - Time.openGlitch), () =>
					this.glitch.trigger(true, Time.openGlitch),
				);
			}
		}
		if (level === "Full") this.scheduleIdleGlitch(gen);
	}

	private runTips(bar: BarParts) {
		for (const [tip, edge] of [
			[bar.tipL, 0],
			[bar.tipR, 1],
		] as [ImageLabel, number][]) {
			tip.Position = new UDim2(0.5, 0, 0, 0);
			tip.ImageTransparency = 0.1;
			tween(tip, Ease.out(Time.barsDraw), { Position: new UDim2(edge, 0, 0, 0) });
			task.delay(Time.barsDraw * 0.6, () => tween(tip, Ease.linear(0.15), { ImageTransparency: 1 }));
		}
	}

	private flicker(gen: number, level: EffectsLevel) {
		const g = this.parts.group;
		if (level === "Off") {
			tween(g, Ease.linear(Time.plainFade), { GroupTransparency: 0 });
			return;
		}
		const d = Time.flicker;
		g.GroupTransparency = 1;
		tween(g, Ease.linear(d * 0.2), { GroupTransparency: 0.2 });
		const holds: [number, number][] = [
			[0.2, 0.8],
			[0.35, 0.1],
			[0.55, 0.55],
			[0.75, 0],
		];
		for (const [at, value] of holds) {
			task.delay(d * at, () => {
				if (gen === this.gen) g.GroupTransparency = value;
			});
		}
	}

	private scheduleIdleGlitch(gen: number) {
		task.delay(rng.NextNumber(Time.idleGlitchMin, Time.idleGlitchMax), () => {
			if (gen !== this.gen || !this.isOpen || Effects.get() !== "Full") return;
			this.glitch.trigger(false, rng.NextNumber(Time.idleGlitchLenMin, Time.idleGlitchLenMax));
			this.scheduleIdleGlitch(gen);
		});
	}

	/** Close sequence: bars come together, shrink to a point, group fades. */
	close(onDone: () => void): void {
		const gen = ++this.gen;
		this.isOpen = false;
		const p = this.parts;
		const t0 = os.clock();
		if (this.level !== "Off") this.glitch.trigger(true, 0.09);

		tween(p.group, Ease.linear(Time.closeFade), { GroupTransparency: 1 });
		tween(this.sepValue, Ease.out(Time.closeSplit), { Value: 0 });
		task.delay(Time.closeBarsAt, () => {
			if (gen !== this.gen) return;
			tween(this.barXValue, Ease.out(Time.closeBars), { Value: 0 });
		});
		task.delay(Time.closeTotal, () => {
			if (gen !== this.gen) return;
			this.ambient.stop();
			this.glitch.hide();
			p.root.Visible = false;
			UILog.debug(
				`close done t=${fmt(os.clock() - t0)}s · sparks ${this.ambient.sparksSpawned} · glitches ${this.glitch.count} · RenderStepped ${Ambient.connections}`,
			);
			onDone();
		});
	}
}
