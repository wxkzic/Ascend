// src/shared/UI/SystemWindow/NotifyView.ts
// The notification window: frame + header + body + actions. Built once; each notification swaps the content.
import { RunService, TextService } from "@rbxts/services";
import { Assets } from "../Assets";
import { TextRoles } from "../Theme";
import { frame, make } from "../Builder";
import { BodyResult, buildBody, fillLevelUp } from "./NotifyBody";
import { Screen } from "./Screen";
import { boxBacking, centredIcon, SystemButton, systemButton, TitleBox, titleBox } from "./Text";
import type { NotificationState, NotifyAction } from "./Types";
import { WindowFrame } from "./WindowFrame";
import { UILog } from "../Log";

const PANEL_W = 520;
const PAD_TOP = 27;
const PAD_BOTTOM = 29;
const HEADER_H = 51;
const HEADER_GAP = 24;
const ACTIONS_GAP = 31;

export interface FilledContent extends BodyResult {
	readonly buttons: Map<NotifyAction, SystemButton>;
}

export class NotifyView {
	readonly frame: WindowFrame;
	private readonly header: Frame;
	private readonly iconBox: Frame;
	private readonly title: TitleBox;
	private readonly headerGap: Frame;
	private readonly body: ScrollingFrame;
	private readonly bodyList: UIListLayout;
	private readonly actionsGap: Frame;
	private readonly actions: Frame;
	private actionsH = 0;
	private loggedPitch = false;
	/** The current body's own list resizer (rewards), so the body fits without scrolling. */
	private fitBody?: (room: number, bodyH: number) => number;

	constructor() {
		this.frame = new WindowFrame("SystemNotification", PANEL_W);
		this.frame.centreOnScreen();
		const content = this.frame.content;
		make("UIPadding", {
			PaddingTop: new UDim(0, PAD_TOP),
			PaddingBottom: new UDim(0, PAD_BOTTOM),
			PaddingLeft: new UDim(0, 32),
			PaddingRight: new UDim(0, 32),
			Parent: content,
		});
		make("UIListLayout", {
			SortOrder: Enum.SortOrder.LayoutOrder,
			HorizontalAlignment: Enum.HorizontalAlignment.Center,
			VerticalAlignment: Enum.VerticalAlignment.Center,
			Parent: content,
		});

		this.header = frame({ Name: "Header", Size: new UDim2(1, 0, 0, HEADER_H), LayoutOrder: 1, Parent: content }, [
			make("UIListLayout", {
				FillDirection: Enum.FillDirection.Horizontal,
				HorizontalAlignment: Enum.HorizontalAlignment.Center,
				VerticalAlignment: Enum.VerticalAlignment.Center,
				SortOrder: Enum.SortOrder.LayoutOrder,
				Padding: new UDim(0, 13),
			}),
		]);
		this.iconBox = frame({ Name: "IconBox", Size: UDim2.fromOffset(51, 51), LayoutOrder: 1, Parent: this.header });
		boxBacking(this.iconBox);
		centredIcon(Assets.Notification.IconAlert, 72, this.iconBox);
		this.title = titleBox();
		this.title.box.LayoutOrder = 2;
		this.title.box.Parent = this.header;
		this.frame.glitch.onGlitch = (active) => this.title.setFringe(active ? 2 : 1);

		this.headerGap = frame({ Size: new UDim2(1, 0, 0, HEADER_GAP), LayoutOrder: 2, Parent: content });
		this.body = make("ScrollingFrame", {
			Name: "Body",
			BackgroundTransparency: 1,
			BorderSizePixel: 0,
			Size: UDim2.fromScale(1, 0),
			CanvasSize: UDim2.fromScale(0, 0),
			AutomaticCanvasSize: Enum.AutomaticSize.Y,
			ScrollingDirection: Enum.ScrollingDirection.Y,
			ScrollBarThickness: 4,
			ScrollBarImageColor3: Color3.fromHex("#5CC8FF"),
			ScrollBarImageTransparency: 0.6,
			ScrollingEnabled: false,
			LayoutOrder: 3,
			Parent: content,
		});
		this.bodyList = make("UIListLayout", {
			SortOrder: Enum.SortOrder.LayoutOrder,
			HorizontalAlignment: Enum.HorizontalAlignment.Center,
			Parent: this.body,
		});
		this.actionsGap = frame({ Size: new UDim2(1, 0, 0, ACTIONS_GAP), LayoutOrder: 4, Parent: content });
		this.actions = frame({ Name: "Actions", Size: new UDim2(1, 0, 0, 45), LayoutOrder: 5, Parent: content });

		// Fonts load late and level-ups add lines: refit whenever the body's content height changes.
		this.bodyList.GetPropertyChangedSignal("AbsoluteContentSize").Connect(() => this.fit());
	}

