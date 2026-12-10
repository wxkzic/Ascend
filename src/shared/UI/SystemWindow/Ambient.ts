// src/shared/UI/SystemWindow/Ambient.ts
// Everything that moves while a window is open: sparks, bar pulse, scan sweep (+ parallax, idle bob behind AmbientFlags).
// One RenderStepped connection while open; sweep and bob are looping tweens.
import { RunService, TweenService, UserInputService, Workspace } from "@rbxts/services";
import { Assets } from "../Assets";
import { fixedImage } from "../Builder";
import { Effects, EffectsLevel } from "../Effects";
import { Colors, Time } from "../Theme";
import { ECHO_OFFSETS, GLOW, PANEL_X, PANEL_Y, WindowParts } from "./Layers";
import { UILog } from "../Log";

/**
 * Motion that moves the window itself. Both off: the window sits still and centred.
 * The code stays so either can come back by flipping its flag.
 */
export const AmbientFlags = {
	/** Content and echo layers drift with the cursor. */
	parallax: false,
	/** Whole window bobs +-2 px over Time.idleBobPeriod. */
	idleBob: false,
};

const rng = new Random();
const POOL = 28;

interface Spark {
	readonly img: ImageLabel;
	age: number;
	life: number;
	x: number;
	y: number;
	vx: number;
	vy: number;
}

interface Pulse {
	readonly big: ImageLabel;
	readonly small: ImageLabel;
	readonly top: boolean;
}

/** Live geometry, owned by WindowFrame. */
export interface Geometry {
	panelW: number;
	panelH: number;
	/** Rest Y offset of the window centre in design px (menus: moved up to centre on the whole screen). */
	offsetY: number;
}

export class Ambient {
	/** RenderStepped connections currently held by System windows. */
	static connections = 0;
	/** Called every frame while open (countdowns). */
	onFrame?: (now: number) => void;
	sparksSpawned = 0;

	private conn?: RBXScriptConnection;
	private readonly sparks: Spark[] = [];
	private readonly pulses: Pulse[] = [];
	private active = 0;
	private level: EffectsLevel = "Full";
	private mx = 0;
	private my = 0;
	private startedAt = 0;
	private sweepTween?: Tween;
	private bobTween?: Tween;
	private cost = 0;
	private frames = 0;
	private costSince = 0;

	constructor(
		private readonly parts: WindowParts,
		private readonly geo: Geometry,
	) {
		const sparkImage = (size: Vector2) =>
			fixedImage(Assets.Shared.Spark, {
				AnchorPoint: new Vector2(0.5, 0.5),
				Size: UDim2.fromOffset(size.X, size.Y),
				ImageColor3: Colors.GlowCyan,
				Visible: false,
				Parent: parts.sparks,
			});
		for (let i = 0; i < POOL; i++) {
			this.sparks.push({ img: sparkImage(new Vector2(8, 8)), age: 0, life: 1, x: 0, y: 0, vx: 0, vy: 0 });
		}
		for (const top of [true, false]) {
			this.pulses.push({ big: sparkImage(new Vector2(119, 19)), small: sparkImage(new Vector2(31, 31)), top });
		}
	}

	private size(): Vector2 {
		return new Vector2(this.geo.panelW + 126, this.geo.panelH + 84);
	}

