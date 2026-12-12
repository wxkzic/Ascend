# Combat HUD (docs/ui/hud.md)

Built 1:1 from the mockup's `/* ---- combat HUD ---- */` section (v0.17) and the status-effect cards (`docs/ui/mockup.html`, PC layout). Art: `docs/ui/art/HUD_*.png`, block: `docs/ui/hud-assets.txt` → `Assets.HUD`. PC only.

All sizes are design px at 1280 × 720 (UIScale 1). Mockup em = the HUD font size, 14 px. Colours are given as RGB / hex; HUD-only colours live in `HudColors`, the HP / MP / EXP bar colours in `Theme.VitalColors` (shared with the Status window, status.md §2). "T" = TextTransparency, "I" = ImageTransparency, "B" = BackgroundTransparency.

## 1. What it is
One bottom-centre block plus an identity block in the bottom-left corner, as in the mockup:
- **Bottom centre:** HP bar (left) and MP bar (right) side by side, same height, text inside the bars.
- **Above the bars, centred:** skill slots Q E R F (48 × 48) and a larger ultimate T (59 × 59), bottom-aligned.
- **Right of the MP bar:** quick slots 1–3 (39 × 39) for potions.
- **Left of the HP bar:** the effect tray (chips), newest nearest the bar; extra rows grow upward.
- **Bottom-left corner:** diamond class badge (empty placeholder for now), large "Lv.18", the title under it, "EXP 38.0%" in green.
- **Screen bottom edge:** a 3 px EXP line across the full width.
- **Top-right:** a short card when an effect lands (max 2 at once, 2.4 s), then the effect lives on as a chip in the tray.
- Slots show a two-letter name for now (no icons yet). Any System window or menu dims the HUD.

## 2. Instances and layout
New ScreenGui `HUD`, DisplayOrder 40 (below System windows at 50), IgnoreGuiInset false, ResetOnSpawn false, the same UIScale rule as SystemWindow.

### 2.1 Bottom block
`Row`: Frame, transparent, AnchorPoint (0.5, 1), Position (0.5, 0, 1, 0), Size (0, 1280, 0, 200). It stands for the bottom 200 px of a 1280-wide screen, so **every position below is the mockup's screen position minus (0, 520)**; x 640 is the screen centre. Bottoms of the bars and quick slots sit at y 183 (mockup `bottom:1.2em` = 16.8 above the screen edge), bottoms of the skill slots at y 157 (`bottom:3.1em` = 43.4).

Mockup sources: `.hpc` (centred, width 31em = 434, two columns, gap .5em = 7 → 2 × 213.5, drawn as 214 + 6 + 214), `.skb` (centred, slots 3.4em / 4.2em, gap .45em), `.qs` (left = centre + 16.2em = 866.8), `.hpc .tray` (right edge .7em left of the HP bar, width 12.5em = 175).

Images: draw each over its element box grown by `pad` (see the block). Fixed images draw at px / 2. Bars and glows stretch width only, SliceScale 0.5.

| Element | Box (x, y, w, h) in `Row` | Build |
|---|---|---|
| Tray | right edge x 413, bottom y 183, width 175, grows up | §4.2 |
| HP track | 423, 166, 214 × 17 | `HUD.BarHP` (pad 8) + glass (§3.1) |
| HP fill | 424, 167, 212·f × 15 | §3.1 |
| MP track | 643, 166, 214 × 17 | `HUD.BarHP` (pad 8; same height as HP now) + glass (§3.1) |
| MP fill | 644, 167, 212·f × 15 | §3.1 |
| Skill Q / E / R / F | x 503 / 557 / 611 / 665, y 109, 48 × 48 | `HUD.Slot48*` (pad 14) |
| Ultimate T | 719, 98, 59 × 59 | `HUD.Slot59*` (pad 14) |
| Quick 1 / 2 / 3 | x 867 / 912 / 957, y 144, 39 × 39 | `HUD.Slot39*` (pad 14) |

