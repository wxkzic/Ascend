# Status window (first menu window)

Visual reference: `docs/ui/mockup.html` → "Character windows" → Status. This spec wins where they differ.
All sizes are design px on PC 1280 × 720 at UIScale 1 (the existing UIScale rule scales everything). Positions are offsets from the top-left of the box named in each heading.

Status is the first **menu window**, so this feature also builds the **menu shell** that Equipment/Inventory and the Skill Tree reuse (section 2). Build the shell generic; Status is its first user.

## 1. What it shows
- Level (big number), Job, Title, EXP bar with `exp / expMax`.
- HP and MP bars with `current / max`, Fatigue value.
- Five stats (STR, VIT, AGI, INT, PER) with + / − buttons, gear bonus and pending points, and the Available Ability Points count.
- Action bar: Reset all stats · Reset · Confirm · status note.
- Right column: DETAILS (derived values, with ▲ previews while points are pending) and a card describing the selected stat.

## 2. Menu shell (shared, new module `src/shared/UI/Menu/` or `SystemWindow/MenuView.ts`)
- **Frame:** the existing System window frame (WindowFrame/Layers/Layout) around a menu panel. Same open/close motion, flicker, ambient sparks/pulse/idle glitch, Effects setting and world dim as notifications. Frame constants stay as they are; only the panel size differs.
- **One menu window at a time**, built once per menu and reused (hide/show, update labels; never rebuild on click). Opening a menu from another group (Status ↔ Equipment/Inventory ↔ Skill Tree) closes the open one first, then opens the new one. Opening the one already open does nothing.
- **Under notifications:** a menu sits below System notifications. When a notification shows, the menu folds (existing menu fold, `Time.menuFold`) and restores on the same state after the queue empties. If a notification is on screen when a menu opens, the menu opens folded and restores after it.
- **Panel content padding:** top 19, left/right 26, bottom 21. Text glow on all menu text = `Glows.Body`.
- **Header row** (height 48, then 16 gap to the body):
  - Title box at x 0: `Shared_Box`, min width 170, height 48, centred text "STATUS" (Title role at 20, uppercase, same tracking approach as the notification title).
  - Close button right-aligned: `Shared_Box` 36 × 36, vertically centred (y 6), `Menu_IconClose` 24 × 24 centred. Hover → `Shared_BoxHover`. Click → close.
  - Tabs (not used by Status): right-aligned left of the close button, gap 8 between tabs and to the close button 11. TextButton, text 12 SemiBold, colour `#CFEAFF`, padding 6 / 11, min height 36. Idle: UIStroke 1 px `Line` at transparency 0.7; hover: transparency 0.3. Selected: `Menu_TabOn` (pad 16) behind, text `#FFFFFF`, no stroke.
- **Body:** height 429. Two columns: main column (width per window; Status 672), gap 22, side column width 264.
- **Side column:** ScrollingFrame, padding 2, AutomaticCanvasSize Y, ScrollBarThickness 4, ScrollBarImageColor3 `GlowCyan`, ScrollBarImageTransparency 0.6. Sections stack with gap 10.
- **Section box:** `Shared_Box` (pad 24) behind a Frame; section heading 12 SemiBold, wide tracking.
- **Detail card** (reused by Inventory/Equipment with an `ITEM:` prefix): icon box 51 × 51 (`Shared_Box`) + name + meta row + description + optional action row.
- **Selected row:** `Menu_Select` (pad 16) behind the row. Not selected: nothing behind.
- **Buttons:** primary/secondary = `Shared_Box`, hover `Shared_BoxHover`, press scale 0.96 (`Time.press`). Destructive secondary = `Menu_BtnDanger`, hover `Menu_BtnDangerHover`. Disabled = whole button at 35 % (image and text transparency 0.65), no hover.
- **Small square buttons** (+ / −): 30 × 30 Frame, background `#02060C` at 0.5, UIStroke 1 px `Line` at transparency 0.4, text 16 Bold. Hover (enabled): background `#46AAFF` at transparency 0.75. Disabled: everything at 22 % opacity.
- **Capsule bars:** track image + fill + glow:
  - Track: `Menu_BarTrack` (element height 14) or `Menu_BarTrackThin` (height 10), placed over the element box grown by pad 12, native height.
  - Fill: Frame inset 3 from the track element (height 8 or 4), UICorner (1, 0), UIGradient (colours below). Width = (trackWidth − 6) × fraction, tweened on Size X, 0.5 s Quad Out. At fraction 0 hide fill and glow; otherwise min width = fill height.
  - Glow: `Menu_BarGlow` (pad 14) / `Menu_BarGlowThin` (pad 12) around the fill, same width tween, behind the fill. ImageColor3 + ImageTransparency from the table below.

