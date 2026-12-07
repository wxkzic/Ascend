// src/shared/UI/Menu/MenuView.ts
// The menu shell: System window frame + header (title, tabs, close) + two-column body.
// Built once per menu window; open / close / fold / restore reuse it. Spec: docs/ui/status.md section 2.
import { Assets } from "../Assets";
import { frame, make, sliceImage } from "../Builder";
import { UILog } from "../Log";
import { playSound } from "../Sounds";
import { Colors, Ease, TextRoles, Time, tween } from "../Theme";
import { Screen } from "../SystemWindow/Screen";
import { boxBacking, centredIcon, cursorOver, TitleBox, titleBox } from "../SystemWindow/Text";
import { WindowFrame } from "../SystemWindow/WindowFrame";
import { MenuDebug } from "./MenuDebug";
import { menuText, MenuText } from "./Parts";

const PAD_TOP = 19;
const PAD_SIDE = 26;
const PAD_BOTTOM = 21;
const HEADER_H = 48;
const HEADER_GAP = 16;
export const MENU_BODY_H = 429;
const COLUMN_GAP = 22;
export const SIDE_W = 264;

export interface MenuTab {
	readonly id: string;
	readonly label: string;
}

export interface MenuSpec {
	/** Log prefix and instance name, e.g. "Status". */
	readonly name: string;
	/** Header title (shown uppercase, tracked). */
	readonly title: string;
	/** Main column width (Status 672). */
	readonly mainWidth: number;
	/** Tabs right of the title (Equipment / Inventory). None for Status. */
	readonly tabs?: readonly MenuTab[];
}

interface TabParts {
	readonly button: TextButton;
	readonly text: MenuText;
	readonly stroke: UIStroke;
	readonly on: ImageLabel;
}

export class MenuView {
	readonly frame: WindowFrame;
	/** Main column (mainWidth × 429) and side column (264 × 429, scrolls). */
	readonly main: Frame;
	readonly side: ScrollingFrame;
	readonly panel: Vector2;
	/** Close button clicked. */
	onCloseClicked?: () => void;
	/** A tab clicked (not the selected one). */
	onTab?: (id: string) => void;
	private readonly title: TitleBox;
	private readonly tabs = new Map<string, TabParts>();
	private selectedTab?: string;
	private opens = 0;
	private loggedDebug = false;

