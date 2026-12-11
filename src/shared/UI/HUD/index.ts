// src/shared/UI/HUD/index.ts
// Combat HUD (docs/ui/hud.md, mockup v0.17): one bottom-centre block (HP | MP side by side, Q E R F + T
// centred above them, quick slots 1-3 right of MP, effect tray left of HP), the identity block bottom-left,
// the EXP line on the screen edge and the effect cards top-right. Built once on join, updated only through
// the API below (no polling, no per-frame loops).
import { Players, UserInputService } from "@rbxts/services";
import { frame, make } from "../Builder";
import { UILog } from "../Log";
import { MenuDebug } from "../Menu/MenuDebug";
import { playSound } from "../Sounds";
import { Strings } from "../Strings";
import { Screen } from "../SystemWindow/Screen";
import { Ease, tween } from "../Theme";
import { logTextRoles, timed } from "./HudParts";
import { HudColors } from "./HudTheme";
import { Identity } from "./Identity";
import { Slot, SlotKey, SlotSize } from "./Slot";
import { StatusEffects } from "./StatusEffects";
import { Vitals } from "./Vitals";

export type { SlotKey } from "./Slot";
export { StatusEffects } from "./StatusEffects";
export type { StatusEffect } from "./StatusEffects";

/** A skill in Q E R F T. `cost` (MP) lets the client refuse an MP-short cast instantly. */
export interface HudSkill {
	readonly id: string;
	readonly name: string;
	readonly learned: boolean;
	readonly cost?: number;
}
/** A quick-slot item (potions). Count 0 locks the slot. */
export interface HudQuick {
	readonly id: string;
	readonly label: string;
	readonly count: number;
}

const SKILL_KEYS = ["Q", "E", "R", "F", "T"] as const;
const QUICK_KEYS = ["1", "2", "3"] as const;
const HOTKEYS = new Map<Enum.KeyCode, SlotKey>([
	[Enum.KeyCode.Q, "Q"],
	[Enum.KeyCode.E, "E"],
	[Enum.KeyCode.R, "R"],
	[Enum.KeyCode.F, "F"],
	[Enum.KeyCode.T, "T"],
	[Enum.KeyCode.One, "1"],
	[Enum.KeyCode.Two, "2"],
	[Enum.KeyCode.Three, "3"],
]);
/** Slot boxes in Row (spec §2.1): x, y, size. Skills end at y 157 (above the bars), quick slots at 183. */
const LAYOUT: Record<SlotKey, [number, number, SlotSize]> = {
	Q: [503, 109, 48],
	E: [557, 109, 48],
	R: [611, 109, 48],
	F: [665, 109, 48],
	T: [719, 98, 59],
	"1": [867, 144, 39],
	"2": [912, 144, 39],
	"3": [957, 144, 39],
};
/** Effect tray (spec §4.2): right edge 413 (.7em left of the HP bar), bottom 183, width 175 = 4 chips a row. */
const TRAY_RIGHT = 413;
const TRAY_BOTTOM = 183;
const TRAY_W = 175;
/** Bottom strip holding Row + Exp: tall enough for several tray rows above the 200 px row (no clipping when dimmed). */
const STRIP_H = 420;
const DIM_ROW = 0.75;
const DIM_CARDS = 0.45;
const DIM_TIME = 0.3;

interface Parts {
	readonly gui: ScreenGui;
	readonly root: Frame;
	readonly strip: Frame;
	readonly dimGroup: CanvasGroup;
	readonly row: Frame;
	readonly exp: Frame;
	/** Row, Exp and Identity: plain Frames, moved into dimGroup while dimmed. */
	readonly dimmable: readonly Frame[];
	readonly vitals: Vitals;
	readonly identity: Identity;
	readonly slots: Map<SlotKey, Slot>;
}

let parts: Parts | undefined;
let buildMs = 0;
let dimmed = false;
let dimToken = 0;
let mp = 0;
const skills: (HudSkill | undefined)[] = [];
const activated = new Instance("BindableEvent");

/** First letters of the first two words, upper case ("Rending Strike" → "RS"). */
const abbreviate = (name: string) =>
	name
		.split(" ")
		.filter((w) => w !== "")
		.map((w) => w.sub(1, 1))
		.join("")
		.sub(1, 2)
		.upper();

