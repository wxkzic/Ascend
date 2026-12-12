// src/client/ShowcasePanel.ts
// Showcase panel: plain Roblox-style buttons (bottom-right) that play each /sysui preset in the live game.
// Hidden while a showcase plays so it stays out of recordings; back once the screen is clear.
// Off unless SHOWCASE_ENABLED (the server checks the flag too). The HUD buttons below them run locally
// (HUDTest): /sysui is Studio-only, so they are the way to see the HUD in the Roblox player.
import { Players } from "@rbxts/services";
import { SHOWCASE_COMMANDS, SHOWCASE_ENABLED, ShowcaseCommand } from "shared/Config";
import { getSystemRemotes } from "shared/Remotes";
import { make } from "shared/UI/Builder";
import { Strings } from "shared/UI/Strings";
import { SystemWindow } from "shared/UI/SystemWindow";
import { Menus } from "shared/UI/Menu/Menus";
import { HUDTest } from "./HUDTest";
import { Status } from "./StatusClient";

/** Bring the panel back if no window has appeared this long after a click (request lost). */
const START_TIMEOUT = 5;
const BUTTON_W = 150;
const BUTTON_H = 28;

interface PanelState {
	gui: ScreenGui;
	playing: boolean;
	idleConn?: RBXScriptConnection;
}

function finish(state: PanelState) {
	if (!state.playing) return;
	state.playing = false;
	state.idleConn?.Disconnect();
	state.idleConn = undefined;
	state.gui.Enabled = true;
}

function play(state: PanelState, remote: RemoteEvent, cmd: ShowcaseCommand) {
	// Not while our own showcase, a notification or a menu is on screen.
	if (state.playing || SystemWindow.pending() > 0 || Menus.current()) return;
	state.playing = true;
	state.gui.Enabled = false;
	if (cmd === "status") {
		// Opens the window only (client side); the panel comes back when it closes.
		state.idleConn = Menus.closed.Connect(() => finish(state));
		Status.open();
		return;
	}
	state.idleConn = SystemWindow.idle.Connect(() => finish(state));
	remote.FireServer(cmd);
	task.delay(START_TIMEOUT, () => {
		if (state.playing && SystemWindow.pending() === 0) {
			warn(`[SystemUI/showcase] no window appeared for "${cmd}"; showing the panel again`);
			finish(state);
		}
	});
}

/** Local test-HUD buttons under the preset buttons: show / hide, low / full HP, the effect spam. */
function addHudButtons(list: Frame, first: number) {
	const S = Strings.Showcase;
	const button = (name: string, text: string, order: number, onClick: (b: TextButton) => void) => {
		const b = make("TextButton", { Name: name, Text: text, LayoutOrder: order, Size: UDim2.fromOffset(BUTTON_W, BUTTON_H), Parent: list });
		b.Activated.Connect(() => onClick(b));
	};
	button("hud", S.hudHide, first, (b) => (b.Text = HUDTest.toggle() ? S.hudHide : S.hudShow));
	button("hp", S.hpLow, first + 1, (b) => (b.Text = HUDTest.toggleLowHp() ? S.hpFull : S.hpLow));
	button("effects", S.effects, first + 2, () => HUDTest.run("effect", "spam"));
}

export function startShowcasePanel(): void {
	if (!SHOWCASE_ENABLED) return;
	const remote = getSystemRemotes().showcase;
	if (!remote) {
		warn("[SystemUI/showcase] server showcase remote missing; panel not built");
		return;
	}
	const gui = make("ScreenGui", {
		Name: "ShowcasePanel",
		ResetOnSpawn: false,
		DisplayOrder: 10,
	});
	const state: PanelState = { gui, playing: false };

	const list = make(
		"Frame",
		{
			Name: "Buttons",
			AnchorPoint: new Vector2(1, 1),
			Position: new UDim2(1, -10, 1, -10),
			Size: UDim2.fromOffset(BUTTON_W, 0),
			AutomaticSize: Enum.AutomaticSize.Y,
			BackgroundTransparency: 1,
			Parent: gui,
		},
		[
			make("UIListLayout", {
				Padding: new UDim(0, 4),
				SortOrder: Enum.SortOrder.LayoutOrder,
				VerticalAlignment: Enum.VerticalAlignment.Bottom,
			}),
		],
	);

	SHOWCASE_COMMANDS.forEach((cmd, i) => {
		const button = make("TextButton", {
			Name: cmd,
			Text: Strings.Showcase[cmd],
			LayoutOrder: i,
			Size: UDim2.fromOffset(BUTTON_W, BUTTON_H),
			Parent: list,
		});
		button.Activated.Connect(() => play(state, remote, cmd));
	});

	addHudButtons(list, SHOWCASE_COMMANDS.size());
	// The test HUD is on from the start in the live game; "Hide HUD" turns it off.
	HUDTest.toggle();

	gui.Parent = Players.LocalPlayer.WaitForChild("PlayerGui");
	print("[SystemUI/showcase] panel ready");
}
