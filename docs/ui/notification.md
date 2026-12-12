# Feature 1 — Shared System base + System notification (PC)

Visual reference: `docs/ui/mockup.html` (System window kit v0.15). This spec wins where they differ.
Builds: `src/shared/UI/Theme.ts`, `src/shared/UI/Assets.ts` (given), `src/shared/UI/SystemWindow.ts`.
Every later window (HUD cards, Status, Inventory, Skill Tree) reuses the shared base defined here.

## Units and scale
- All numbers are **design px** at PC 1280×720, base font size 17 (1 em = 17 px).
- One `UIScale` on the ScreenGui root: `max(0.75, min(ViewportSize.X / 1280, ViewportSize.Y / 720))`, updated on viewport change (CLAUDE.md rule; 0.75 floor keeps text readable).
- ScreenGui: `IgnoreGuiInset = false`, `DisplayOrder = 50`, `ZIndexBehavior = Sibling`.
- PNGs are exported at 1.5× or 2× (`Assets.*.scale`). For 9-slice set `SliceScale = 1 / scale`.
  Fixed-size images are drawn at `px / scale` design px. Tile images use `TileSize` in design px (offset; UIScale scales it).
- The window is centred on the whole screen: it moves up by half the top-bar inset (the gui starts below the top bar), capped so its visible top never goes under the bar. Menus do the same, so a notification appears where the folded menu was. Layout in Scale where it is screen-relative; the window itself is built in design px.

## Shared base

### Window geometry (notification)
- Window box `W × H`: `W = 646`, `H = panelH + 84`. Panel box at `(63, 42)`, size `520 × panelH`.
- `panelH` = content height, clamped to **min 176** (the reference the art was cut at; never smaller) and to the safe-area height; the body scrolls past that.
- Bar centre lines: `tY = 17` from the window top and `H − 17`.
- Content padding inside the panel: top 27, sides 32, bottom 29 (content width 455).

### Layers, back to front (positions relative to the window box, design px)
| # | Layer | Image | Placement | ScaleType |
|---|---|---|---|---|
| 1 | Echo ×2 | `Shared_PanelEcho` | panel box grown by 20 each side, offset (−19.6, −14.5) and (−39.1, −28.9); ImageTransparency 0.89 / 0.95 | Slice |
| 2 | Back glass | `Shared_BackGlass` | (4, 17), size (W − 8, H − 34); `ClipsDescendants = true` | Slice |
| 2a | Back ring (child of 2) | `Shared_RingBack` | centred on the window, square side `2.321 × R`, `R = max(panelW, panelH) × 0.56`; ImageTransparency 0.78 | Fit |
| 3 | Side frame L | `Shared_SideL` | (−16, 6), size (88, H − 12) | Slice |
| 3 | Side frame R | `Shared_SideR` | (W − 72, 6), size (88, H − 12). Different art from L, not a mirror copy | Slice |
| 4 | Panel group | CanvasGroup | panel box grown by 20 each side (glow room). The window's only CanvasGroup; `GroupTransparency` = fade/flicker | — |
| 4a | Panel glass | `Shared_PanelGlass` | panel box (20, 20 inside the group); `ClipsDescendants = true` | Slice |
| 4b | Panel FX | `Shared_PanelFX` | fills the panel glass | Crop |
| 4c | Panel ring | `Shared_RingPanel` | centred, side `2.351 × R`, `R = min(panelW, panelH) × 0.42`; ImageTransparency 0.88 | Fit |
| 4d | Rulers | `Shared_RulerTile` ×2 | x 0 and x panelW − 12, y 29 → panelH − 29, width 12. Right one `Rotation = 180` | Tile 12×30 |
| 4e | Scan sweep | `Shared_ScanSweep` | width panelW, height 51, ImageTransparency 0.945, moves (see Motion) | Stretch |
| 4f | Grain + scanlines | `Shared_GrainScan` | fills the panel glass | Tile 128×126 |
| 4g | Border | `Shared_Border` | panel box grown by 20 (fringe and glow are baked in) | Slice |
| 4h | Content | Frames/TextLabels | panel box, padding above | — |
| 5 | Bars | `Shared_BarTopL/R`, `Shared_BarBottomL/R` | see Bars | Slice |
| 6 | Sparks | `Shared_Spark` pool | see Motion | Stretch |

The panel FX, rings, rulers, sweep and grain stay under the border so scanlines never cut the border line.

