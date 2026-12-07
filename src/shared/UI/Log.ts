// src/shared/UI/Log.ts
// System UI logging. Normal play prints only open/close lines and warnings/errors;
// diagnostics (layout, live bars/slabs, pitch, frame cost, timings, queue) need `/sysui debug`.
let debugOn = false;

export const UILog = {
	isDebug: () => debugOn,
	setDebug(on: boolean) {
		debugOn = on;
	},
	/** Always printed: window shown / resolved. */
	info(msg: string) {
		print(`[SystemUI] ${msg}`);
	},
	/** Printed only while the debug toggle is on. */
	debug(msg: string) {
		if (debugOn) print(`[SystemUI] ${msg}`);
	},
	warn(msg: string) {
		warn(`[SystemUI] ${msg}`);
	},
};
