# Status window (first menu window)

Visual reference: `docs/ui/mockup.html` → "Character windows" → Status. This spec wins where they differ.
All sizes are design px on PC 1280 × 720 at UIScale 1 (the existing UIScale rule scales everything). Positions are offsets from the top-left of the box named in each heading.

Status is the first **menu window**, so this feature also builds the **menu shell** that Equipment/Inventory and the Skill Tree reuse (section 2). Build the shell generic; Status is its first user.

## 1. What it shows
- Level (big number), Job, Title, EXP bar with `exp / expMax`.
- HP and MP bars with `current / max`, Fatigue value.
- Five stats (STR, VIT, AGI, INT, PER) with + / − buttons, gear bonus and pending points, and the Available Stat Points count (SP; the snapshot field is still `ap`).
- Action bar: Reset all stats · Reset · Confirm · status note.
- Right column: DETAILS (derived values, with ▲ previews while points are pending) and a card describing the selected stat.

## 2. Menu shell (shared, new module `src/shared/UI/Menu/` or `SystemWindow/MenuView.ts`)
- **Frame:** the existing System window frame (WindowFrame/Layers/Layout) around a menu panel. Same open/close motion, flicker, ambient sparks/pulse/idle glitch, Effects setting and world dim as notifications. Frame constants stay as they are; only the panel size differs. A menu panel is never clamped: its content can't scroll. If the window box (panel + 84) is taller than the area below the top bar, the whole window scales down evenly to fit (`WindowFrame.keepSize`, logged). Menus use the menu-size back glass and panel glass (`Menu_BackGlassL/R`, `Menu_PanelGlassL/R`, see `docs/ui/menu-frame-art.md`) and repeat the slab scanline band instead of stretching it.
- **One menu window at a time**, built once per menu and reused (hide/show, update labels; never rebuild on click). Opening a menu from another group (Status ↔ Equipment/Inventory ↔ Skill Tree) closes the open one first, then opens the new one. Opening the one already open does nothing.
- **Under notifications:** a menu sits below System notifications. When a notification shows, the menu folds (existing menu fold, `Time.menuFold`) and restores on the same state after the queue empties. If a notification is on screen when a menu opens, the menu opens folded and restores after it.
- **Font offset:** every label (`label`, `menuText`, title boxes) draws its text `Theme.MONTSERRAT_RAISE` (1.5) design px higher than its box, through an even UIPadding (−1.5 top, +1.5 bottom), because Montserrat sits that much low in Roblox (hud.md §8). The detail card's description adds its half-line padding on top of that same UIPadding.
- **Panel content padding:** top 19, left/right 26, bottom 21. Text glow on all menu text = `Glows.Body`.
- **Header row** (height 48, then 16 gap to the body):
  - Title box at x 0: `Shared_Box`, min width 170, height 48, centred text "STATUS" (Title role at 20, uppercase, same tracking approach as the notification title).
  - Close button right-aligned: 36 × 36 (UIAspectRatioConstraint 1), vertically centred (y 6). Drawn crisp, no scaled PNG (`Menu/CrispBox.ts`): mockup `.bx` as instances: 1 px UIStroke `Line` at 82 %, glass gradient rgba(40,100,170,.16) → rgba(2,6,12,.5), 1 px fringe red left (rgba(255,60,100,.38)) / cyan right (rgba(60,220,255,.45)), 7 px corner marks inset 4 (`#CFEFFF` 55 %). X = Montserrat Light "×" at TextSize 40 (ink ~11.4 px, stroke ~1.5 px, like the mockup's SVG X). Hover: fill `#46AAFF` at 22 %. Click → close.
  - Tabs (not used by Status): right-aligned left of the close button, gap 8 between tabs and to the close button 11. TextButton, text 12 SemiBold, colour `#CFEAFF`, padding 6 / 11, min height 36. Idle: UIStroke 1 px `Line` at transparency 0.7; hover: transparency 0.3. Selected: `Menu_TabOn` (pad 16) behind, text `#FFFFFF`, no stroke.
- **Body:** height 429. Two columns: main column (width per window; Status 672), gap 22, side column width 264.
- **Side column:** ScrollingFrame, padding 2, AutomaticCanvasSize Y, ScrollBarThickness 4, ScrollBarImageColor3 `GlowCyan`, ScrollBarImageTransparency 0.6. Sections stack with gap 10.
- **Section box:** `Shared_Box` (pad 24) behind a Frame; section heading 12 SemiBold, wide tracking.
- **Detail card** (reused by Inventory/Equipment with an `ITEM:` prefix): icon box 51 × 51 (`Shared_Box`) + name + meta row + description + optional action row.
- **Selected row:** `Menu_Select` (pad 16) behind the row. Not selected: nothing behind.
- **Buttons:** primary/secondary = `Shared_Box`, hover `Shared_BoxHover`, press scale 0.96 (`Time.press`). Destructive secondary (mockup `.rall`) = crisp box: 1 px UIStroke `#FF8CA0` at 55 %, transparent fill, corner marks, hover fill `#FF3D5E` at 14 % (the `Menu_BtnDanger` art's 1 px line blurred below UIScale 1, and the text didn't sit centred on it). Disabled = whole button at 35 % (box and text), no hover.
- **Small square buttons** (+ / −): 30 × 30 Frame, background `#02060C` at 0.5, UIStroke 1 px `Line` at transparency 0.4, text 16 Bold. Hover (enabled): background `#46AAFF` at transparency 0.75. Disabled: everything at 22 % opacity.
- **Capsule bars:** track image + fill + glow:
  - Track: `Menu_BarTrack` (element height 14) or `Menu_BarTrackThin` (height 10), placed over the element box grown by pad 12, native height.
  - Fill: Frame inset 3 from the track element (height 8 or 4), UICorner (1, 0), UIGradient (colours below). Width = (trackWidth − 6) × fraction, tweened on Size X, 0.5 s Quad Out. At fraction 0 hide fill and glow; otherwise min width = fill height.
  - Glow: `Menu_BarGlow` (pad 14) / `Menu_BarGlowThin` (pad 12) around the fill, same width tween, behind the fill. ImageColor3 + ImageTransparency from the table below.

| Bar | Track | Fill gradient (left → right) | Glow colour · ImageTransparency |
|---|---|---|---|
| HP | BarTrack | `#0FAE9F` → `#38DCC8` (teal) | (40, 220, 200) · 0.4 |
| MP | BarTrack | `#2B4FE0` → `#5B7FFF` (royal blue) | (70, 110, 255) · 0.4 |
| EXP | BarTrackThin | `#3DFF7A` → `#C9FFD9` | `#3DFF7A` · 0.3 |

Mockup v0.17 `.pill i` / `.pill.mp i`: the HP / MP fills are the same teal and royal blue as the combat HUD bars (hud.md §3.1), no fade to white, each glowing in its own colour (`0 0 .6em` at .6 → ImageTransparency 0.4). The colours come from `Theme.VitalColors`, shared with the HUD. The capsule track is unchanged in the mockup (`.pill`: line only, no dark fill), so the HUD's dark glass, 1 px highlight and 2 px shade are not added here.

## 3. Status layout
Panel 1010 × 533 (content 958 × 493), centred on the whole screen (notifications too): the window moves up by half the top-bar inset (the gui itself starts below the top bar), capped so its visible top never goes under the bar. Main column x 0, width 672.

**Top row** (main column, y 0, height 79):
- Level block x 6, width 60, text centred. Number: 58 SemiBold, box y 2 h 58. Glow: `Shared_Spark` behind it, 110 × 90 centred on the number, ImageColor3 `GlowCyan`, ImageTransparency 0.55; plus two copies of the number at x −1 in `#FF325A` (TextTransparency 0.55) and x +1 in `#32E6FF` (0.5) behind the main text. "LEVEL": 12 SemiBold, wide tracking, y 64 h 12.
- Labels column x 96, width 42, right-aligned, 11 Regular, TextTransparency 0.2: "JOB:" y 17, "TITLE:" y 48 (h 17).
- Values x 147, width 120 (truncate with "…"), 17 Bold: job y 11, title y 42 (h 25).
- EXP x 281, width 385: label row y 23 h 17, 12 Regular: "EXP" left, `2,600 / 6,860` right. Track y 45, element height 10 (the mockup's `.st-top` centres the EXP block in the row, which puts the track at y 45, ~6 above the TITLE line).

**Vitals section** (main column, y 92, 672 × 89, section box):
- HP group at (19, 25): icon `Status_IconHP` glyph 21 (draw 33) at x 0..21, y 0; label "HP" 12 SemiBold centred under the icon (y 21 h 18). Track x 32, y 1, width 236, element height 14. Numbers right-aligned ending at x 269, y 21 h 17, 12 Medium (`950 / 1,320`).
- MP group at (312, 25): same, `Status_IconMP`, label "MP".
- Fatigue column at (602, 15.5), width 54, centred: `Status_IconFatigue` glyph 23 (draw 36) y 0; "FATIGUE" 9 Regular y 24 h 14; value 16 Bold y 39 h 24. y 15.5 centres the group's ink (icon top → digit bottom) on the panel.

**Stats section** (main column, y 194, 672 × 171, section box):
- Rows 248 × 45. Columns at x 17 and x 284; rows at y 12, 63, 114. Order: row 1 STR · VIT, row 2 AGI · INT, row 3 PER.
- Row content: one clickable name area x 7, width 163, height 40, y 3; inside, left to right with gap 8, vertically centred: stat icon glyph 22 (draw 34), stat key "STR:" 14 SemiBold, value 21 Bold, gear chip `+24` 12 Regular `GainSoft` (hidden at 0), pending `(+2)` 12 Regular `Pending` (hidden at 0).
- − button x 175, + button x 211, both y 7, 30 × 30.
- Available Stat Points at x 551, width 104, centred vertically in the section: number 45 SemiBold (spark glow behind like the level number, 80 × 70, transparency 0.6, no colour copies), caption 10 Regular, .06em, two centred single lines "Available" / "Stat Points" (broken like the mockup's "Available / Ability Points"), pitch 13.3, 6 below the number line.

**Action bar** (main column, y 378, height 38):
- "Reset all stats" x 0, y 2, 116 × 34, 12 SemiBold, destructive button.
- "Reset" x 216 and "Confirm" x 341, each 114 × 38, 15 SemiBold, `Shared_Box`.
- Note right-aligned ending at x 672, 12 Regular, TextTransparency 0.15.

**Side column** (x 694, width 264):
- DETAILS section 260 × 222 at (2, 2): heading "DETAILS" 12 Bold .16em at (15.4, 10.6) h 18. List at (15.4, 34), width 229.2 (values end at x 244.6), row pitch 22.57 (not rounded), row h 19.68, 13 text: label Regular (TextTransparency 0.15) left, value Bold right. Rows: Max HP, Max MP, Attack, Defence, Critical rate (`%`), Attack speed (`%`), MP regen (`/s`), Damage taken (`−a% / −b%`). While points are pending, a changed value gets ` ▲n` in `GainSoft` at 0.85 × size after it (check ▲ renders in Montserrat's fallback; otherwise use `+n`).
- Stat card 260 × 123 at (2, 234): icon box (15, 13) 51 × 51 with the selected stat's icon glyph 35 (draw 54) centred. Name (78, 18) h 21, 16 Bold. Meta (78, 41) h 18, 12 Regular, TextTransparency 0.15, items gap 13: `Base 22` · `Gear +24` (hidden at 0) · `Pending +2` (hidden at 0). Description (15, 71), width 229, 13 Regular, colour `#D6EFFF`, wraps; its block is lines × 19.2 (CSS line boxes) with the text centred in it, so the card is 123 with two lines.

**Theme additions:** Colors `GainSoft #5DFF8F`, `Pending #FFE08A`, `DangerSoft #FF7D96`, `Detail #D6EFFF`, `TabText #CFEAFF`; Glows `Pending` (`#FFC850`, thickness 1, transparency 0.5) for pending text, `Green` for gain text; TextRoles for the sizes above (Montserrat, weights as listed; sizes converted as in 3a).

**Strings** (in `Strings.ts`): stat names/descriptions — STR "Strength", "Raises physical attack. 1 STR = 3 ATK." · AGI "Agility", "Raises attack and movement speed." · VIT "Vitality", "Raises max HP and defence. 1 VIT = 20 HP." · INT "Intelligence", "Raises max MP and mana regeneration. 1 INT = 10 MP." · PER "Perception", "Raises critical rate and detection range." Notes: "n point(s) pending" / "n point(s) to spend" / "No points to spend".

## 3a. Text (sizes, tracking, readability)

Font sizes in section 3 are the **mockup's CSS px** (menu font 16 px). Roblox sizes text by its line (`TextSize` = ascent + descent), and Montserrat's line is 1.219 em, so **TextSize = round(CSS px × 1.219)**, never below `MIN_TEXT_SIZE` 12 (`Theme.cssTextSize`). At that size glyphs and text widths match the mockup. A check on join measures the factor in-game and warns if it's off by more than 4 %. All menu text comes from `TextRoles` (no `TextScaled`) and is scaled only by the screen UIScale (× the menu fit scale).
- Letter-spacing (`tracking`, em) is applied by `MenuText.setPlain` with Montserrat's thin (0.134 em) and hair (0.1 em) spaces. Single-line text only: wrapped text gets none, because those spaces are line breaks.
- Weight = the CSS font-weight: 400 Regular, 600 SemiBold, 700 Bold. Exception: the values the mockup's text-shadow makes read as bold (job / title value, stat value, DETAILS heading and values, card name) are CSS 600 but use Bold.
- Letter-spacing also goes after the last letter, as in CSS, so centred and right-aligned tracked text sits where the mockup puts it.
- Vertical centring: Montserrat's caps, digits and "×" are centred in its line box (ascent 0.968 + descent 0.251 em) to within 0.01 em, so no per-font offset is needed. If text looks off-centre in a box, check the box art, not the text.
- A label box shorter than its line grows to one line around the same centre (`lineBox`), so no text sits outside its box. `/sysui debug` logs a text audit that flags any label whose drawn text is wider or taller than its box.

| Element | Mockup (CSS px · weight · colour · letter-spacing) | TextSize | Box / position (design px) |
|---|---|---|---|
| Level number | 57.6 · 600 · #EEFAFF + fringe | 70 | (−4, −4) 80 × 70, centre x 36 |
| LEVEL | 12.48 · 600 · .32em | 15 | (6, 62.5) 60 × 15 |
| JOB: / TITLE: | 11.2 · 400 · 80 % · .14em · right-aligned | 14 Regular | right edge x 138 (box 88..138) |
| Job / title value | 16.8 · 600 (Bold in game) | 20 Bold | (147, 11 / 42) 120 × 25 |
| EXP + numbers | 11.52 · 400 · .1em | 14 Regular | (281, 23) 385 × 17 |
| HP / MP label | 12.16 · 600 · .1em | 15 | centred under the icon, box (−2, 21) 25 × 18 |
| HP / MP numbers | 11.52 · 400 | 14 Regular | right edge x 269, (33, 21) 236 × 17, one code path |
| FATIGUE | 9.22 · 400 · .12em | 12 Regular (minimum) | column (602, 15.5) 54 wide, centre x 629 |
| Fatigue value | 16 · 700 | 20 | (0, 39) 54 × 24 in the column |
| Stat key STR: | 14.08 · 600 · .08em | 17 | in the row's name area |
| Stat value | 20.8 · 600 (Bold in game) | 25 Bold | in the row's name area |
| Gear chip / pending | 11.52 / 12.48 · 400 · #5DFF8F / #FFE08A | 14 / 15 Regular | in the row's name area |
| + / − | 16 · 700 | 20 | 30 × 30 buttons |
| Available points number | 44.8 · 600 | 55 | box grown to 55 around the 45 px line box |
| Available Stat Points | 10.24 · 400 · .06em · line 13.3 | 12 Regular | two centred lines "Available" / "Stat Points", 104 × 13.3 each, 6 below the number |
| Reset all stats | 12.48 · 600 | 15 | button 116 × 34 |
| Reset / Confirm | 15.2 · 600 | 19 | buttons 114 × 38 |
| Note | 12.16 · 400 · 85 % | 15 Regular | right edge x 672 |
| DETAILS | 12 · 600 (Bold in game) · .16em | 15 Bold | (15.4, 10.6) |
| Details rows | 13.12 · 400 label 85 % / 600 value | 16 Regular / 16 Bold | padding 15.4, pitch 22.57, line 19.68, values end x 244.6 |
| ▲ preview | 0.85 × 13.12 · #5DFF8F | 14 | after the value |
| Card name | 16 · 600 (Bold in game) · line 1.3 | 20 Bold | (77.8, 17.72) with one meta line |
| Card meta | 11.84 · 400 · 85 % · gap 9.5 · wraps | 14 Regular | (77.8, 41.72); name + meta centred on the icon |
| Card description | 12.8 · 400 · #D6EFFF · line 19.2 | 16 Regular | (15.4, 71.4) width 229.2; block = lines × 19.2, text centred; card height follows it |
| STATUS title | 20 · 600 · .14em (+ trailing) | 24 | title box min 170 × 48 |
| Close × | SVG X, stroke 1.6/24 | 40 Light | 40 × 40 label centred on the 36 × 36 button |

**Detail card** (`Menu/DetailCard.ts`, mockup `.dcard`): padding 13 / 15.4, icon box 51.2 with the glyph 35, text 11.2 right of the icon box. The name + meta block (20.8 + 3.2 + meta lines of 17.76, row gap 2.4) is centred on the icon, or the icon on the block if wrapped meta makes the block taller. The description is 7.2 below that row, and the card ends 13 below the description. Laid out again only when a text or size changes.

## 4. Behaviour
- **Select:** clicking a row's name area selects that stat (hover sound); the stat card shows it. Default selection STR. + / − also select their stat.
- **+** adds one pending point (disabled when no points are left). **−** removes one (disabled when that stat has none pending). Tick sound on each.
- Values, stat points number, DETAILS (with ▲ previews) and the card update at once on every change, without rebuilding anything.
- **Reset** clears pending (decline sound). **Confirm** sends the pending points to the server once; while waiting, both buttons are disabled. Success: confirm sound, apply the returned snapshot, clear pending. Rejected: decline sound, apply the returned snapshot, clear pending, log the reason.
- **Reset all stats** (enabled when any point was ever spent): fires the existing System prompt — title "Notification", icon, lines: "Reset all stats?", `<Danger>n stat points</Danger> will return to the pool.`, "This cannot be undone.", actions Reset (primary) / Cancel. The menu folds under it. On Reset the client calls the server; on success pending is cleared and the window refreshes.
- **Live updates:** the server pushes a snapshot when anything changes (level-up, EXP, HP/MP, gear later). The open window applies it; pending points are kept, clamped so their sum never exceeds the new SP. Bars tween.
- Mouse only. No keyboard navigation in the menu.
- Close: close button → close motion (0.33 s); pending points are discarded.

## 5. Data and server
**Shared `src/shared/StatFormulas.ts`** (client previews and server use the same code):
- Stats `STR, VIT, AGI, INT, PER`; start value 10 each; level-up gives 3 SP, refills HP/MP, sets fatigue 0.
- `expMax(l) = round(120 × l^1.4 / 10) × 10` (level 18 → 6,860).
- With `t(s) = base + pending + gear`: Max HP = 100 + 20·VIT + 10·level · Max MP = 50 + 10·INT + 5·level · Attack = 3·STR · Defence = round(1.5·VIT) · Critical rate = 5 + 0.2·PER (1 decimal) · Attack speed = 0.4·AGI (1 decimal) · MP regen = 1 + 0.1·INT (1 decimal) · Damage taken = gear PDR / MDR.
- Numbers ≥ 1,000 get thousands separators.

**Server `StatusService`** (in memory for now; persistence comes with the data store, out of scope): per player `{ level, exp, job, title, hpFrac, mpFrac, fatigue, base, ap }`. New player: level 1, exp 0, job "None", title "None", stats 10, SP 0, HP/MP full, fatigue 0. Gear bonuses are all 0 until Equipment exists, but the snapshot already carries them.

**Snapshot** (server → client): `{ level, exp, expMax, job, title, hp, hpMax, mp, mpMax, fatigue, base, gear, ap, allocated }` (`allocated` = points spent since start; enables Reset all).

**Remotes** (add to `Remotes.ts`; extend the helper to make RemoteFunctions):
- `StatusGet` (RemoteFunction) → snapshot. Called once when the client starts.
- `StatusChanged` (RemoteEvent) server → client snapshot.
- `StatusSpend` (RemoteFunction) `{ STR, VIT, AGI, INT, PER }` → `{ ok, reason?, snapshot }`. Reject unless: exactly those keys, each an integer 0…ap, sum ≥ 1, sum ≤ ap. Ignore calls faster than 5 per second per player.
- `StatusReset` (RemoteFunction) → `{ ok, snapshot }`: refunds `allocated` to SP, base back to 10.
- `StatusService.grantExp(player, n)`: adds EXP, levels up while `exp ≥ expMax`, fires the existing level-up notification per level (they merge), pushes a snapshot.

## 6. Test commands (Studio, existing `/sysui` route)
- `/sysui status` opens the window. `/sysui statusdemo` sets the mockup state: level 18, exp 2,600, job None, title Gate Walker, HP 72 %, MP 90 %, fatigue 12, base STR 22 · AGI 18 · VIT 20 · INT 12 · PER 14, SP 5. `/sysui exp <n>` grants EXP.
- Add `status` to `SHOWCASE_COMMANDS` (opens the window only).

## 7. Performance
- Built once; updates set Text/Size only. No per-frame loops beyond the frame's existing Ambient connection.
- Bars: one tween per bar per change. Icons and frame preload on join.
- Layout and debug logs only behind `/sysui debug` (with debug on, log the panel, section and bar boxes and every image's measured body vs placed box once after open).

## 8. Done when
1. Preload logs every `Menu_*` and `Status_*` image as loaded.
2. `/sysui statusdemo` + `/sysui status`: the window opens with the frame motion and logs `[Status] open` with the panel size 1010 × 533; the debug layout log matches the boxes in section 3 (±1).
3. Spending 2 STR + 1 VIT and Confirm logs the server reply `ok`, SP 5 → 2, STR base 22 → 24; a forged call (`StatusSpend` with SP + 1 points, or a negative value) logs a rejection and changes nothing.
4. Reset all → prompt → Reset: SP returns to the total, every base stat is 10, the menu folded during the prompt and came back.
5. `/sysui exp 10000` with the window open: level-up notifications merge, the menu folds and restores, SP grows by 3 per level, bars and numbers update without reopening.
6. + / − / Reset / Confirm / Reset all enable and disable exactly as in section 4.
7. Closing and reopening reuses the same instances (log `reuse`), and no connection is left after close except the frame's own.
8. With `/sysui debug`, average frame cost with the window open stays under 0.3 ms.
