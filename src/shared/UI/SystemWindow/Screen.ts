// src/shared/UI/SystemWindow/Screen.ts
// The System ScreenGui: one UIScale root, world dim, penalty vignette and the queue badge.
import { GuiService, Lighting, Players, Workspace } from "@rbxts/services";
import { Assets } from "../Assets";
import { frame, make, sliceImage } from "../Builder";
import { fill, Strings } from "../Strings";
import { Colors, Ease, TextRoles, Time, tween } from "../Theme";
import { raiseText } from "./Text";
import { UILog } from "../Log";

const DESIGN_W = 1280;
const DESIGN_H = 720;
const MIN_SCALE = 0.75;

export interface ScreenParts {
	readonly gui: ScreenGui;
	/** Full-screen frame in design px (sized 1/scale, scaled by the one UIScale). */
	readonly root: Frame;
	readonly uiScale: UIScale;
	readonly badge: Frame;
	readonly badgeText: TextLabel;
	readonly vignette: ImageLabel;
	readonly blur: BlurEffect;
	readonly dim: ColorCorrectionEffect;
}

let parts: ScreenParts | undefined;
let scale = 1;
let dimmed = false;
/** Who wants the world dimmed (notification, menu). Dim stays on while any owner holds it. */
const dimOwners = new Set<string>();
/** Other guis on the same UIScale rule (the HUD): root frame + its UIScale. */
const scaledRoots: [Frame, UIScale][] = [];
/** Called when the world dim turns on / off (any System window or menu open). */
const dimListeners = new Set<(on: boolean) => void>();

function updateScale(p: ScreenParts) {
	const camera = Workspace.CurrentCamera;
	const view = camera ? camera.ViewportSize : new Vector2(DESIGN_W, DESIGN_H);
	// Fit the 1280×720 design inside the screen; floor keeps text readable in tiny windows.
	scale = math.max(MIN_SCALE, math.min(view.X / DESIGN_W, view.Y / DESIGN_H));
	p.uiScale.Scale = scale;
	p.root.Size = UDim2.fromScale(1 / scale, 1 / scale);
	for (const [root, uiScale] of scaledRoots) applyScale(root, uiScale);
}

function applyScale(root: Frame, uiScale: UIScale) {
	uiScale.Scale = scale;
	root.Size = UDim2.fromScale(1 / scale, 1 / scale);
}

function build(): ScreenParts {
	const playerGui = Players.LocalPlayer.WaitForChild("PlayerGui") as PlayerGui;
	const gui = make("ScreenGui", {
		Name: "SystemUI",
		IgnoreGuiInset: false,
		DisplayOrder: 50,
		ZIndexBehavior: Enum.ZIndexBehavior.Sibling,
		ResetOnSpawn: false,
	});
	const uiScale = make("UIScale", {});
	const root = frame({ Name: "Root", Size: UDim2.fromScale(1, 1) }, [uiScale]);
	root.Parent = gui;

	const badgeText = make("TextLabel", {
		BackgroundTransparency: 1,
		AutomaticSize: Enum.AutomaticSize.XY,
		FontFace: TextRoles.Badge.font,
		TextSize: TextRoles.Badge.size,
		TextColor3: Colors.Readout,
		Text: "",
	});
	raiseText(badgeText);
	const badge = make(
		"Frame",
		{
			Name: "QueueBadge",
			AnchorPoint: new Vector2(1, 1),
			Position: new UDim2(1, -14, 1, -12),
			AutomaticSize: Enum.AutomaticSize.XY,
			BackgroundColor3: new Color3(0, 0, 0),
			BackgroundTransparency: 0.45,
			BorderSizePixel: 0,
			Visible: false,
			ZIndex: 20,
		},
		[
			make("UIStroke", { Color: Colors.Line, Transparency: 0.6, Thickness: 1 }),
			make("UIPadding", {
				PaddingTop: new UDim(0, 4),
				PaddingBottom: new UDim(0, 4),
				PaddingLeft: new UDim(0, 10),
				PaddingRight: new UDim(0, 10),
			}),
			badgeText,
		],
	);
	badge.Parent = root;

	// Penalty vignette: its own gui above everything, full screen including the top bar.
	const penaltyGui = make("ScreenGui", {
		Name: "SystemPenalty",
		IgnoreGuiInset: true,
		DisplayOrder: 1000,
		ResetOnSpawn: false,
		ScreenInsets: Enum.ScreenInsets.None,
	});
	const vignette = sliceImage(Assets.Notification.PenaltyVignette, {
		Size: UDim2.fromScale(1, 1),
		ImageTransparency: 1,
		Parent: penaltyGui,
	});

	const blur = make("BlurEffect", { Name: "SystemBlur", Size: 0, Parent: Lighting });
	const dim = make("ColorCorrectionEffect", { Name: "SystemDim", Brightness: 0, Parent: Lighting });

	penaltyGui.Parent = playerGui;
	gui.Parent = playerGui;

	const p: ScreenParts = { gui, root, uiScale, badge, badgeText, vignette, blur, dim };
	let cameraConn: RBXScriptConnection | undefined;
	const bindCamera = () => {
		cameraConn?.Disconnect();
		const camera = Workspace.CurrentCamera;
		if (camera) cameraConn = camera.GetPropertyChangedSignal("ViewportSize").Connect(() => updateScale(p));
		updateScale(p);
	};
	Workspace.GetPropertyChangedSignal("CurrentCamera").Connect(bindCamera);
	bindCamera();
	return p;
}

