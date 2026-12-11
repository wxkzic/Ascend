// src/shared/UI/HUD/Slot.ts
// One skill / ultimate / quick slot (docs/ui/hud.md §4.1): ImageButton sized to the slot box, art drawn
// over it grown by pad 14, then cooldown, name, seconds, key, count, hover and "no" overlays.
import { Assets, UIImage } from "../Assets";
import { fixedImage, make, uri } from "../Builder";
import { Effects } from "../Effects";
import { Ease, tween } from "../Theme";
import { MenuDebug } from "../Menu/MenuDebug";
import { Cooldown } from "./Cooldown";
import { hudText, setText, stackT, withTracking } from "./HudParts";
import { HudColors, HudText } from "./HudTheme";

export type SlotKey = "Q" | "E" | "R" | "F" | "T" | "1" | "2" | "3";
export type SlotSize = 39 | 48 | 59;

const H = Assets.HUD;
const ART: Record<SlotSize, { idle: UIImage; hover: UIImage; no: UIImage; lock: UIImage }> = {
	39: { idle: H.Slot39, hover: H.Slot39Hover, no: H.Slot39No, lock: H.Slot39Lock },
	48: { idle: H.Slot48, hover: H.Slot48Hover, no: H.Slot48No, lock: H.Slot48Lock },
	59: { idle: H.Slot59, hover: H.Slot59Hover, no: H.Slot59No, lock: H.Slot59Lock },
};
const LOCK_T = 0.5;
const NAME_T = 0.1;
const KEY_T = 0.35;
const HOVER_TIME = 0.15;
/** Mockup `nope` 0.45 s, peak at 30 %. */
const NO_IN = 0.135;
const NO_OUT = 0.315;
const NO_STATIC = 0.3;

/** Slot line (the mockup's 1 px border): .ky / .ct2 are placed from the padding box inside it. */
const BORDER = 1;
/** .ky: right .3em, bottom .15em of its own 8.12 px font → 3.44 / 2.22 from the slot's outer edge. */
const KEY_RIGHT = BORDER + 0.3 * 8.12;
const KEY_BOTTOM = BORDER + 0.15 * 8.12;
/** .ct2: left .3em, top .1em of its own 8.4 px font → 3.52 / 1.84 from the outer edge. */
const COUNT_LEFT = BORDER + 0.3 * 8.4;
const COUNT_TOP = BORDER + 0.1 * 8.4;

/** Z order inside a slot, back to front (spec §4.1). */
const Z = { base: 1, cooldown: 2, name: 3, seconds: 4, key: 5, count: 6, hover: 7, no: 8 };

export class Slot {
	readonly button: ImageButton;
	readonly cooldown: Cooldown;
	private readonly base: ImageLabel;
	private readonly hover: ImageLabel;
	private readonly no: ImageLabel;
	private readonly name: TextLabel;
	private readonly key: TextLabel;
	private readonly count?: TextLabel;
	private readonly art: { idle: UIImage; hover: UIImage; no: UIImage; lock: UIImage };
	private locked = true;
	private noTween?: Tween;
	private noThread?: thread;

