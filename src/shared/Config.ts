// src/shared/Config.ts
// Game-wide switches. Read by both server and client; the server is the real gate.

/**
 * Showcase panel: plain buttons (bottom-right) that play every /sysui preset in the live game.
 * The server accepts showcase requests from ANY player while this is true.
 * Set to false (or add an allowlist) before the game is opened to other players. See CLAUDE.md.
 */
export const SHOWCASE_ENABLED = true;

/** The /sysui commands the showcase panel can request, in button order. */
export const SHOWCASE_COMMANDS = [
	"prompt",
	"info",
	"class",
	"quest",
	"rewards",
	"rewards7",
	"levelup",
	"level3",
	"chain",
	"all",
	"status",
] as const;
export type ShowcaseCommand = (typeof SHOWCASE_COMMANDS)[number];