### Bars
Each bar is two halves that meet at the window centre (same Position X, so no seam):
- Left half: `AnchorPoint (1, 0)`, `Position (0.5, 0, 0, y)`, size `(W/2 + 62, 104)`.
- Right half: `AnchorPoint (0, 0)`, same Position, same size.
- Top bar `y = −36` (its line sits 53 px down the image). Bottom bar `y = H − 68` (line 51 px down).
- Glow and faded ends are baked in; the halves reach 62 px past the window sides.
- Each half sits inside its own clip Frame for the draw-out (anchored at the centre, width tweened).

### 9-slice safe zones (why the art stretches cleanly)
Only straight lines and smooth gradients sit in the stretch band; steps, sparks, readouts and border breaks live in the caps.
Window height stretches rows 100–160 (back glass, side frames); the panel stretches rows 44–132 and columns 150–370.
Horizontal stretch zones also exist (bars, back glass, panel, border) so wider windows later can reuse the same art.

### Boxes and buttons (`.bx` in the mockup)
- `Shared_Box`: 1 px line, inner gradient, red/cyan fringe, outer glow, corner ticks. `Shared_BoxHover`: hover/focus/selected.
- Both: ImageLabel behind the element, grown by **24** on every side, 9-slice. Minimum box size 24 × 24.
- Hover/press: swap to `Shared_BoxHover` (or fade a second layer in 0.12 s); press = UIScale 0.96 for 0.08 s.
- Used by: title box, header icon box, buttons, fields, reward group and rows. Later windows reuse it for tabs, slots and cards.

