# Menu frame art (export spec)

Why: `Shared_BackGlass` and `Shared_PanelGlass` were cut at notification size (panel 520 wide) and are 9-sliced.
At the menu size (Status panel 1010 × 533, window 1136 × 617) Roblox pulls their thin slice centres far past what the art can take:

| Image | Notification (520 × ~300) | Status (1010 × 533) |
|---|---|---|
| BackGlass centre band | 1.0× wide · 3.1× tall | **11.7× wide · 7.0× tall** |
| PanelGlass centre band | 1.0× wide · 2.4× tall | **3.2× wide · 5.1× tall** (bottom ruler ticks spread and thicken) |
| Side slab middle band | 3.0× tall | 6.9× tall |

**Status: done.** The four PNGs below are exported, checked and uploaded: sizes exact, both bands uniform, and the halves identical at the seam. They're wired in through `LayerOptions.menuArt` (`Layers.ts`). The slabs need no new art. They repeat their 120 px scanline band at natural size (`Builder.vRepeatImage`) instead of stretching it. Notifications keep the Shared art.

## New PNGs (menu windows only; notifications keep the Shared art)

Draw each image whole at the sizes below, then split it down the vertical centre line into a left and a right half. A whole image would be over Roblox's 1024 px upload limit, and Roblox would downscale it. Scale 1.5 = PNG px per design px, the same as the Shared glass art.

| File | Covers (design px) | Whole image (PNG px) | Each half (PNG px) |
|---|---|---|---|
| `Menu_BackGlassL.png` / `Menu_BackGlassR.png` | back glass box 1128.5 × 583 (window inset 3.74 / 17, same as now) | 1692 × 874 | 846 × 874 |
| `Menu_PanelGlassL.png` / `Menu_PanelGlassR.png` | panel box 1010 × 533 | 1516 × 800 | 758 × 800 |

The content is the same as the Shared versions, drawn at this size rather than stretched: wisps, circuit stubs, sparkles and slab cut-outs for the back glass. The panel glass keeps its corner readouts, inner rule at 0.42 em, bottom ruler ticks and centre glow.

**Stretch bands.** Other menus may be wider than Status, and short screens clamp the panel height. Each half therefore keeps two plain bands that the code may stretch without visible smearing. Nothing else in the image is stretched.
- **Seam band:** the 60 px column at the split edge of each half is horizontally uniform. Copy one column across all 60 px. On the panel glass, pick a column with no ruler tick.
- **Middle band:** the 60 px row band at mid-height (PNG y 407–467 for the back glass, 370–430 for the panel glass) is vertically uniform. Copy one row down all 60 px. Keep readouts, sparkles and circuit stubs out of it.

Both halves must match pixel for pixel at the seam: same colours, same alpha, no glow fading toward the cut.

## After export
1. Put the four PNGs in `docs/ui/art/`, run `python tools/measure-art.py --prefix Menu_`, and upload them.
2. Send the four asset IDs. Code then adds them to `Assets.Menu` with `slice` = the two bands. Each half becomes one Slice image whose slice centre is the seam band × middle band. The menu layers place the halves side by side in the current back-glass and panel-glass boxes, and the wide-slice stopgap goes.
3. Check with `/sysui debug` on `/sysui status`: the back glass and glass halves meet at the window centre with no seam, and the layout log shows each half at its natural size (±1 px) at 1280 × 720.
