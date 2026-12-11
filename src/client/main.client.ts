import { startShowcasePanel } from "./ShowcasePanel";
import { Status } from "./StatusClient";
import { HUDTest } from "./HUDTest";
import { HUD } from "shared/UI/HUD";
import { Effects, EffectsLevel } from "shared/UI/Effects";
import { preloadUI } from "shared/UI/Preload";
import { getSystemRemotes } from "shared/Remotes";
import { NotifyData, SystemWindow } from "shared/UI/SystemWindow";

preloadUI();
HUD.init();

const remotes = getSystemRemotes();

remotes.notify.OnClientEvent.Connect((serverId: unknown, payload: unknown) => {
	if (!typeIs(serverId, "number") || !typeIs(payload, "table")) return;
	const data = payload as NotifyData;
	if (data.kind === "levelup") {
		SystemWindow.levelUp();
		return;
	}
	SystemWindow.notify({ ...data, onResolved: (choice) => remotes.choice.FireServer(serverId, choice) });
});

const LEVELS: Record<string, EffectsLevel> = { full: "Full", reduced: "Reduced", off: "Off" };
remotes.debug?.OnClientEvent.Connect((command: unknown, arg: unknown) => {
	if (command === "fx" && typeIs(arg, "string") && LEVELS[arg] !== undefined) Effects.set(LEVELS[arg]);
	if (command === "status") Status.open();
	if (command === "debug") {
		SystemWindow.setDebug(arg === "on" ? true : arg === "off" ? false : !SystemWindow.isDebug());
		if (SystemWindow.isDebug()) HUD.logDebug();
	}
	if ((command === "hud" || command === "hp" || command === "effect") && typeIs(arg, "string")) HUDTest.run(command, arg);
});

startShowcasePanel();