export const Screen = {
	get(): ScreenParts {
		if (!parts) parts = build();
		return parts;
	},
	scale: () => scale,
	/** Safe-area size in design px. */
	safeSize(): Vector2 {
		const abs = Screen.get().gui.AbsoluteSize;
		return new Vector2(abs.X / scale, abs.Y / scale);
	},
	/**
	 * Design px to move a window up so it is centred on the whole screen instead of the area below
	 * the top bar (this gui respects the inset). Capped so the window's visible top (`visibleTop` px
	 * below its box) never goes under the top bar.
	 */
	centreShift(windowH: number, visibleTop: number): number {
		const [topLeft, bottomRight] = GuiService.GetGuiInset();
		const shift = (topLeft.Y - bottomRight.Y) / 2 / scale;
		const room = (Screen.safeSize().Y - windowH) / 2 + visibleTop;
		return math.clamp(shift, 0, math.max(room, 0));
	},
	/** Keep another gui's root (sized 1/scale) and UIScale on the same scale rule as the System UI. */
	attachScaled(root: Frame, uiScale: UIScale) {
		Screen.get();
		scaledRoots.push([root, uiScale]);
		applyScale(root, uiScale);
	},
	/** Listen for the world dim turning on / off: true while any System window or menu is open. */
	onDimChanged(fn: (on: boolean) => void): () => void {
		dimListeners.add(fn);
		return () => dimListeners.delete(fn);
	},
	isDimmed: () => dimmed,
	/** World dim (blur + darken). `owner` lets a notification and a menu hold it independently. */
	setDim(on: boolean, owner = "notification") {
		if (on) dimOwners.add(owner);
		else dimOwners.delete(owner);
		on = dimOwners.size() > 0;
		if (on === dimmed) return;
		dimmed = on;
		const p = Screen.get();
		tween(p.blur, Ease.quadOut(Time.worldDim), { Size: on ? 10 : 0 });
		tween(p.dim, Ease.quadOut(Time.worldDim), { Brightness: on ? -0.15 : 0 });
		for (const fn of dimListeners) task.spawn(fn, on);
	},
	setBadge(waiting: number) {
		const p = Screen.get();
		p.badge.Visible = waiting > 0;
		p.badgeText.Text = fill(Strings.Common.queued, { n: waiting });
		UILog.debug(`badge ${waiting}`);
	},
	/** Red edge flash: transparency 1 → 0 → 0.7 → 0.15 → 1 at 0, 12, 35, 50, 100 %. */
	penaltyFlash() {
		const v = Screen.get().vignette;
		const d = Time.penaltyFlash;
		const keys: [number, number][] = [
			[0.12, 0],
			[0.35, 0.7],
			[0.5, 0.15],
			[1, 1],
		];
		v.ImageTransparency = 1;
		let prev = 0;
		const step = (i: number) => {
			if (i >= keys.size()) return;
			const [at, value] = keys[i];
			const tw = tween(v, Ease.linear((at - prev) * d), { ImageTransparency: value });
			prev = at;
			tw.Completed.Once(() => step(i + 1));
		};
		step(0);
		UILog.debug("penalty flash");
	},
};