function build(): Parts {
	const t0 = os.clock();
	const gui = make("ScreenGui", {
		Name: "HUD",
		DisplayOrder: 40,
		IgnoreGuiInset: false,
		ResetOnSpawn: false,
		ZIndexBehavior: Enum.ZIndexBehavior.Sibling,
		Enabled: false,
	});
	const uiScale = make("UIScale", {});
	const root = frame({ Name: "Root", Size: UDim2.fromScale(1, 1), Parent: gui }, [uiScale]);
	Screen.attachScaled(root, uiScale);

	const stripProps = { AnchorPoint: new Vector2(0, 1), Position: UDim2.fromScale(0, 1), Size: new UDim2(1, 0, 0, STRIP_H) };
	const strip = frame({ Name: "Bottom", ...stripProps, Parent: root });
	// Only used while dimmed: Row, Exp and Identity move into it for the fade, then back (spec §5.4).
	const dimGroup = make("CanvasGroup", { Name: "Dimmed", BackgroundTransparency: 1, BorderSizePixel: 0, Visible: false, ...stripProps, Parent: root });
	const row = frame({ Name: "Row", AnchorPoint: new Vector2(0.5, 1), Position: UDim2.fromScale(0.5, 1), Size: UDim2.fromOffset(1280, 200), Parent: strip });
	const exp = make("Frame", {
		Name: "Exp",
		AnchorPoint: new Vector2(0, 1),
		Position: UDim2.fromScale(0, 1),
		Size: new UDim2(1, 0, 0, 3),
		BackgroundColor3: HudColors.ExpTrack,
		BackgroundTransparency: 0.88,
		BorderSizePixel: 0,
		Parent: strip,
	});
	// Newest chip (first) at the bottom-right, nearest the HP bar; later rows stack upward (mockup row-reverse + wrap-reverse).
	const trayProps = { AnchorPoint: new Vector2(1, 1), Position: UDim2.fromOffset(TRAY_RIGHT, TRAY_BOTTOM), Size: UDim2.fromOffset(TRAY_W, 0) };
	const tray = frame({ Name: "Tray", ...trayProps, AutomaticSize: Enum.AutomaticSize.Y, Parent: row }, [
		make("UIGridLayout", {
			CellSize: UDim2.fromOffset(32, 47),
			CellPadding: UDim2.fromOffset(6, 6),
			FillDirection: Enum.FillDirection.Horizontal,
			StartCorner: Enum.StartCorner.BottomRight,
			HorizontalAlignment: Enum.HorizontalAlignment.Right,
			VerticalAlignment: Enum.VerticalAlignment.Bottom,
			SortOrder: Enum.SortOrder.LayoutOrder,
		}),
	]);
	const cards = frame({ Name: "Cards", AnchorPoint: new Vector2(1, 0), Position: new UDim2(1, -22, 0, 14), Size: UDim2.fromOffset(291, 0), AutomaticSize: Enum.AutomaticSize.Y, Parent: root }, [
		make("UIListLayout", { FillDirection: Enum.FillDirection.Vertical, Padding: new UDim(0, 8), SortOrder: Enum.SortOrder.LayoutOrder }),
	]);
	StatusEffects.mount(tray, cards);

	const vitals = new Vitals(row, exp);
	const identity = new Identity(strip);
	const slots = new Map<SlotKey, Slot>();
	const keyText = (k: SlotKey) => {
		const i = SKILL_KEYS.indexOf(k as (typeof SKILL_KEYS)[number]);
		return i >= 0 ? Strings.HUD.skillKeys[i] : Strings.HUD.quickKeys[QUICK_KEYS.indexOf(k as (typeof QUICK_KEYS)[number])];
	};
	for (const [k, [x, y, size]] of pairs(LAYOUT)) {
		const quick = QUICK_KEYS.includes(k as (typeof QUICK_KEYS)[number]);
		const s = new Slot(row, k, size, x, y, keyText(k), quick, () => !dimmed, activate);
		slots.set(k, s);
		MenuDebug.box(`slot ${k}`, s.button, row, [x, y, size, size]);
	}
	MenuDebug.box("tray (bottom-right at 413, 183, width 175)", tray, row);
	MenuDebug.box("cards column", cards, root);

	UserInputService.InputBegan.Connect((input, processed) => {
		if (processed || dimmed || !gui.Enabled) return;
		const k = HOTKEYS.get(input.KeyCode);
		if (k) activate(k);
	});
	Screen.onDimChanged((on) => HUD.setDimmed(on));

	gui.Parent = Players.LocalPlayer.WaitForChild("PlayerGui");
	buildMs = (os.clock() - t0) * 1000;
	UILog.debug(`[HUD] built in ${string.format("%.2f", buildMs)} ms`);
	return { gui, root, strip, dimGroup, row, exp, dimmable: [row, exp, identity.frame], vitals, identity, slots };
}

const get = () => {
	if (!parts) parts = build();
	return parts;
};
const isQuick = (k: SlotKey) => QUICK_KEYS.includes(k as (typeof QUICK_KEYS)[number]);

