# Ascend — Roblox game inspired by Solo Leveling

## Project
- Language: TypeScript with roblox-ts. Write all game code as `.ts` in `src/`. Never write `.luau` by hand.
- `out/` is the compiler's output, and Rojo syncs it to Studio. Never edit `out/` or synced scripts inside Studio.
- The compiler runs in watch mode (`npx rbxtsc -w`). Before saying a feature is done, run `npx rbxtsc` and fix every error.
- Use `@rbxts/services` for services. Add other `@rbxts/*` packages only after asking.
- Current focus: the System UI (the anime's holographic windows). PC first; phone and tablet come after the beta.

## UI sources of truth
- `docs/ui/mockup.html` is the approved visual and behaviour prototype. Take colours, sizes, timings and copy from it. Don't read the whole file; search it for the part you need.
- `docs/ui/<feature>.md` is the spec for the feature being built. It wins over the mockup where they differ.
- `docs/ui/art/` holds the exported PNGs, the same files that were uploaded to Roblox.
- `src/shared/UI/Assets.ts` holds the image IDs, measured art boxes and line rows. Never invent asset IDs; ask if one is missing.

## Importing art (lessons from the notification window)
For every new feature with new PNGs, do this before writing layout code:
1. Run `python tools/measure-art.py` on the new PNGs in `docs/ui/art/`. Store in `Assets.ts`: `body` (visible art, alpha > 8), `solid` (alpha ≥ 128) for solid shapes such as slabs, so they're placed by the shape and not the faint glow, and `lineY` for bars. Layout uses `solid` when present, else `body`.
2. Place every layer from those measured values, never from guesses about where the art sits inside a PNG. Compare against the spec or the mockup.
3. Never 9-slice layered frame art across its full width or height. That draws it wrong, while AbsoluteSize still reports the right box. Bars stretch horizontally only (`Builder.hSliceImage`: cap + centre + cap). Slabs stretch vertically only (`Builder.vSliceImage`). Draw everything else at its natural size.
4. Check in-game with `/sysui debug` (target lines, layer boxes, measured art). Verbose layout logs stay behind that toggle.
5. If the log matches its targets but the screen doesn't, compare the uploaded asset with `docs/ui/art/`, then check ScaleType, SliceCenter and AnchorPoint on the live instances.
If a PNG's colours or opacity don't match the mockup, report it instead of correcting it in code; the art gets re-exported.

## How to build UI
- Build all UI from code (`new Instance(...)` through `Builder`), not by hand in Studio, so everything stays as text in this repo. Use no UI framework unless agreed.
- Type everything: no `any`. Give each window a typed interface for its state.
- Reuse the shared modules in `src/shared/UI/`: `Theme`, `Builder`, `Assets`, `Preload`, `Effects`, and `SystemWindow` (frame, open/close, glitch, typewriter, notification queue, menu fold/restore, layout, debug overlay). Extend them rather than duplicating them.
- The UI scales with one UIScale = max(0.75, min(width/1280, height/720)), updating when the window resizes. Lay out in Scale units, not fixed pixels.
- The UI is mouse-first, with no keyboard navigation in menus. Combat hotkeys (Q E R F T, 1–3) are fine.
- The server validates anything that changes player data (stat points, tree points, equipping, item use) through Remotes.

## Performance (low-end PCs must stay smooth)
- Build each window once and hide or show it; never rebuild it on every click. Pool inventory slots and sparks.
- No per-frame UI loops beyond the one Ambient connection while a window is open. Update on events; each cooldown is a single tween.
- The glitch and RGB split run only during open/close (~0.3 s).
- Use at most one CanvasGroup per open window, and only for the fade.
- Refresh the ViewportFrame only when gear changes.
- Preload UI images on join.
- Respect the Effects setting (Full / Reduced / Off).
- Keep files under ~300 lines.

## Working rules
- Build only the feature named in the prompt. When it's done, list what changed and stop.
- All player-visible text goes in src/shared/UI/Strings.ts, never inline in UI code.
- No exact Solo Leveling names or lines. Genre words (Player, System, Hunter, ranks, Gate, Dungeon) are fine.
- Quality comes before saving effort. If something can't match the mockup, say so and propose the closest option instead of quietly simplifying it.
- Don't take screenshots of finished UI. The user checks it in-game. Use Output and print logs to verify.
- Act as a partner: push back on ideas that are a bad fit.

## Status
- [x] Shared base + System notification
- [ ] Combat HUD
- [x] Status
- [ ] Inventory / Equipment
- [ ] Skill Tree

## Before going public
- [ ] Set SHOWCASE_ENABLED to false (or add an allowlist) before the game is opened to other players. (`src/shared/Config.ts`)