| Bar | Track | Fill gradient (left → right) | Glow colour · ImageTransparency |
|---|---|---|---|
| HP | BarTrack | `#9FDCFF` → `#F2FBFF` | `#78D2FF` · 0.1 |
| MP | BarTrack | `#5C8DFF` → `#D3E2FF` | `#78D2FF` · 0.1 |
| EXP | BarTrackThin | `#3DFF7A` → `#C9FFD9` | `#3DFF7A` · 0.3 |

## 3. Status layout
Panel 1010 × 533 (content 958 × 493), centred on screen. Main column x 0, width 672.

**Top row** (main column, y 0, height 79):
- Level block x 6, width 60, text centred. Number: 58 SemiBold, box y 2 h 58. Glow: `Shared_Spark` behind it, 110 × 90 centred on the number, ImageColor3 `GlowCyan`, ImageTransparency 0.55; plus two copies of the number at x −1 in `#FF325A` (TextTransparency 0.55) and x +1 in `#32E6FF` (0.5) behind the main text. "LEVEL": 12 SemiBold, wide tracking, y 64 h 12.
- Labels column x 96, width 42, right-aligned, 11 Medium, TextTransparency 0.2: "JOB:" y 17, "TITLE:" y 48 (h 17).
- Values x 147, width 120 (truncate with "…"), 17 SemiBold: job y 11, title y 42 (h 25).
- EXP x 281, width 385: label row y 23 h 17, 12 Medium: "EXP" left, `2,600 / 6,860` right. Track y 45, element height 10.

**Vitals section** (main column, y 92, 672 × 89, section box):
- HP group at (19, 25): icon `Status_IconHP` glyph 21 (draw 33) at x 0..21, y 0; label "HP" 12 SemiBold centred under the icon (y 21 h 18). Track x 32, y 1, width 236, element height 14. Numbers right-aligned ending at x 269, y 21 h 17, 12 Medium (`950 / 1,320`).
- MP group at (312, 25): same, `Status_IconMP`, label "MP".
- Fatigue at (605, 13), width 48, centred: `Status_IconFatigue` glyph 23 (draw 36) y 0; "FATIGUE" 9 Medium y 24 h 14; value 16 Bold y 39 h 24.

**Stats section** (main column, y 194, 672 × 171, section box):
- Rows 248 × 45. Columns at x 17 and x 284; rows at y 12, 63, 114. Order: row 1 STR · VIT, row 2 AGI · INT, row 3 PER.
- Row content: one clickable name area x 7, width 163, height 40, y 3; inside, left to right with gap 8, vertically centred: stat icon glyph 22 (draw 34), stat key "STR:" 14 SemiBold, value 21 SemiBold, gear chip `+24` 12 SemiBold `GainSoft` (hidden at 0), pending `(+2)` 12 SemiBold `Pending` (hidden at 0).
- − button x 175, + button x 211, both y 7, 30 × 30.
- Available Ability Points at x 551, width 104, centred vertically in the section: number 45 SemiBold (spark glow behind like the level number, 80 × 70, transparency 0.6, no colour copies), caption "Available Ability Points" 10 Medium, two lines, width 87, line height 1.3, 4 below the number.