	fill(n: NotificationState, onAction: (id: string) => void): FilledContent {
		const data = n.data;
		const hasTitle = data.title !== undefined && data.title !== "";
		this.header.Visible = hasTitle;
		this.headerGap.Visible = hasTitle;
		this.iconBox.Visible = data.icon === true;
		if (hasTitle) this.title.set(data.title ?? "");

		const result = buildBody(this.body, n);
		this.fitBody = result.fitBody;
		this.body.CanvasPosition = Vector2.zero;

		for (const c of this.actions.GetChildren()) c.Destroy();
		const buttons = new Map<NotifyAction, SystemButton>();
		const list = data.actions ?? [];
		this.actionsH = 0;
		list.forEach((a, i) => {
			const btn = systemButton({ label: a.label, check: a.check }, () => onAction(a.id));
			// Spread evenly: each button centred in its share of the row.
			btn.button.AnchorPoint = new Vector2(0.5, 0.5);
			btn.button.Position = UDim2.fromScale((i + 0.5) / list.size(), 0.5);
			btn.button.Parent = this.actions;
			buttons.set(a, btn);
			this.actionsH = math.max(this.actionsH, a.check ? 55 : 45);
		});
		this.actions.Size = new UDim2(1, 0, 0, this.actionsH);
		this.actions.Visible = list.size() > 0;
		this.actionsGap.Visible = list.size() > 0;
		return { ...result, buttons };
	}

	setLevelUps(count: number): void {
		fillLevelUp(this.body, count, true);
	}

	/** Wait until the body's laid-out height stops changing (2 equal frames, at most 10 frames). */
	waitForLayout(): void {
		let last = -1;
		let stable = 0;
		for (let i = 0; i < 10 && stable < 2; i++) {
			RunService.Heartbeat.Wait();
			const h = this.bodyList.AbsoluteContentSize.Y;
			stable = h === last && h > 0 ? stable + 1 : 0;
			last = h;
		}
	}

	/**
	 * Size the panel to the content (min 176, max safe area). A body with its own list (rewards) shrinks
	 * the list first; only if it still doesn't fit does the whole body scroll.
	 */
	fit(): void {
		const scale = Screen.scale();
		let bodyH = math.ceil(this.bodyList.AbsoluteContentSize.Y / scale);
		const fixed =
			PAD_TOP +
			PAD_BOTTOM +
			(this.header.Visible ? HEADER_H + HEADER_GAP : 0) +
			(this.actions.Visible ? ACTIONS_GAP + this.actionsH : 0);
		const max = this.frame.maxPanelHeight();
		const room = max - fixed;
		if (this.fitBody) bodyH = math.ceil(this.fitBody(room, bodyH));
		const visibleBody = math.min(bodyH, room);
		this.body.Size = new UDim2(1, 0, 0, visibleBody);
		const scrolls = bodyH > room;
		this.body.ScrollingEnabled = scrolls;
		this.body.ScrollBarThickness = scrolls ? 4 : 0;
		if (!scrolls) this.body.CanvasPosition = Vector2.zero;
		this.frame.setPanelHeight(fixed + visibleBody);
		this.logPitch();
	}

	/**
	 * Body line pitch from the LAID-OUT label height (what the panel is sized from), not TextBounds:
	 * TextBounds follows MaxVisibleGraphemes, and at fit time the typewriter shows 0 graphemes.
	 * Line count comes from TextService at the label's width, so it doesn't depend on LineHeight.
	 */
	private logPitch() {
		if (this.loggedPitch || !UILog.isDebug()) return;
		const first = this.body
			.GetChildren()
			.find((c): c is TextLabel => c.IsA("TextLabel") && c.TextSize === TextRoles.Body.size && c.Text !== "");
		const scale = Screen.scale();
		if (!first || first.AbsoluteSize.Y === 0) return;
		this.loggedPitch = true;
		const laidOut = first.AbsoluteSize.Y / scale;
		const params = new Instance("GetTextBoundsParams");
		params.Text = first.Text;
		params.Font = first.FontFace;
		params.Size = first.TextSize;
		params.RichText = true;
		params.Width = first.AbsoluteSize.X / scale;
		const [okWrap, wrapped] = pcall(() => TextService.GetTextBoundsAsync(params));
		params.Width = 100000;
		const [okOne, single] = pcall(() => TextService.GetTextBoundsAsync(params));
		const lines = okWrap && okOne && single.Y > 0 ? math.max(1, math.round(wrapped.Y / single.Y)) : 1;
		print(
			`[SystemUI] body pitch ${string.format("%.1f", laidOut / lines)} px (target ~35) · laid-out ${string.format("%.1f", laidOut)} px over ${lines} line(s) · TextBounds.Y ${string.format("%.1f", first.TextBounds.Y)} at MaxVisibleGraphemes ${first.MaxVisibleGraphemes}`,
		);
	}

	/** Is a screen point (input coordinates) over the window or one of its buttons? */
	hit(pos: Vector2): "button" | "window" | undefined {
		const inside = (g: GuiObject) => {
			const a = g.AbsolutePosition;
			const s = g.AbsoluteSize;
			return pos.X >= a.X && pos.X <= a.X + s.X && pos.Y >= a.Y && pos.Y <= a.Y + s.Y;
		};
		for (const c of this.actions.GetChildren()) if (c.IsA("GuiButton") && inside(c)) return "button";
		return inside(this.frame.parts.root) ? "window" : undefined;
	}
}