### Text
- Font: Roblox **Montserrat** family, `Font.new("rbxasset://fonts/families/Montserrat.json", weight)`.
- Glow (fakes the mockup's blurred text-shadow): RichText labels get a rich-text `<stroke>` around the whole text; plain labels (title, buttons, badge) a `UIStroke` (Contextual, Round). Values in Theme `Glows`.
- Title RGB fringe: two copies behind the title, offset −1 / +1 px, FringeRed / FringeCyan, TextTransparency 0.5 / 0.45 (±2 px during a glitch).
- Tracking: Roblox has none. For titles insert U+2009 (thin space, 0.125 em in Montserrat) between letters.
- RichText colours: `<font color="#FF3D5E">` danger, `<font color="#3DFF7A">` gain. Numbers that tick (countdown) use `<font face="RobotoMono">` so they don't jitter.
- Line pitch: TextLabel.LineHeight tuned until the body pitch is ~35 px at size 18 (log TextBounds.Y / lines once to confirm).

## Theme values (`Theme.ts`)
Colours
| Token | Hex | Use |
|---|---|---|
| Text | #EEFAFF | all text, icons |
| Line | #E1F5FF | strokes drawn in code (UIStroke on fields, queue badge) |
| GlowCyan | #5CC8FF | text stroke, spark tint |
| FrameBlue | #2D7DFF | accents |
| SlabRim | #3F7DFF | slab rims (baked) |
| PanelGlass | #03080F @ 90% | panel fill (baked) |
| BackGlass | #0A2E82 @ 65% | back glass (baked) |
| Danger | #FF3D5E | timers, penalties, red fringe glitch |
| Gain | #3DFF7A | new values, check mark |
| FringeRed | #FF325A | text/border RGB split |
| FringeCyan | #32E6FF | text/border RGB split |
| Glyph | #A8ECFF | decode scramble glyphs |
| Readout | #96D7FF | small HUD-like labels |

Text glow (Theme `Glows`): Title GlowCyan thickness 1, transparency 0.82. Body/buttons GlowCyan thickness 1, transparency 0.9. Coloured words (`red()` / `green()` in Strings.ts): `<stroke>` in the word's own colour, thickness 2, transparency 0.75, replacing the cyan glow (no blue outline on coloured text).

Font offset: every label draws its text `Theme.MONTSERRAT_RAISE` (1.5) design px higher than its box (an even UIPadding, `raiseText`), because Montserrat sits that much low in Roblox (hud.md §8).

Fonts (weight, size)
| Role | Weight | Size | Notes |
|---|---|---|---|
| Title | SemiBold | 22 | UPPERCASE, thin-space tracking |
| Body | Medium | 18 | centred, pitch ~35 |
| Body bold | Bold | 18 | `<b>`, `<i>` allowed |
| Button | SemiBold | 20 | |
| Small (quest sub, warn) | Medium | 15 | pitch ~28 |
| Goal heading | Bold | 20 | underline, `GOAL` |
| Level-up line | Bold Italic | 25 | pitch ~44 |
| Decode glyphs | Bold | as text | glyph set `<>/\|=+*#%01` (Montserrat has no block or Greek glyphs) |

Tween timings (seconds; Quart Out unless noted)
| Name | Value |
|---|---|
| barsDraw | 0.20, starts at 0 |
| barsSplit | 0.30, starts at 0.17 (bars move from window centre to ±(H/2 − 17); panel clip grows from the middle) |
| glassFlicker | 0.26, starts at 0.33: GroupTransparency ramps 1 → 0.2 over 0–20 %, then holds 0.8 (20–35 %), 0.1 (35–55 %), 0.55 (55–75 %), 0 from 75 % |
| contentStart | 0.52 (typing starts, primary button gets selected) |
| typeTick | 0.016; graphemes per tick `ceil(n / 50)`; last 2 ticks show scramble glyphs |
| closeSplit | 0.19 (bars come together) |
| closeBars | 0.17, starts at 0.15 (bars shrink to the centre) |
| closeFade | 0.12, Linear |
| closeTotal | 0.33 |
| autoCloseLevelUp | 2.6 (restarts on each merged level) |
| autoCloseInfo | 3.2 (no actions, no timer) |
| nextInQueue | 0.09 after a close |
| hover | 0.12 |
| press | 0.08, scale 0.96 |
| worldDim | 0.30, Quad Out: BlurEffect Size 0 → 10, ColorCorrection Brightness 0 → −0.15 |
| idleGlitchEvery | 4.5–10.5 random |
| idleGlitchLength | 0.07–0.15 |
| openGlitches | 2–3 micro glitches of 0.045 in the first 0.62 |
| barPulsePeriod | 2.8 (spark run 1.06, top left→right, bottom right→left) |
| scanSweepPeriod | 4.2 (top to bottom, Linear, loops) |
| idleBob | ±2 px, sine, period 8.2 |
| countdown | text `9.87 seconds` (2 decimals); below 3 s blink 0.5 s and tick sound each second |
| penaltyFlash | 1.0: vignette transparency 1 → 0 → 0.7 → 0.15 → 1 at 0, 12, 35, 50, 100 % |
| levelUpPop | 0.35, Back Out, scale 1.3 → 1 on the newest line |

## Motion and effects
- **Open:** world dim → bars draw out from the centre (both halves' clip Frames grow from width 0) with a spark at each growing tip → bars split while the clip Frame holding back glass, sides and panel group grows from the middle → glass flicker → typing.
- **Close:** reverse: bars come together, then shrink to a point; group fades; world dim reverses if nothing else is open.
- **Glitch** (open, close, random idle): 1–3 thin horizontal clip Frames, each holding a pre-built hidden copy of the panel group art and text, shifted on X by up to ±2 % of the window width (strong glitch on open/close: up to 5 slices, ±3.5 %); plus red/cyan tinted copies of `Shared_Border` (ImageColor3, transparency 0.6) offset ±3 px (±5 strong). Copies are built once per window and only shown during the glitch.
- **Echo parallax:** echoes shift by `−7f × mx`, `−5f × my` px (f = 1, 2), content by `+3 mx`, `+2 my`; `mx, my` are the mouse position mapped to −1…1 and eased 10 % per frame. Flat ScreenGui, no 3D tilt.
- **Sparks:** 28 pooled `Shared_Spark` ImageLabels, life 1.4–4.0 s, drift up 8–28 px/s and sideways ±6 px/s, diameter 5–19 px, transparency follows `1 − 0.7·sin(π·age/life)`. 35 % spawn on the bars, the rest on the panel edges (±22 px).
- **Bar pulse:** one stretched spark (119 × 19) plus a small one (31 × 31) runs along each bar.
- **Effects setting** (defaults from the player's graphics quality): Full = all of the above. Reduced = 10 sparks, no idle glitch, no bar pulse. Off = no sparks, glitch, pulse, sweep or parallax; flicker becomes a plain 0.2 s fade.

## Notification behaviour
API (client, `SystemWindow`):
```ts
SystemWindow.notify({
	kind: "prompt" | "info" | "class" | "quest" | "rewards" | "levelup",
	title?: string, icon?: boolean, lines?: string[],         // lines are RichText
	actions?: { id: string; label?: string; check?: boolean; primary?: boolean; cancel?: boolean }[],
	timeout?: number,                                          // seconds; "[timer]" in a line becomes the countdown
	onResolved?: (choice: string) => void,                     // action id | "timeout" | "auto" | "dismiss"
	// kind fields: from/to (class), sub/goals/warn (quest), items/ask (rewards), count (levelup)
});
SystemWindow.levelUp(); // merges into an open level-up window
```
- Server fires notifications through a RemoteEvent; the client reports choices back. Rewards are granted by the server after it checks the choice, never by the client.
- One blocking window at a time; the rest queue. Queue badge bottom-right (Frame + UIStroke, text "+n queued").
- A timed prompt starts counting only once it is on screen. Timeout → choice "timeout" + penalty flash (`Notification_PenaltyVignette`, full screen, above everything).
- No actions and no timer → auto-closes after 3.2 s; clicking anywhere on it closes it ("dismiss").
- Level-ups merge: show up to 4 "Leveled up!" lines; from the 5th, line 4 ends with `×(count − 3)` in Gain. Auto-close 2.6 s after the last merge.
- Clicking the panel while typing finishes the typing at once.
- The window is built once and reused (hide/show); the queue only swaps content.
- The character menu (later) folds under a notification and comes back on the same tab after it.

### Layout per kind (inside the content area)
- **Header** (when `title`): row centred, gap 13. Icon box 51 × 51 (`Shared_Box`) with `Notification_IconAlert` drawn at 72 × 72 centred (glyph 36). Title box min width 199, height 51, padding left 30 / right 27. Header → body gap 24.
- **Body**: centred text. Actions row 31 below, buttons spread evenly, gap 26.
- **Buttons**: min 110 × 45, padding 25 sides. Check button 55 × 55 with `Notification_IconCheck` at 61 × 61 centred (glyph 42).
- **class**: line, then `[from]` field (`Shared_Box`, width 303, height 40), `Notification_Chevron` at 78 × 64 centred (glyph 42 × 28), `[to]` field on `Notification_FieldNew`, text Bold in Gain. Check button.
- **quest** (title "Quest info"): sub line (small, may contain bold italic), `GOAL` heading, goal rows width 289: name | `[a/b]` | icon glyph 18 (`Notification_IconCheck` drawn at 26 × 26 when done, `Notification_IconBox` drawn at 21 × 21 otherwise). Warn line small, 17 above. Check button.
- **rewards** (title "Quest rewards", no icon): line, group box width 375 (`Shared_Box`, padding 12 / 26) holding rows (`Shared_Box`, left-aligned, numbered, height 39, 8 apart, 8 inside the padding). The group fits its rows up to 5, then scrolls (scrollbar only then). If the window would be taller than the screen allows, the group shows fewer whole rows (down to 2) so the line above and the ask line stay visible: only the group scrolls, never the whole window body. Ask line, Yes/No.
- **levelup** (title "Notification", icon): level-up lines only, no actions.
- **prompt**: lines + Yes (primary) / No (cancel) + timeout.
- Item and Skill-acquired windows use this same frame but ship with Inventory and Skill Tree (they need those icons).

### Sounds (IDs come later; leave hooks)
open, typeTick, hover, confirm, decline, countdownTick, penaltyAlarm, glitch, levelUp, close.

## Performance
- Images preloaded on join (`ContentProvider:PreloadAsync` on every `Assets` entry).
- One CanvasGroup per window (panel group), only for fade/flicker.
- One RenderStepped connection while a window is open (sparks, pulse, sweep, parallax); disconnected on close. Everything else is tweens.
- Glitch copies exist only while a window exists and are hidden outside glitches.

## Done when (checked from Output logs; the user checks the look in-game)
1. Preload logs every Shared_* and Notification_* image as loaded, none failed.
2. A Studio-only test command fires each kind; each logs `[SystemUI] shown #id kind` and `resolved #id choice t=…s`.
3. Open sequence logs its steps at 0 / 0.17 / 0.33 / 0.52 s (±0.03) and close finishes at 0.33 s.
4. Firing 3 notifications at once shows them one after another; the badge logs 2 → 1 → 0.
5. Three `levelUp()` calls within 1 s produce one window with count 3 that resolves "auto" 2.6 s after the last call.
6. A prompt with `timeout = 10` resolves "timeout" after 10 s on screen and logs the penalty flash.
7. After close: 0 RenderStepped connections from SystemWindow, window instance reused on the next notify (log "reuse").
8. Effects = Off logs 0 sparks and 0 glitches over a 20 s open prompt.
9. Average SystemWindow frame cost logged over 5 s with a window open is under 0.3 ms.