	private spawn(s: Spark, randomAge: boolean) {
		const { X: W, Y: H } = this.size();
		const { panelW: pw, panelH: ph } = this.geo;
		if (rng.NextNumber() < 0.35) {
			s.x = rng.NextNumber(-62, W + 62);
			s.y = rng.NextNumber() < 0.5 ? 17 : H - 17;
		} else {
			const t = rng.NextNumber(0, 2 * (pw + ph));
			const j = rng.NextNumber(-22, 22);
			if (t < pw) [s.x, s.y] = [PANEL_X + t, PANEL_Y + j];
			else if (t < 2 * pw) [s.x, s.y] = [PANEL_X + t - pw, PANEL_Y + ph + j];
			else if (t < 2 * pw + ph) [s.x, s.y] = [PANEL_X + j, PANEL_Y + t - 2 * pw];
			else [s.x, s.y] = [PANEL_X + pw + j, PANEL_Y + t - 2 * pw - ph];
		}
		s.life = rng.NextNumber(1.4, 4);
		s.age = randomAge ? rng.NextNumber(0, s.life) : 0;
		s.vx = rng.NextNumber(-6, 6);
		s.vy = rng.NextNumber(8, 28);
		const d = rng.NextNumber(5, 19);
		s.img.Size = UDim2.fromOffset(d, d);
		s.img.Visible = true;
		this.sparksSpawned++;
	}

	start(level: EffectsLevel): void {
		this.stop();
		this.level = level;
		this.startedAt = os.clock();
		this.costSince = this.startedAt;
		this.cost = 0;
		this.frames = 0;
		this.sparksSpawned = 0;
		this.active = Effects.sparkCount(level);
		this.sparks.forEach((s, i) => (i < this.active ? this.spawn(s, true) : (s.img.Visible = false)));

		const sweep = this.parts.sweep;
		sweep.Visible = level !== "Off";
		if (level !== "Off") {
			sweep.Position = UDim2.fromOffset(0, -51);
			this.sweepTween = this.loop(sweep, Time.scanSweepPeriod, false, {
				Position: UDim2.fromOffset(0, this.geo.panelH),
			});
		}
		this.startBob();
		UILog.debug(`ambient: parallax ${AmbientFlags.parallax ? "on" : "off"}, idle bob ${AmbientFlags.idleBob ? "on" : "off"}`);

		UILog.debug(
			`sparks: pool of ${this.sparks.size()} + ${this.pulses.size() * 2} pulse ImageLabels built once, reused (layer holds ${this.parts.sparks.GetChildren().size()}), ${this.active} active`,
		);
		this.conn = RunService.RenderStepped.Connect((dt) => this.step(dt));
		Ambient.connections++;
	}

	/** Idle bob ±2 px around the rest position (or just the rest position when the bob is off). */
	private startBob() {
		const root = this.parts.root;
		const y = this.geo.offsetY;
		this.bobTween?.Cancel();
		this.bobTween = undefined;
		if (AmbientFlags.idleBob) {
			root.Position = new UDim2(0.5, 0, 0.5, y - 2);
			this.bobTween = this.loop(root, Time.idleBobPeriod / 2, true, { Position: new UDim2(0.5, 0, 0.5, y + 2) });
		} else {
			root.Position = new UDim2(0.5, 0, 0.5, y);
		}
	}

	/** The rest position changed (screen resize): restart the bob around it, or just move there. */
	recentre(): void {
		if (this.conn) this.startBob();
		else this.parts.root.Position = new UDim2(0.5, 0, 0.5, this.geo.offsetY);
	}

	private loop<T extends GuiObject>(
		inst: T,
		t: number,
		reverses: boolean,
		props: Partial<ExtractMembers<T, Tweenable>>,
	) {
		const style = reverses ? Enum.EasingStyle.Sine : Enum.EasingStyle.Linear;
		const tw = TweenService.Create(inst, new TweenInfo(t, style, Enum.EasingDirection.InOut, -1, reverses), props);
		tw.Play();
		return tw;
	}