	constructor(readonly spec: MenuSpec) {
		const pw = PAD_SIDE * 2 + spec.mainWidth + COLUMN_GAP + SIDE_W;
		const ph = PAD_TOP + HEADER_H + HEADER_GAP + MENU_BODY_H + PAD_BOTTOM;
		this.panel = new Vector2(pw, ph);
		this.frame = new WindowFrame(`Menu_${spec.name}`, pw);
		this.frame.setPanelHeight(ph);
		if (this.frame.panelSize().Y !== ph)
			UILog.warn(`[${spec.name}] panel clamped to ${this.frame.panelSize().Y} (wanted ${ph}): screen too short`);
		// Menus sit below System notifications.
		this.frame.parts.root.ZIndex = 0;

		const inner = frame({
			Name: "Inner",
			Position: UDim2.fromOffset(PAD_SIDE, PAD_TOP),
			Size: UDim2.fromOffset(pw - PAD_SIDE * 2, ph - PAD_TOP - PAD_BOTTOM),
			Parent: this.frame.content,
		});
		const header = frame({ Name: "Header", Size: new UDim2(1, 0, 0, HEADER_H), Parent: inner });
		this.title = titleBox({ minWidth: 170, height: HEADER_H, role: TextRoles.MenuTitle });
		this.title.box.Parent = header;
		this.title.set(spec.title);
		this.frame.glitch.onGlitch = (active) => this.title.setFringe(active ? 2 : 1);
		this.buildClose(header);
		if (spec.tabs) this.buildTabs(header, spec.tabs);

		const body = frame({
			Name: "Body",
			Position: UDim2.fromOffset(0, HEADER_H + HEADER_GAP),
			Size: new UDim2(1, 0, 0, MENU_BODY_H),
			Parent: inner,
		});
		this.main = frame({ Name: "Main", Size: UDim2.fromOffset(spec.mainWidth, MENU_BODY_H), Parent: body });
		this.side = make("ScrollingFrame", {
			Name: "Side",
			Position: UDim2.fromOffset(spec.mainWidth + COLUMN_GAP, 0),
			Size: UDim2.fromOffset(SIDE_W, MENU_BODY_H),
			BackgroundTransparency: 1,
			BorderSizePixel: 0,
			CanvasSize: UDim2.fromScale(0, 0),
			AutomaticCanvasSize: Enum.AutomaticSize.Y,
			ScrollingDirection: Enum.ScrollingDirection.Y,
			ScrollBarThickness: 4,
			ScrollBarImageColor3: Colors.GlowCyan,
			ScrollBarImageTransparency: 0.6,
			Parent: body,
		});
		make("UIPadding", {
			PaddingTop: new UDim(0, 2),
			PaddingBottom: new UDim(0, 2),
			PaddingLeft: new UDim(0, 2),
			PaddingRight: new UDim(0, 2),
			Parent: this.side,
		});
		make("UIListLayout", { Padding: new UDim(0, 10), SortOrder: Enum.SortOrder.LayoutOrder, Parent: this.side });

		MenuDebug.box("panel", this.frame.content, this.frame.content, [0, 0, pw, ph]);
		MenuDebug.box("header", header, this.frame.content, [PAD_SIDE, PAD_TOP, pw - PAD_SIDE * 2, HEADER_H]);
		MenuDebug.box("main column", this.main, inner, [0, HEADER_H + HEADER_GAP, spec.mainWidth, MENU_BODY_H]);
		MenuDebug.box("side column", this.side, this.main, [spec.mainWidth + COLUMN_GAP, 0, SIDE_W, MENU_BODY_H]);
	}

	private buildClose(header: Frame) {
		const button = make("TextButton", {
			Name: "Close",
			AnchorPoint: new Vector2(1, 0),
			Position: new UDim2(1, 0, 0, 6),
			Size: UDim2.fromOffset(36, 36),
			BackgroundTransparency: 1,
			AutoButtonColor: false,
			Text: "",
			Parent: header,
		});
		MenuDebug.image("close.Box", boxBacking(button), Assets.Shared.Box);
		const hover = boxBacking(button, Assets.Shared.BoxHover);
		hover.ImageTransparency = 1;
		MenuDebug.image("close.Icon", centredIcon(Assets.Menu.IconClose, 24, button), Assets.Menu.IconClose);
		button.MouseEnter.Connect(() => {
			tween(hover, Ease.out(Time.hover), { ImageTransparency: 0 });
			playSound("hover");
		});
		button.MouseLeave.Connect(() => tween(hover, Ease.out(Time.hover), { ImageTransparency: 1 }));
		button.Activated.Connect(() => this.onCloseClicked?.());
	}

