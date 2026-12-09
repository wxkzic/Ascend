# Combat and movement VFX

All effects are client-side and cosmetic. Every client plays them for every rig, triggered by the same clip events as the animation (`hit`, `hop`) and by action starts. Code is in `src/client/Vfx/`; textures are drawn by `vfx/textures/textures.py`.

## Style

- **Palette** (`Kit.ts`): white, lavender, violet, indigo, near-black ink, plus a grey-violet dust. Nothing outside it.
- **One emit per hit.** Layers die at different times: white edge and bling first (~0.1 s), then the violet crescent (~0.25 s), then sparks walking along the arc (0.03 s apart), then the dark twin and dust.
- **Light:** a combo hit is about 8–14 small emitters, created and removed per hit. Wind trails change properties only when the speed tier changes, never per frame.

## Per move

| Move | Effect |
|---|---|
| Slash 1 (hook) | Flat crescent in front, rolled 22°; sparks walk the arc; bling at the blade tip; small splash |
| Slash 2 (rising backhand) | Crescent tilted 38° the other way, same layers |
| Slash 3 (spin cut) | Front crescent, then a big back crescent with a ground shock ring and dust |
| Slash 4 (plunge) | Diagonal vertical crescent, thrust streak forward, ground ring and dust where the lunge lands |
| Flurry | Thrust streak, glint and small splash on each stab, then a flat outward crescent |
| Cross Cut | Two diagonal crescents on a plane facing the camera, crossing into an X, with a big glint at the crossing |
| Rush | Kick-off dust and wind rings, then a wide low crescent left behind as you pass |
| Air Slam | Glint on the blade in the air; on touchdown a vertical crescent, a big shockwave ring, splash and dust |
| Heavy | Charge glint on the blade during the windup, ground ring and splash at the hop, big rising crescent with bling |
| Dash / Backstep | Wind rings left where the dash began, speed lines, wind arcs, kick-off dust and ground ring; violet afterimages; stronger wind trails for 0.45 s |
| Run / Sprint | Thin wind streaks off the hands, feet and back (faint when running, clear when sprinting); wind arcs peel off the torso while sprinting |
| Hard landing | Ground ring and dust, scaled by impact speed |

Crescents are flat (`VelocityPerpendicular`) particles aimed from code by `flatAim` in `Kit.ts`. Engine rule, checked in Studio: the sprite's up is world-up projected onto its plane (−Z for a horizontal plane), and +Rotation turns it clockwise seen from the normal side. Crescent placement per move is the `SHAPES` table in `Shapes.ts`. A crescent whose plane contains the camera's view direction is invisible (edge-on): moves seen from behind need planes that face back toward the camera, like the X-cut.

## Crosshair and shift-lock

- `src/client/UI/Crosshair.ts`: a 4 px dot cradled by a thin open "V" just below it (2×7 px arms at 42°), shown while shift-lock is on. The V opens and drops on each attack; both flash violet on hit frames. It scales with screen height (`h/1080`, kept between 1 and 1.5).
- `src/client/Anim/ShiftLock.ts`: Ctrl toggles it. The mouse locks to the centre, the camera moves over the right shoulder, and the body turns with the camera except while a dash carries it.

## Textures: preview vs upload

10 textures in `vfx/textures/out/` (8 single images, 2 flipbooks: Dust, Splash).

- **Studio preview (now):** `python vfx/textures/install_local.py` copies them into Studio's content folder; they load as `rbxasset://textures/ascend/...`. This works **only in Studio on this computer**. Rerun it after a Studio update, and restart Studio after redrawing.
- **Before players can see them:** upload the 10 PNGs under the account or group that owns the game, then paste each `rbxassetid://` into `UPLOADED` in `src/client/Vfx/Textures.ts`. Without that, live servers show nothing for these effects (the blade trail and afterimages still work).
- Redraw: `python vfx/textures/textures.py`.

## Dev aids

- `workspace:SetAttribute("VfxHold", true)` keeps effect parts alive for 30 s, so particles frozen with `TimeScale = 0` can be inspected.
- Combine it with the animation freeze (`AnimFreeze = "Slash1@0.2"` on the character).