	stop(): void {
		if (this.conn) {
			this.conn.Disconnect();
			this.conn = undefined;
			Ambient.connections--;
		}
		this.sweepTween?.Cancel();
		this.bobTween?.Cancel();
		this.sweepTween = undefined;
		this.bobTween = undefined;
		for (const s of this.sparks) s.img.Visible = false;
		for (const p of this.pulses) {
			p.big.Visible = false;
			p.small.Visible = false;
		}
		this.parts.root.Position = new UDim2(0.5, 0, 0.5, this.geo.offsetY);
		// Back to the rest pose so a later Effects = Off window doesn't keep an old parallax offset.
		this.mx = 0;
		this.my = 0;
		this.parts.content.Position = UDim2.fromOffset(GLOW, GLOW);
		this.parts.echoes.forEach((e, i) => {
			const o = ECHO_OFFSETS[i];
			e.Position = UDim2.fromOffset(PANEL_X - GLOW + o.X, PANEL_Y - GLOW + o.Y);
		});
	}

	/** Restart the sweep after the panel height changed. */
	refresh(): void {
		if (!this.conn || this.level === "Off") return;
		this.sweepTween?.Cancel();
		this.parts.sweep.Position = UDim2.fromOffset(0, -51);
		this.sweepTween = this.loop(this.parts.sweep, Time.scanSweepPeriod, false, {
			Position: UDim2.fromOffset(0, this.geo.panelH),
		});
	}

	private step(dt: number) {
		const t0 = os.clock();
		const now = t0;
		this.onFrame?.(now);

		for (let i = 0; i < this.active; i++) {
			const s = this.sparks[i];
			s.age += dt;
			if (s.age >= s.life) this.spawn(s, false);
			s.x += s.vx * dt;
			s.y -= s.vy * dt;
			s.img.Position = UDim2.fromOffset(s.x, s.y);
			s.img.ImageTransparency = 1 - 0.7 * math.sin((math.pi * s.age) / s.life);
		}

		if (this.level === "Full") this.stepPulses(now);
		if (AmbientFlags.parallax && this.level !== "Off") this.stepParallax();

		if (!UILog.isDebug()) return;
		this.cost += os.clock() - t0;
		this.frames++;
		if (now - this.costSince >= 5) {
			const avg = (this.cost / math.max(this.frames, 1)) * 1000;
			UILog.debug(`frame cost avg ${string.format("%.3f", avg)} ms over ${this.frames} frames`);
			this.cost = 0;
			this.frames = 0;
			this.costSince = now;
		}
	}

	private stepPulses(now: number) {
		const { X: W, Y: H } = this.size();
		const t = (now - this.startedAt) % Time.barPulsePeriod;
		const running = t < Time.barPulseRun;
		const p = t / Time.barPulseRun;
		const fade = running ? 1 - math.sin(math.pi * p) : 1;
		for (const pulse of this.pulses) {
			pulse.big.Visible = running;
			pulse.small.Visible = running;
			if (!running) continue;
			const x = pulse.top ? -62 + (W + 124) * p : W + 62 - (W + 124) * p;
			const y = pulse.top ? 17 : H - 17;
			pulse.big.Position = UDim2.fromOffset(x, y);
			pulse.small.Position = UDim2.fromOffset(x, y);
			pulse.big.ImageTransparency = fade;
			pulse.small.ImageTransparency = fade;
		}
	}

	private stepParallax() {
		const camera = Workspace.CurrentCamera;
		if (!camera) return;
		const view = camera.ViewportSize;
		const mouse = UserInputService.GetMouseLocation();
		const tx = math.clamp((mouse.X / math.max(view.X, 1)) * 2 - 1, -1, 1);
		const ty = math.clamp((mouse.Y / math.max(view.Y, 1)) * 2 - 1, -1, 1);
		this.mx += (tx - this.mx) * 0.1;
		this.my += (ty - this.my) * 0.1;
		this.parts.echoes.forEach((e, i) => {
			const f = i + 1;
			const o = ECHO_OFFSETS[i];
			e.Position = UDim2.fromOffset(
				PANEL_X - GLOW + o.X - 7 * f * this.mx,
				PANEL_Y - GLOW + o.Y - 5 * f * this.my,
			);
		});
		this.parts.content.Position = UDim2.fromOffset(GLOW + 3 * this.mx, GLOW + 2 * this.my);
	}
}
