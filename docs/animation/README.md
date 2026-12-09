# Character animation (dagger, reverse grip)

Branch: `feature/animations`. All animation is code in `src/`, so there are no animation IDs to upload and no ownership problems if the place moves to a group.

## Controls (PC first, gamepad mapped)

| Action | Key | Gamepad |
|---|---|---|
| Move (run by default, 18) | WASD | Left stick |
| Sprint (hold, 28) | Left Shift | L3 (toggle) |
| Walk toggle (9) | C | — |
| Shift-lock toggle (camera over the shoulder, body faces the camera, crosshair) | Ctrl | — |
| Jump | Space | A |
| Dash (~27 studs, in move direction) / Backstep (~15 studs, no input) / one air dash | Q | B |
| Dagger combo, 4 steps, buffered | Left Mouse | X / R2 |
| Heavy: crouch into a rising slash with a hop (1.6 s cooldown) | Right Mouse / R | Y |
| Flurry: two stabs and an outward cut (M1 → M2, or after Rush) | Right Mouse after 1st/2nd light hit | Y |
| Cross Cut: an X of two diagonal cuts (M1 ×3 → M2) | Right Mouse after 3rd light hit | Y |
| Rush: passing low cut that carries you forward; the combo continues from step 2 | Left Mouse while sprinting | X / R2 |
| Air Slam: blade raised, dive straight down, shockwave on landing (once per jump) | Left or Right Mouse in the air | X / Y |
| Shadow Step skill: throw the dagger at a mob, blink behind it, two cuts, hop back (8 s cooldown, see `docs/skills/README.md`) | E | R1 |

Roblox's own Shift-lock is turned off so Shift can sprint (`Move.DisableShiftLock` in `src/shared/Anim/Config.ts`). The custom shift-lock on Ctrl replaces it (`src/client/Anim/ShiftLock.ts`). Visual effects are described in `docs/vfx/README.md`.

## What's animated

- **Idle**: relaxed stance with breathing and a slow weight shift. For 4 s after any action it blends into a low **guard** stance with the dagger forward.
- **Walk, run, sprint**: procedural cycles sharing one phase, blended by actual speed, so speed changes never pop. The run leans forward with the free arm pumping and the dagger arm trailing low; the sprint is a full anime sprint, body pitched hard forward, both arms swept straight back and the blade lying back along the arm.
- **Lean and turn**: the body leans into acceleration and into turns, and the hips face the travel direction. Moving backward plays the cycle in reverse.
- **Jump**: knee-tuck rise, apex, arms opening while falling, and a landing crouch scaled by impact speed.
- **Dash**: low forward burst with violet afterimages and an FOV kick. **Backstep**: hop back into a crouch.
- **Combo**: hook slash (right to left), rising backhand, low 360° spinning cut, then an overhead plunge into a deep lunge with camera shake.
- **Heavy**: deep crouch, then an upward slash with a small hop.
- **Branches** (`Clips/Branches.ts`): Flurry and Cross Cut replace the heavy when M2 follows light hits (shared 0.9 s cooldown, no heavy cooldown used); Rush replaces the first light hit while sprinting; Air Slam replaces any attack in the air.

## How it works

`client/Anim/CharacterAnimator.ts` writes `Transform` on the 15 R15 joints every frame (`RunService.PreSimulation`):

1. **Locomotion layer** (`Locomotion.ts` + `Gaits.ts`): idle, guard, walk, run and sprint come from velocity, and the airborne poses come from a ground raycast. This works for remote players and NPCs too.
2. **Action layer** (`Clip.ts`, `Clips/`): one keyframed clip on top, with per-key easing (`Ease.ts`) and fade-in from wherever the previous action left each joint. Clips can let the legs keep following locomotion while moving (`legsFollowMove`).
3. **Springs** (`Spring.ts`): every joint goes through a slightly underdamped spring. Keys flow into each other with follow-through: wrists and the head are looser, legs stiffer. Clips raise spring stiffness while they play (`snap`), so strikes stay crisp. Tune it in `SPRING` at the top of `CharacterAnimator.ts`.
4. **Spin** is applied after the springs, so the 360° cut never unwinds.

Clip events (`trailOn`, `trailOff`, `hit`, `lunge`, `hop`, `shake`) are the markers. The blade trail is toggled on every client. Lunges, hops and shake run only on the local player.

Both joint types are supported: `Motor6D` and `AnimationConstraint` (`AvatarJointUpgrade`, which is what your place uses at runtime). Roblox's default `Animate` script is removed only once all 15 joints are found. A rig that can't be driven keeps the default animations and logs a warning.

**Networking.** The local client plays an action immediately and sends `AnimRemotes/Action` with the action name. The server (`server/anim.server.ts`) checks the name against a whitelist, rate-limits it with a token bucket, and relays it to the other clients. Those clients play the same clip and draw dash afterimages. Locomotion needs no network traffic because it comes from replicated physics.

> The `hit` event is a cosmetic hook only. When damage is added, resolve hits on the server with its own timing and hitboxes. Never trust a client's marker as proof of a hit.

**NPCs**: tag any R15 model with `AscendAnimated` (CollectionService) and every client animates it.

## Dagger model

`Weapon.ts` builds a dark double-edged dagger with faint violet edges in the right hand, reverse grip (blade out of the pinky side). To swap in modelled art with no code change, add a Model at `ReplicatedStorage/AscendAssets/Weapons/Dagger`. It needs a part named `Handle` at the grip centre with the blade along +Z, and attachments `TrailBase` and `TrailTip` on the blade.

## Tuning

| What | Where |
|---|---|
| Speeds, stride lengths, dash speed, time, cooldown | `src/shared/Anim/Config.ts` |
| Combo buffer, reset window, heavy and branch cooldowns, Rush minimum speed | `Combo` in the same file |
| Gait poses | `src/client/Anim/Gaits.ts` |
| Attack and dash poses, timings, events | `src/client/Anim/Clips/` |
| Joint springs (smoothness and overshoot) | `SPRING` in `CharacterAnimator.ts` |
| Joint axis cheat sheet | top of `src/client/Anim/Pose.ts` |

**Posing aid**: in a play test, set the string attribute `AnimFreeze` on your character (for example `Slash1@0.19`) to hold that clip frame. Clear the attribute to resume.

## Build

```
npm ci
npx rbxtsc -w     # compile to out/
rojo serve        # sync to Studio
```

The roblox-ts setup (package.json, tsconfig, default.project.json) is identical to `feature/system-ui`, so the two branches merge cleanly. Entry scripts are `anim.client.ts` and `anim.server.ts`.

## Known limits and next steps

- Feet are not IK-planted: on slopes and stairs they follow the cycle, not the ground.
- No hit reactions, block or parry yet, and no sounds (those need uploaded audio IDs).
- Mobile buttons are not built yet.