`HUD.BarMP` and `HUD.FillGlowMP` (the old 13 px MP bar) are not drawn on PC any more; they stay in `Assets.HUD` for the phone layout, where the MP bar is still .95em.

### 2.2 EXP line
`Exp`: Frame AnchorPoint (0, 1), Position (0, 0, 1, 0), Size (1, 0, 0, 3), colour (200, 235, 255) B 0.88. Fill: Frame height 3, Size X = fraction (scale), `#3DFF7A`, B 0. Glow: `HUD.ExpGlow` (pad 7) around the fill, ImageColor3 `#3DFF7A`, I 0, behind the fill. Width tween 0.4 s Quad Out (fill and glow together). At 0 hide fill and glow.

### 2.3 Card column
`Cards`: Frame AnchorPoint (1, 0), Position (1, −22, 0, 14), width 291, AutomaticSize Y, UIListLayout vertical, Padding 8. (14 below the Roblox top bar = the mockup's 72 from the screen top.)

### 2.4 Identity block (bottom-left)
Mockup `.hid`: left 1.6em (22.4), bottom 1.1em (15.4), flex row, items centred, gap 1em. It follows the screen's left edge, not `Row` (on wide screens `Row` stays centred).

`Identity`: Frame, transparent, AnchorPoint (0, 1), Position (0, 22.4, 1, −15.4), Size (200, 60.4), in the same bottom strip as `Row` (dims with it, §5.4). Boxes below are in `Identity`:

| Element | Box (x, y, w, h) | Build |
|---|---|---|
| Badge halo | 0, 11.3, 37.8 × 37.8, Rotation 45 | Frame, transparent; UIStroke (90, 190, 255), Thickness 3, Transparency 0.75 (the mockup's `0 0 .6em rgba(90,190,255,.4)`; no art) |
| Badge | 0, 11.3, 37.8 × 37.8, Rotation 45 | Frame (4, 12, 26) B 0.28; UIStroke (225, 245, 255), Thickness 1, Transparency 0.3 (mockup `.cls`, 2.7em) |
| Badge inner glow | 3, 3, 31.8 × 31.8 in Badge | Frame, transparent; UIStroke (90, 190, 255), Thickness 2, Transparency 0.85 (the mockup's `inset 0 0 .6em rgba(90,190,255,.2)`) |
| Badge mark | centred, 13.3 × 13.3 in Badge | Frame (110, 195, 255) B 0.78; UIStroke (160, 220, 255), Thickness 1, Transparency 0.2 (mockup `.cls i`, .95em). Empty placeholder until classes have icons |
| Level | 51.8, 0, auto × 21.7 | "Lv.18", 21.7 px Bold (`.lv` 1.55em, line-height 1), `#EEFAFF`. Glow: UIStroke `#5CC8FF`, Thickness 1, Transparency 0.7 |
| Title | 51.8, 24.22, auto × 19.53 | 12.6 px Regular (`.htt` .9em, margin-top .2em), `#EEFAFF` T 0.15 |
| EXP % | 51.8, 45.22, auto × 15.19 | "EXP 38.0%" (one decimal, capped at 100), 9.8 px Regular (`.xpt` .7em, margin-top .15em), letter-spacing .04em, `#8DFFB4` |

The text column is 60.4 tall (21.7 + 2.5 + 19.5 + 1.5 + 15.2 at line-height 1.55) and sets the block's height; the 37.8 badge is centred on it (y 11.3) and starts at x 0; the text column starts at 37.8 + 14 = 51.8. Children of the rotated badge rotate with it, so the mark is a small diamond inside the large one.

## 3. Vitals
### 3.1 Bars
Mockup `.hbar` / `.hbar i` (v0.17). Both bars are built the same way (214 × 17); only the colours differ.

Layers, back to front: track image → glass → fill glow → fill (+ highlight and shade) → text.
- **Track:** `HUD.BarHP` (pad 8) for both bars: line 0.55 white + soft glow, as before.
- **Glass:** the mockup's dark track is rgba(2, 7, 18, .86); the PNG's glass is (3, 11, 26) at 0.62. A crisp Frame inside the 1 px line (track box inset 1: 212 × 15), colour `VitalColors.Track` (2, 7, 18), B = 0.14 / 0.38 = 0.368, darkens it to 0.86 in total. (Remove this layer if `HUD_BarHP.png` is re-exported with the 0.86 glass.)
- **Fill:** Frame, sharp corners, UIGradient (horizontal). HP `#0FAE9F` → `#38DCC8` (teal), MP `#2B4FE0` → `#5B7FFF` (royal blue); no fade to white. Width = 212 × fraction, tween on Size X 0.3 s Quad Out. At fraction 0 hide fill and glow.
- **Highlight / shade** (the fill's `inset` shadows; children of the fill, so they follow its width): top 1 px white, HP B 0.65 / MP B 0.7; bottom 2 px black B 0.8.
- **Fill glow:** `HUD.FillGlowHP` (pad 10, fill height 15) around the fill for both bars, same width tween. In each bar's own colour: HP ImageColor3 (40, 220, 200) I 0.6; MP (70, 110, 255) I 0.55 (`0 0 .5em` at .4 / .45).
- **Low HP** (HP < 30 %): unchanged. Fill gradient `#FF3D5E` → `#FF9FB0`, glow ImageColor3 `#FF3D5E` I 0.3, highlight and shade hidden (the mockup's `.low` box-shadow replaces them). Pulse fill + glow transparency 0 ↔ 0.4 (TweenInfo 0.5 s, Sine InOut, repeat −1, reverses) — one looping tween each, cancelled when HP goes back to ≥ 30 %.
- **Text** (`.hbar span`: inset 0, flex centred, padding 0 .5em, .7em = 9.8 px, white, black text-shadow): one TextLabel each side over the whole track height (centred on it), white, UIStroke black Transparency 0.5. Left at x + 5.9 (1 px line + .5em): "HP" / "MP" 9.8 px Bold (`<b>` in a 600 span = 700). Right, right-aligned ending 5.9 before the track end: `950 / 1,320` 9.8 px **Bold** (numbers with thousands commas). CSS gives the value 600; the black text-shadow makes it read bold, so it is drawn Bold (the Status window's "Bold (CSS 600)" rule). The mockup's `tabular-nums` has no Roblox equivalent: "1,320" is ~5 % narrower than in the mockup (proportional "1").

### 3.2 Identity block
Level and title update on level-up and title change only; "EXP xx.x%" updates with the EXP line (`setExp`).

## 4. Slots
### 4.1 Slot build
ImageButton (AutoButtonColor off) sized to the slot box, the image drawn as described. Children, back to front:
1. **Base:** `Slot48` / `Slot59` / `Slot39` (idle) or `…Lock` (locked or empty, see below).
2. **Cooldown overlay:** inside the 1 px line (inset 1), colour (0, 6, 16) B 0.2, radial sweep (§5.1).
3. **Name:** centred on the slot (`.nm2`, grid `place-items:center`), 10.92 px SemiBold `#DFF4FF` T 0.1. Two-letter abbreviation of the skill name (first letters of the first two words, upper case); ultimate "ULT"; potions "HP" / "MP". Hidden while on cooldown.
4. **Cooldown seconds:** centred (`.cdv` inset 0), 11.9 px Bold white, UIStroke black Transparency 0.4. Shown only on cooldown (`ceil(remaining)`).
5. **Key:** bottom-right (`.ky`: right .3em, bottom .15em of its own 8.12 px font, from the padding box inside the 1 px line). Label AnchorPoint (1, 1) at (1, −3.44, 1, −2.22), height = its CSS line box 8.12 × 1.55 = 12.59, right-aligned, 8.12 px Bold `#DFF4FF` T 0.35: Q E R F T / 1 2 3.
6. **Count** (quick slots): top-left (`.ct2`: left .3em, top .1em of its 8.4 px font, inside the line) at (3.52, 1.84), height 8.4 × 1.55 = 13.02, 8.4 px Bold `#DFF4FF`: total of that item in the inventory.
7. **Hover overlay:** `…Hover`, I 1 → 0 on MouseEnter, back on MouseLeave, 0.15 s. Not on locked slots.
8. **No overlay:** `…No`, I 1 normally (§5.2).

**Locked:** skill not learned, empty slot, ultimate not unlocked, or quick slot whose item count is 0. Base image = `…Lock`, I 0.5, and every text in the slot at T 0.5 on top of its own value (key, name, count). Locked slots get no hover.

### 4.2 Effect tray (left of the HP bar)
Mockup `.hpc .tray`: `flex-direction:row-reverse; flex-wrap:wrap-reverse`, so the first (newest) chip sits at the bottom-right, nearest the HP bar, and later rows stack upward.

`Tray`: Frame AnchorPoint (1, 1) at (413, 183), width 175, AutomaticSize Y. UIGridLayout: CellSize (32, 47) (chip 32 + room for the seconds, the mockup's `margin-bottom:1.05em`), CellPadding (6, 6), FillDirection Horizontal, StartCorner BottomRight, HorizontalAlignment Right, VerticalAlignment Bottom, SortOrder LayoutOrder. The newest chip comes first (LayoutOrder = −counter). 4 chips per row (4 × 32 + 3 × 6 = 146 ≤ 175); more rows push the tray up. The bottom row's seconds end at y 183, level with the bars' bottom.

Chip (in its 32 × 47 cell, chip box = top 32 × 32):
- `HUD.Chip` (pad 8) over the chip box.
- Icon `HUD.Effect<Name>` draw 27 × 27 centred on the chip box. ImageColor3 = tint: debuff `#FFB3C1`, buff `#9FFFCB`. Unknown icon → `EffectShield`.
- Drain line: Frame (1, 30) size 30 × 2 (covers the bottom line), colour = tint, Size X tweens 30 → 0 over the remaining time, Linear; restarted on refresh.
- Stacks: "×2" top-right (`.chip .n`: right .18em, top .02em of its 8.68 px font, inside the line), AnchorPoint (1, 0) at (29.44, 1.17), height 13.45, 8.68 px Bold `#F2FBFF`. Empty at 1 stack.
- Seconds: under the chip (`.chip .s`: top 100% of the padding box, left/right −.3em, line-height 1.6), box (−1.77, 31, 35.54, 14.78), centred, 9.24 px SemiBold `#CFEAFF`. ≥ 10 s: `12s` (ceil); under 10 s: `5.2s` (one decimal).
- Pulse: `HUD.ChipPulse` (pad 18) on top, I 0 → 1 in 0.4 s Quad Out (on stack, on refresh, when its card closes, and when no card could be shown).
- Appear: UIScale 0.6 → 1 + chip transparency from 1, 0.18 s Quint Out. Expire: UIScale → 0.7 and fade out, 0.2 s, then destroy.
- No tooltip in this feature.

## 5. Behaviour
### 5.1 Cooldowns
- Dark area = from 12 o'clock clockwise to `remaining / duration` of a full turn (the mockup's conic sweep). The clear part grows counter-clockwise from 12 o'clock.
- Build: the overlay is two halves (left / right), each a ClipsDescendants Frame holding a full-size square Frame (colour (0, 6, 16), B 0.2) with a UIGradient whose Transparency steps from 0 to 1 at 0.5. Rotating the gradient moves the edge through the centre.
- Animate with two chained Rotation tweens, Linear: the left half sweeps during the first half of the cooldown, the right half during the second. No per-frame Lua. The seconds label updates once per second (`task.delay` chain), not per frame.
- Skills: each slot has its own cooldown. Potions: **one shared 5 s cooldown** for all quick slots.
- On finish: overlay hidden, name shown again.

### 5.2 Using a slot
Trigger: click, or hotkey Q E R F T / 1 2 3. Hotkeys only when no System window or menu is open and `gameProcessedEvent` is false (chat, text boxes). Clicks are ignored while the HUD is dimmed.

- Client pre-check for instant feedback: locked, on cooldown, or not enough MP (`mp < cost`) → **no flash**, the System "decline" sound, nothing sent.
- No flash: `…No` overlay I 1 → 0 in 0.135 s Quad Out, then → 1 in 0.315 s Quad In (the mockup's 0.45 s keyframe at 30 %).
- Otherwise fire `HUD.onSlotActivated(slot)`; the combat / item code asks the server (authoritative for MP, cooldowns, item counts) and calls back into the HUD (`startCooldown`, `setVitals`, `setQuick`, `Effects.apply`). A server refusal calls `flashNo(slot)`.
- Test data (`/sysui hud`, from the mockup): Q Rending Strike 80 MP 7 s, E Swift Step 120 MP 30 s (applies buff "Swift Step" 9 s, haste icon, "Movement speed +25%."), R Shadow Veil 200 MP 20 s (buff 4 s, shield icon, "Monsters lose track of you."), F empty, T Eclipse Edge 300 MP 60 s (locked until learned). Quick 1 Healing Potion (buff "Regeneration" 8 s, shield icon, "Restore 3% of max HP every second."), 2 Mana Potion (buff "Mana Flow" 8 s, haste icon, "Restore 4% of max MP every second."), 3 empty. Cast sound: the System "tick".

### 5.3 Status effects
`Effects.apply({ kind: "buff" | "debuff", name, level, duration, icon, desc })`
- **Same name already active:** stacks + 1, timer reset to the new duration, "×n" on the chip and on the card name (" ×n"), chip pulses. If its card is still visible, its 2.4 s restarts. No new card.
- **New:** chip added to the tray (newest first). If fewer than 2 cards are open, a card opens; otherwise the chip pulses instead.
- Card lives 2.4 s, then closes; the chip pulses as it closes. When the effect expires, chip and card (if still open) go.
- Seconds on chips and cards refresh from **one** shared 0.15 s loop over the active effects (only while any exist).
- Sound: the System "tick" on apply and stack.

**Card** (CanvasGroup, 291 wide, AutomaticSize Y; the CanvasGroup is only for its fade):
- Fill: Frame at (1, 1), size (289, h − 2), UIGradient Rotation 90, Color (24, 60, 110) → (8, 20, 44), Transparency 0.40 → 0.34.
- Frame: `HUD.CardFrame` (pad 12), 9-slice, over the card box, above the fill.
- Header at (13, 9), 265 × 24: "[Debuff]" / "[Buff]" 15 SemiBold `#F2FBFF`, left; seconds `5.2s` (one decimal) 13 Medium `#F2FBFF` T 0.2, right, bottom-aligned.
- Light bar at (13, 37), 265 × 33: Frame (215, 242, 255) B 0.83. Drain fill inside, full height, Size X from 1 → 0 over the remaining time, Linear: debuff (255, 95, 125) B 0.7, buff (90, 255, 160) B 0.8. Text 15 Medium `#F2FBFF`, 14 in from each side: name (+ " ×n") left, level ("Lv.2") right.
- Description at (13, 74), width 265, 12 Regular `#D6EFFF`, LineHeight 1.4, wraps. Card height = 74 + 17 × lines + 10 (101 for one line, 118 for two).
- Text glow on header, bar text and description: UIStroke `#82D7FF`, Thickness 1, Transparency 0.75 (ApplyStrokeMode Contextual).
- Open: a ClipsDescendants holder widens from 0 to 291 around the card's centre while GroupTransparency goes 0.7 → 0, 0.22 s Quint Out. Close: GroupTransparency → 1 and 8 px up, 0.22 s Quad In, then destroy.

### 5.4 Dimming
When any System window or menu opens (`SystemWindow` and the menu shell call `HUD.setDimmed(true/false)`):
- Bottom block, identity block + EXP line to 25 % (GroupTransparency 0.75), cards to 55 % (0.45), 0.3 s Quad Out; back to 0 on close.
- `Row`, `Identity` and `Exp` are plain Frames normally. On dim they are reparented into one CanvasGroup (same place) for the fade and stay there while dimmed; after the fade back they return to the plain parent. Cards are already CanvasGroups: set their target transparency, and new cards open dimmed.
- While dimmed: no clicks, no hotkeys. Effects, bars and cooldowns keep updating.

### 5.5 Effects setting
- Full: everything above.
- Reduced: no chip appear/expire scale (fade only), no card widen (fade only), low-HP pulse off (red colour stays), chip pulse kept.
- Off: also no chip pulse and no no-flash animation (show `…No` for 0.3 s instead).

## 6. API (client)
```ts
HUD.setVitals(hp, hpMax, mp, mpMax)
HUD.setLevel(level, title)
HUD.setExp(exp, expMax)    // EXP line + "EXP xx.x%"
HUD.setSkills(slots)       // 5 entries: { id, name, learned } | undefined (Q E R F T)
HUD.setQuick(slots)        // 3 entries: { id, label, count } | undefined
HUD.startCooldown(slot, seconds)   // slot: "Q".."T" | "1".."3" (potions share one)
HUD.flashNo(slot)
HUD.onSlotActivated        // Signal<(slot)>
HUD.setDimmed(dimmed)
Effects.apply(effect); Effects.clear(name)
```
Everything updates on these calls; no polling of player state. The HUD is built once on join.

Test command `/sysui hud`: shows the HUD with the test data above (HP 72 %, MP 90 %, Lv.18 "Gate Walker", EXP 38 %) and local fake casting (MP spent, cooldowns, buffs). Extras: `/sysui hp <0-100>`, `/sysui effect <poison|burn|slow|weak|haste|shield|spam>` (spam = the mockup's 10 effects in 2 s: Poison, Burn, Haste, Poison, Slow, Barrier, Poison, Burn, Slow, Poison, 0.22 s apart; see the mockup's `F.spam` for names, levels, durations and text). `/sysui debug` logs HUD build time and per-update cost.

## 7. Done when
- At 1280 × 720 the HUD lines up with the mockup's v0.17 PC view: HP and MP side by side at the bottom centre, Q E R F + T centred above them (bottoms aligned), 1–3 right of the MP bar, the effect tray left of the HP bar, badge + level + title + EXP % in the bottom-left corner, EXP line on the bottom edge, positions as in §2 (check with `/sysui debug`).
- At 1920 × 1080 (UIScale 1.5), side by side with `docs/ui/ref/hud-mockup.png` (glow aside): every text has the mockup's font weight, size (§8 one factor) and position, and sits centred in its box (§8 font offset).
- Every HUD image is drawn from `Assets.HUD` at its measured box; bars and glows stretch width only; no blurry or stretched art.
- HP is teal and MP royal blue on a dark track, each with its own-colour glow, a 1 px highlight and a 2 px shade; fills, glows and text follow `/sysui hp`; under 30 % the HP bar turns red and pulses.
- Casting runs the radial cooldown with seconds; a locked, cooling or MP-short slot flashes red with the decline sound; potions share one 5 s cooldown and show their counts; a potion at 0 locks its slot.
- `/sysui effect spam`: never more than 2 cards; repeats stack (×n) and refresh instead of adding cards; chips drain and count down, then disappear; the newest chip sits next to the HP bar and the tray wraps upward after 4 chips.
- Opening any System window or menu dims the HUD to 25 % and cards to 55 %, and hotkeys/clicks stop until it closes.
- No per-frame Lua loops in the HUD (only tweens, the 1 s cooldown text chain and the 0.15 s effect loop while effects exist); HUD cost stays well under the 1 ms UI budget in the MicroProfiler.

## 8. Implementation notes (code: `src/shared/UI/HUD/`, test data: `src/client/HUDTest.ts`)
- **One factor:** design px = the mockup's CSS px at the HUD's 14 px em (every em value above × 14), and the one UIScale takes design px to screen px (1.5 at 1920 × 1080). Text follows the same rule through Montserrat's line height: `TextSize = round(px × 1.219)` (`hudTextSize`), with no general minimum (the menus' `cssTextSize` floor of 12 made the 8–9 px key, count and chip texts up to 21 % too big). TextSize is whole, so a size can be up to 0.5 off (≤ 5 %). **Exception:** keys and counts use TextSize 11, not 10: at 1366 × 768 (UIScale 1.067) 10 drew 8.75 px glyphs, under the ~9 px readability floor; 11 draws 9.6 px there (9.0 at 1280 × 720, 13.5 at 1080p, ~10 % above the mockup). EXP % (TextSize 12, 10.5 px at 1366 × 768) and the chip texts (11, 9.6 px) need none.
- **Text boxes:** each label's box is the mockup's CSS line box (font-size × line-height; 1.55 unless the CSS sets one), placed where the CSS places it, TextYAlignment Center. CSS centres the glyphs in the line box with equal half-leading, as Roblox does, so the same box gives the same placement.
- **Font offset:** Montserrat draws lower in Roblox than in the browser: on hud-game.png against hud-mockup.png the HP label, slot names, keys and identity text sat 1.3–2.6 design px low, and on status-game.png "Reset all stats" ~2 px low. The offset doesn't grow with the font: the Status window's 58 px level number sits as low as its 12 px "LEVEL" (gap / cap height 0.377 in game, 0.365 in the mockup; a 0.141 em offset would have put "18" ~8 px low). So it is one fixed amount for every size and window: `Theme.MONTSERRAT_RAISE` = 1.5 design px. HUD labels are drawn that much above their CSS box (`hudText`); System window and menu labels get it as an even UIPadding (−1.5 top, +1.5 bottom, `raiseText`), so layouts and auto sizes don't change.
- **Letter-spacing:** Roblox has none; `spaced()` adds thin / hair spaces, which can't draw less than ~0.05 em. The mockup's .04em (EXP %) and .05em (slot names) therefore draw as 0 (EXP % ~3.5 px, 6 % narrower than the mockup).
- **Styles:** `HudText` / `HudColors` in `HUD/HudTheme.ts` (Theme.ts stays under ~300 lines). Glows are in `Theme.Glows` (`HudLevel`, `HudBar`, `HudCooldown`, `HudCard`). HP / MP / low-HP / EXP bar colours are `Theme.VitalColors`, shared with the Status window's capsule bars. The slot name keeps the mockup's `.05em` letter-spacing.
- **API names:** `Effects.apply / clear` is `StatusEffects.apply / clear` (exported from `shared/UI/HUD`), because `Effects` is already the Full / Reduced / Off setting. `level` is a number ("Lv.{n}" from Strings). Skill entries take an optional `cost` (MP) for the client pre-check.
- **Dimming:** `Screen.setDim` (called by the notification queue and the menu shell) notifies `Screen.onDimChanged`, which calls `HUD.setDimmed`. The fade group is a 420 px strip so up to 7 tray rows (28 effects) aren't clipped while dimmed.
- **Low HP pulse:** fill 0 ↔ 0.4, glow 0.3 ↔ 0.58 (the same ×0.6 opacity as the fill, like the mockup's `opacity .6` on the fill and its shadow).
- **Fill glows:** never drawn narrower than their two 20 px caps (only visible below ~9 % HP / MP).
- **Visibility:** the HUD is built on join but hidden until `HUD.setVisible(true)` (`/sysui hud` does that).
- **Debug:** `/sysui debug` (on) prints the HUD's build time, every slot / bar / tray box against §2.1, the identity block against §2.4, the bar text and slot Q / T / 1 key, name and count boxes against their CSS boxes (drawn raised), and every HUD text style (TextSize, drawn em, on-screen px at the current UIScale, weight, box, raise). While debug is on, each API call logs its cost.
- **Preload:** images marked `phoneOnly` in `Assets` (`HUD.BarMP`, `HUD.FillGlowMP`) are not preloaded on PC.

## 9. Next art pass
- Re-export `HUD_BarHP.png` with darker glass: (2, 7, 18) at 86 % (now (3, 11, 26) at 62 %). Then delete the glass Frame in `Vitals.ts` (§3.1).