	private buildTabs(header: Frame, list: readonly MenuTab[]) {
		const row = frame({
			Name: "Tabs",
			AnchorPoint: new Vector2(1, 0.5),
			Position: new UDim2(1, -(36 + 11), 0.5, 0),
			Size: UDim2.fromOffset(0, 36),
			AutomaticSize: Enum.AutomaticSize.X,
			Parent: header,
		});
		make("UIListLayout", {
			FillDirection: Enum.FillDirection.Horizontal,
			HorizontalAlignment: Enum.HorizontalAlignment.Right,
			VerticalAlignment: Enum.VerticalAlignment.Center,
			Padding: new UDim(0, 8),
			SortOrder: Enum.SortOrder.LayoutOrder,
			Parent: row,
		});
		list.forEach((tab, i) => {
			const button = make("TextButton", {
				Name: `Tab_${tab.id}`,
				BackgroundTransparency: 1,
				AutoButtonColor: false,
				Text: "",
				Size: UDim2.fromOffset(0, 36),
				AutomaticSize: Enum.AutomaticSize.X,
				LayoutOrder: i,
				Parent: row,
			});
			make("UIPadding", {
				PaddingLeft: new UDim(0, 11),
				PaddingRight: new UDim(0, 11),
				PaddingTop: new UDim(0, 6),
				PaddingBottom: new UDim(0, 6),
				Parent: button,
			});
			const stroke = make("UIStroke", {
				ApplyStrokeMode: Enum.ApplyStrokeMode.Border,
				Color: Colors.Line,
				Thickness: 1,
				Transparency: 0.7,
				Parent: button,
			});
			const pad = Assets.Menu.TabOn.pad ?? 16;
			// Padding shrinks the child area: grow the backing by the padding too.
			const on = sliceImage(Assets.Menu.TabOn, {
				Name: "TabOn",
				Position: UDim2.fromOffset(-pad - 11, -pad - 6),
				Size: new UDim2(1, (pad + 11) * 2, 1, (pad + 6) * 2),
				ZIndex: 0,
				Visible: false,
				Parent: button,
			});
			const text = menuText(TextRoles.Tab, {
				Size: UDim2.fromOffset(0, 24),
				AutomaticSize: Enum.AutomaticSize.X,
				TextColor3: Colors.TabText,
				Parent: button,
			});
			text.setPlain(tab.label.upper());
			const parts: TabParts = { button, text, stroke, on };
			this.tabs.set(tab.id, parts);
			button.MouseEnter.Connect(() => {
				if (tab.id !== this.selectedTab) stroke.Transparency = 0.3;
			});
			button.MouseLeave.Connect(() => {
				if (tab.id !== this.selectedTab) stroke.Transparency = 0.7;
			});
			button.Activated.Connect(() => {
				if (tab.id !== this.selectedTab) this.onTab?.(tab.id);
			});
		});
	}

	/** Show a tab as selected: Menu_TabOn behind, white text, no stroke. */
	setTab(id: string): void {
		this.selectedTab = id;
		for (const [tabId, t] of this.tabs) {
			const on = tabId === id;
			t.on.Visible = on;
			t.stroke.Enabled = !on;
			t.stroke.Transparency = !on && cursorOver(t.button) ? 0.3 : 0.7;
			t.text.label.TextColor3 = on ? Colors.White : Colors.TabText;
		}
	}

	/** Open motion. `restore` = coming back after a notification (same state, no new log line). */
	open(restore = false): void {
		const name = this.spec.name;
		if (restore) UILog.debug(`[${name}] restore`);
		else {
			this.opens++;
			print(`[${name}] open ${this.panel.X} × ${this.panel.Y} (${this.opens === 1 ? "build" : "reuse"})`);
		}
		Screen.setDim(true, "menu");
		playSound("open");
		this.frame.open(() => this.logDebug());
	}

	/** Fold away under a notification: close motion, state kept. */
	fold(): void {
		UILog.debug(`[${this.spec.name}] fold`);
		this.frame.close(() => {});
	}

	/** Close motion; `onDone` after 0.33 s. */
	close(onDone: () => void): void {
		print(`[${this.spec.name}] close`);
		Screen.setDim(false, "menu");
		task.delay(0.07, () => playSound("close"));
		this.frame.close(onDone);
	}

	private logDebug() {
		if (this.loggedDebug || !UILog.isDebug()) return;
		this.loggedDebug = true;
		// Wait for the split + flicker to settle so the boxes are final.
		task.delay(0.15, () =>
			MenuDebug.print(this.spec.name, this.frame.parts.root, this.frame.content, Screen.scale()),
		);
	}
}