**Action bar** (main column, y 378, height 38):
- "Reset all stats" x 0, y 2, 116 × 34, 12 SemiBold, destructive button.
- "Reset" x 216 and "Confirm" x 341, each 114 × 38, 15 SemiBold, `Shared_Box`.
- Note right-aligned ending at x 672, 12 Medium, TextTransparency 0.15.

**Side column** (x 694, width 264):
- DETAILS section 260 × 222 at (2, 2): heading "DETAILS" at (15, 11) h 18. List at (15, 34), width 229, row pitch 22.5, row h 20, 13 text: label Medium (TextTransparency 0.15) left, value SemiBold right. Rows: Max HP, Max MP, Attack, Defence, Critical rate (`%`), Attack speed (`%`), MP regen (`/s`), Damage taken (`−a% / −b%`). While points are pending, a changed value gets ` ▲n` in `GainSoft` at 0.85 × size after it (check ▲ renders in Montserrat's fallback; otherwise use `+n`).
- Stat card 260 × 123 at (2, 234): icon box (15, 13) 51 × 51 with the selected stat's icon glyph 35 (draw 54) centred. Name (78, 18) h 21, 16 SemiBold. Meta (78, 41) h 18, 12 Medium, TextTransparency 0.15, items gap 13: `Base 22` · `Gear +24` (hidden at 0) · `Pending +2` (hidden at 0). Description (15, 71), width 229, 13 Medium, colour `#D6EFFF`, line height 1.5, wraps.

**Theme additions:** Colors `GainSoft #5DFF8F`, `Pending #FFE08A`, `DangerSoft #FF7D96`, `Detail #D6EFFF`, `TabText #CFEAFF`; Glows `Pending` (`#FFC850`, thickness 1, transparency 0.5) for pending text, `Green` for gain text; TextRoles for the sizes above (Montserrat, weights as listed).

**Strings** (in `Strings.ts`): stat names/descriptions — STR "Strength", "Raises physical attack. 1 STR = 3 ATK." · AGI "Agility", "Raises attack and movement speed." · VIT "Vitality", "Raises max HP and defence. 1 VIT = 20 HP." · INT "Intelligence", "Raises max MP and mana regeneration. 1 INT = 10 MP." · PER "Perception", "Raises critical rate and detection range." Notes: "n point(s) pending" / "n point(s) to spend" / "No points to spend".

## 4. Behaviour
- **Select:** clicking a row's name area selects that stat (hover sound); the stat card shows it. Default selection STR. + / − also select their stat.
- **+** adds one pending point (disabled when no points are left). **−** removes one (disabled when that stat has none pending). Tick sound on each.
- Values, AP number, DETAILS (with ▲ previews) and the card update at once on every change, without rebuilding anything.
- **Reset** clears pending (decline sound). **Confirm** sends the pending points to the server once; while waiting, both buttons are disabled. Success: confirm sound, apply the returned snapshot, clear pending. Rejected: decline sound, apply the returned snapshot, clear pending, log the reason.
- **Reset all stats** (enabled when any point was ever spent): fires the existing System prompt — title "Notification", icon, lines: "Reset all stats?", `<Danger>n ability points</Danger> will return to the pool.`, "This cannot be undone.", actions Reset (primary) / Cancel. The menu folds under it. On Reset the client calls the server; on success pending is cleared and the window refreshes.
- **Live updates:** the server pushes a snapshot when anything changes (level-up, EXP, HP/MP, gear later). The open window applies it; pending points are kept, clamped so their sum never exceeds the new AP. Bars tween.
- Mouse only. No keyboard navigation in the menu.
- Close: close button → close motion (0.33 s); pending points are discarded.

## 5. Data and server
**Shared `src/shared/StatFormulas.ts`** (client previews and server use the same code):
- Stats `STR, VIT, AGI, INT, PER`; start value 10 each; level-up gives 3 AP, refills HP/MP, sets fatigue 0.
- `expMax(l) = round(120 × l^1.4 / 10) × 10` (level 18 → 6,860).
- With `t(s) = base + pending + gear`: Max HP = 100 + 20·VIT + 10·level · Max MP = 50 + 10·INT + 5·level · Attack = 3·STR · Defence = round(1.5·VIT) · Critical rate = 5 + 0.2·PER (1 decimal) · Attack speed = 0.4·AGI (1 decimal) · MP regen = 1 + 0.1·INT (1 decimal) · Damage taken = gear PDR / MDR.
- Numbers ≥ 1,000 get thousands separators.

**Server `StatusService`** (in memory for now; persistence comes with the data store, out of scope): per player `{ level, exp, job, title, hpFrac, mpFrac, fatigue, base, ap }`. New player: level 1, exp 0, job "None", title "None", stats 10, AP 0, HP/MP full, fatigue 0. Gear bonuses are all 0 until Equipment exists, but the snapshot already carries them.

**Snapshot** (server → client): `{ level, exp, expMax, job, title, hp, hpMax, mp, mpMax, fatigue, base, gear, ap, allocated }` (`allocated` = points spent since start; enables Reset all).

**Remotes** (add to `Remotes.ts`; extend the helper to make RemoteFunctions):
- `StatusGet` (RemoteFunction) → snapshot. Called once when the client starts.
- `StatusChanged` (RemoteEvent) server → client snapshot.
- `StatusSpend` (RemoteFunction) `{ STR, VIT, AGI, INT, PER }` → `{ ok, reason?, snapshot }`. Reject unless: exactly those keys, each an integer 0…ap, sum ≥ 1, sum ≤ ap. Ignore calls faster than 5 per second per player.
- `StatusReset` (RemoteFunction) → `{ ok, snapshot }`: refunds `allocated` to AP, base back to 10.
- `StatusService.grantExp(player, n)`: adds EXP, levels up while `exp ≥ expMax`, fires the existing level-up notification per level (they merge), pushes a snapshot.

## 6. Test commands (Studio, existing `/sysui` route)
- `/sysui status` opens the window. `/sysui statusdemo` sets the mockup state: level 18, exp 2,600, job None, title Gate Walker, HP 72 %, MP 90 %, fatigue 12, base STR 22 · AGI 18 · VIT 20 · INT 12 · PER 14, AP 5. `/sysui exp <n>` grants EXP.
- Add `status` to `SHOWCASE_COMMANDS` (opens the window only).

## 7. Performance
- Built once; updates set Text/Size only. No per-frame loops beyond the frame's existing Ambient connection.
- Bars: one tween per bar per change. Icons and frame preload on join.
- Layout and debug logs only behind `/sysui debug` (with debug on, log the panel, section and bar boxes and every image's measured body vs placed box once after open).

## 8. Done when
1. Preload logs every `Menu_*` and `Status_*` image as loaded.
2. `/sysui statusdemo` + `/sysui status`: the window opens with the frame motion and logs `[Status] open` with the panel size 1010 × 533; the debug layout log matches the boxes in section 3 (±1).
3. Spending 2 STR + 1 VIT and Confirm logs the server reply `ok`, AP 5 → 2, STR base 22 → 24; a forged call (`StatusSpend` with AP + 1 points, or a negative value) logs a rejection and changes nothing.
4. Reset all → prompt → Reset: AP returns to the total, every base stat is 10, the menu folded during the prompt and came back.
5. `/sysui exp 10000` with the window open: level-up notifications merge, the menu folds and restores, AP grows by 3 per level, bars and numbers update without reopening.
6. + / − / Reset / Confirm / Reset all enable and disable exactly as in section 4.
7. Closing and reopening reuses the same instances (log `reuse`), and no connection is left after close except the frame's own.
8. With `/sysui debug`, average frame cost with the window open stays under 0.3 ms.
