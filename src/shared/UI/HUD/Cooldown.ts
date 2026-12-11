// src/shared/UI/HUD/Cooldown.ts
// Radial cooldown sweep over a slot (docs/ui/hud.md §5.1), the mockup's conic gradient without per-frame Lua.
// The overlay is two clipped halves, each holding a full-size shade square whose UIGradient steps from
// opaque to clear at 0.5, so the edge passes through the centre. Rotating a gradient by r moves its dark
// side's centre to compass angle 270 + r; the dark wedge [0, a] (a = remaining share × 360, clockwise from
// 12 o'clock) needs r = a − 360. Left half: r 0 → −180 in the first half of the cooldown; right half:
// −180 → −360 in the second. Seconds update once per whole second through a task.delay chain.
import { frame, make } from "../Builder";
import { Ease, tween } from "../Theme";
import { hudText, setText } from "./HudParts";
import { HudColors, HudText } from "./HudTheme";

const SHADE_T = 0.2;
const STEP = new NumberSequence([
	new NumberSequenceKeypoint(0, 0),
	new NumberSequenceKeypoint(0.499, 0),
	new NumberSequenceKeypoint(0.501, 1),
	new NumberSequenceKeypoint(1, 1),
]);

function half(overlay: Frame, right: boolean): UIGradient {
	const clip = frame({
		Name: right ? "Right" : "Left",
		ClipsDescendants: true,
		Position: UDim2.fromScale(right ? 0.5 : 0, 0),
		Size: UDim2.fromScale(0.5, 1),
		Parent: overlay,
	});
	const g = make("UIGradient", { Transparency: STEP, Rotation: right ? -180 : 0 });
	make(
		"Frame",
		{
			Name: "Shade",
			BackgroundColor3: HudColors.CooldownShade,
			BackgroundTransparency: SHADE_T,
			BorderSizePixel: 0,
			Position: UDim2.fromScale(right ? -1 : 0, 0),
			Size: UDim2.fromScale(2, 1),
			Parent: clip,
		},
		[g],
	);
	return g;
}

export class Cooldown {
	private readonly overlay: Frame;
	private readonly left: UIGradient;
	private readonly right: UIGradient;
	private readonly seconds: TextLabel;
	private tweens: Tween[] = [];
	private thread?: thread;
	private token = 0;
	private endAt = 0;

	constructor(parent: GuiObject, zIndex: number, private readonly onChange: (cooling: boolean) => void) {
		// Inside the 1 px line (inset 1).
		this.overlay = frame({
			Name: "Cooldown",
			Position: UDim2.fromOffset(1, 1),
			Size: new UDim2(1, -2, 1, -2),
			ZIndex: zIndex,
			Visible: false,
			Parent: parent,
		});
		this.left = half(this.overlay, false);
		this.right = half(this.overlay, true);
		this.seconds = hudText(HudText.Cooldown, {
			Name: "Seconds",
			Size: UDim2.fromScale(1, 1),
			TextColor3: HudColors.White,
			ZIndex: zIndex + 2,
			Visible: false,
			Parent: parent,
		});
	}

	isActive(): boolean {
		return this.overlay.Visible;
	}

	/** Seconds left (0 when idle). */
	remaining(): number {
		return this.isActive() ? math.max(0, this.endAt - os.clock()) : 0;
	}

	start(duration: number): void {
		this.clear();
		if (duration <= 0) {
			this.finish();
			return;
		}
		const token = ++this.token;
		this.endAt = os.clock() + duration;
		this.left.Rotation = 0;
		this.right.Rotation = -180;
		this.overlay.Visible = true;
		this.seconds.Visible = true;
		this.onChange(true);
		const first = tween(this.left, Ease.linear(duration / 2), { Rotation: -180 });
		this.tweens.push(first);
		first.Completed.Once((state) => {
			if (token !== this.token || state !== Enum.PlaybackState.Completed) return;
			this.tweens.push(tween(this.right, Ease.linear(duration / 2), { Rotation: -360 }));
		});
		this.tick(token);
	}

	/** Cancel without the finish callback order mattering (slot reset). */
	stop(): void {
		this.clear();
		this.finish();
	}

	private tick(token: number) {
		if (token !== this.token) return;
		const left = this.endAt - os.clock();
		if (left <= 0.001) {
			this.thread = undefined;
			this.clear();
			this.finish();
			return;
		}
		const whole = math.ceil(left);
		setText(this.seconds, tostring(whole));
		// Next change: when the shown number drops by one (or the end).
		this.thread = task.delay(left - (whole - 1), () => this.tick(token));
	}

	private clear() {
		this.token++;
		for (const t of this.tweens) t.Cancel();
		this.tweens = [];
		if (this.thread) task.cancel(this.thread);
		this.thread = undefined;
	}

	private finish() {
		const was = this.overlay.Visible;
		this.overlay.Visible = false;
		this.seconds.Visible = false;
		if (was) this.onChange(false);
	}
}