/** Click or hotkey: client pre-check (locked, cooling, MP short → red flash + decline), else fire onSlotActivated. */
function activate(k: SlotKey): void {
	if (dimmed) return;
	const s = get().slots.get(k);
	if (!s) return;
	const skill = isQuick(k) ? undefined : skills[SKILL_KEYS.indexOf(k as (typeof SKILL_KEYS)[number])];
	const short = skill?.cost !== undefined && mp < skill.cost;
	if (s.isLocked() || s.cooldown.isActive() || short) {
		UILog.debug(`[HUD] slot ${k} refused: ${s.isLocked() ? "locked" : s.cooldown.isActive() ? "cooldown" : "not enough MP"}`);
		HUD.flashNo(k);
		return;
	}
	activated.Fire(k);
}

export const HUD = {
	/** Build on join (hidden until shown). */
	init: () => void get(),
	setVisible(on: boolean) {
		get().gui.Enabled = on;
	},
	setVitals(hp: number, hpMax: number, mpNow: number, mpMax: number) {
		mp = mpNow;
		timed("setVitals", () => get().vitals.setVitals(hp, hpMax, mpNow, mpMax));
	},
	setLevel(level: number, title: string) {
		timed("setLevel", () => get().identity.setLevel(level, title));
	},
	/** EXP line on the screen edge + "EXP xx.x%" in the identity block. */
	setExp(exp: number, expMax: number) {
		const f = expMax > 0 ? math.clamp(exp / expMax, 0, 1) : 0;
		timed("setExp", () => {
			get().vitals.setExp(f);
			get().identity.setExp(f);
		});
	},
	/** 5 entries, Q E R F T. */
	setSkills(list: (HudSkill | undefined)[]) {
		timed("setSkills", () => {
			SKILL_KEYS.forEach((k, i) => {
				const skill = list[i];
				skills[i] = skill;
				const name = k === "T" ? Strings.HUD.ultimate : skill ? abbreviate(skill.name) : undefined;
				get().slots.get(k)!.setContent(name, undefined, !skill || !skill.learned);
			});
		});
	},
	/** 3 entries, quick slots 1-3. */
	setQuick(list: (HudQuick | undefined)[]) {
		timed("setQuick", () => {
			QUICK_KEYS.forEach((k, i) => {
				const q = list[i];
				get().slots.get(k)!.setContent(q?.label, q?.count, !q || q.count <= 0);
			});
		});
	},
	/** Start a cooldown. Quick slots share one: any of "1".."3" starts all three. */
	startCooldown(k: SlotKey, seconds: number) {
		const keys: readonly SlotKey[] = isQuick(k) ? QUICK_KEYS : [k];
		for (const key of keys) get().slots.get(key)!.cooldown.start(seconds);
	},
	/** Red "can't" flash + the System decline sound (client pre-check or a server refusal). */
	flashNo(k: SlotKey) {
		get().slots.get(k)?.flashNo();
		playSound("decline");
	},
	onSlotActivated: activated.Event as RBXScriptSignal<(slot: SlotKey) => void>,
	/** Any System window or menu open: block to 25 %, cards to 55 %, no clicks or hotkeys. */
	setDimmed(on: boolean) {
		if (on === dimmed) return;
		dimmed = on;
		const p = get();
		const token = ++dimToken;
		StatusEffects.setCardRest(on ? DIM_CARDS : 0);
		if (on) {
			if (!p.dimGroup.Visible) {
				p.dimGroup.GroupTransparency = 0;
				p.dimGroup.Visible = true;
				for (const f of p.dimmable) f.Parent = p.dimGroup;
			}
			tween(p.dimGroup, Ease.quadOut(DIM_TIME), { GroupTransparency: DIM_ROW });
			return;
		}
		tween(p.dimGroup, Ease.quadOut(DIM_TIME), { GroupTransparency: 0 }).Completed.Once((state) => {
			if (token !== dimToken || state !== Enum.PlaybackState.Completed) return;
			for (const f of p.dimmable) f.Parent = p.strip;
			p.dimGroup.Visible = false;
		});
	},
	isDimmed: () => dimmed,
	/** /sysui debug: build time and the HUD's layout against spec §2 (per-update costs follow while on). */
	logDebug() {
		const p = get();
		print(`[HUD] build ${string.format("%.2f", buildMs)} ms · visible ${p.gui.Enabled} · dimmed ${dimmed} · effects ${StatusEffects.count()}`);
		MenuDebug.print("HUD", p.root, p.row, Screen.scale());
		logTextRoles(Screen.scale());
	},
};