	constructor(
		parent: Frame,
		readonly slot: SlotKey,
		size: SlotSize,
		x: number,
		y: number,
		keyText: string,
		withCount: boolean,
		canHover: () => boolean,
		onActivate: (slot: SlotKey) => void,
	) {
		this.art = ART[size];
		const pad = this.art.idle.pad ?? 0;
		this.button = make("ImageButton", {
			Name: `Slot${slot}`,
			AutoButtonColor: false,
			BackgroundTransparency: 1,
			BorderSizePixel: 0,
			Image: "",
			Position: UDim2.fromOffset(x, y),
			Size: UDim2.fromOffset(size, size),
			Parent: parent,
		});
		const overlay = (a: UIImage, z: number, t: number) =>
			fixedImage(a, { Position: UDim2.fromOffset(-pad, -pad), ImageTransparency: t, ZIndex: z, Parent: this.button });
		this.base = overlay(this.art.lock, Z.base, LOCK_T);
		this.base.Name = "Base";
		this.hover = overlay(this.art.hover, Z.hover, 1);
		this.hover.Name = "Hover";
		this.no = overlay(this.art.no, Z.no, 1);
		this.no.Name = "No";

		this.cooldown = new Cooldown(this.button, Z.cooldown, (cooling) => (this.name.Visible = !cooling));
		this.name = hudText(HudText.SlotName, {
			Name: "Name",
			Size: UDim2.fromScale(1, 1),
			TextColor3: HudColors.SlotText,
			ZIndex: Z.name,
			Parent: this.button,
		});
		this.key = hudText(HudText.Key, {
			Name: "Key",
			AnchorPoint: new Vector2(1, 1),
			Position: new UDim2(1, -KEY_RIGHT, 1, -KEY_BOTTOM),
			Size: UDim2.fromOffset(size - KEY_RIGHT * 2, HudText.Key.box),
			TextXAlignment: Enum.TextXAlignment.Right,
			TextColor3: HudColors.SlotText,
			Text: keyText,
			ZIndex: Z.key,
			Parent: this.button,
		});
		if (withCount)
			this.count = hudText(HudText.Count, {
				Name: "Count",
				Position: UDim2.fromOffset(COUNT_LEFT, COUNT_TOP),
				Size: UDim2.fromOffset(size - COUNT_LEFT * 2, HudText.Count.box),
				TextXAlignment: Enum.TextXAlignment.Left,
				TextColor3: HudColors.SlotText,
				ZIndex: Z.count,
				Parent: this.button,
			});

		// /sysui debug: text boxes = the mockup's CSS boxes, drawn `raise` higher (HudTheme).
		if (slot === "Q" || slot === "T" || slot === "1") {
			const k = HudText.Key;
			MenuDebug.box(`slot ${slot} key (raised ${string.format("%.2f", k.raise)})`, this.key, this.button, [
				KEY_RIGHT,
				size - KEY_BOTTOM - k.box - k.raise,
				size - KEY_RIGHT * 2,
				k.box,
			]);
			MenuDebug.box(`slot ${slot} name`, this.name, this.button, [0, -HudText.SlotName.raise, size, size]);
			const c = HudText.Count;
			if (this.count)
				MenuDebug.box(`slot ${slot} count`, this.count, this.button, [COUNT_LEFT, COUNT_TOP - c.raise, size - COUNT_LEFT * 2, c.box]);
		}

		this.button.MouseEnter.Connect(() => {
			if (!this.locked && canHover()) tween(this.hover, Ease.quadOut(HOVER_TIME), { ImageTransparency: 0 });
		});
		this.button.MouseLeave.Connect(() => tween(this.hover, Ease.quadOut(HOVER_TIME), { ImageTransparency: 1 }));
		this.button.Activated.Connect(() => onActivate(slot));
		this.setContent(undefined, undefined, true);
	}

	isLocked(): boolean {
		return this.locked;
	}

	/** Name (undefined = none), count (quick slots) and locked state. Locked: Lock art at 0.5, texts at 0.5 on top. */
	setContent(name: string | undefined, count: number | undefined, locked: boolean): void {
		this.locked = locked;
		const art = locked ? this.art.lock : this.art.idle;
		this.base.Image = uri(art);
		this.base.ImageTransparency = locked ? LOCK_T : 0;
		const extra = locked ? LOCK_T : 0;
		setText(this.name, name !== undefined ? withTracking(HudText.SlotName, name) : "");
		this.name.TextTransparency = stackT(NAME_T, extra);
		this.key.TextTransparency = stackT(KEY_T, extra);
		if (this.count) {
			setText(this.count, count !== undefined ? tostring(count) : "");
			this.count.TextTransparency = stackT(0, extra);
		}
		if (locked) this.hover.ImageTransparency = 1;
	}

	/** Red "can't" flash: 0.135 s in, 0.315 s out (Effects Off: shown for 0.3 s). */
	flashNo(): void {
		this.noTween?.Cancel();
		if (this.noThread) task.cancel(this.noThread);
		this.noThread = undefined;
		if (Effects.get() === "Off") {
			this.no.ImageTransparency = 0;
			this.noThread = task.delay(NO_STATIC, () => {
				this.noThread = undefined;
				this.no.ImageTransparency = 1;
			});
			return;
		}
		this.no.ImageTransparency = 1;
		const inTween = tween(this.no, Ease.quadOut(NO_IN), { ImageTransparency: 0 });
		this.noTween = inTween;
		inTween.Completed.Once((state) => {
			if (state !== Enum.PlaybackState.Completed || this.noTween !== inTween) return;
			this.noTween = tween(this.no, Ease.quadIn(NO_OUT), { ImageTransparency: 1 });
		});
	}
}
