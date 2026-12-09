# Skills

## Shadow Step (E / R1)

Throw the dagger at a mob, vanish, reappear behind it, two cuts, hop back. About 1.3 s, 8 s cooldown, range 42 studs.

| Time (s) | Beat | Body | Camera | Effects |
|---|---|---|---|---|
| 0.00 | Start | Squares up to the target, coils, dagger drawn back | Eases to a wide over-the-shoulder shot, FOV 60 | |
| 0.24 | Throw | Whips the arm through | Pushes in toward the target, slight roll, FOV punch, light shake | Spinning dagger flies to the target (0.14 s) and sticks with a glint and splash |
| 0.36 | Vanish | Body hidden | Holds | Violet afterimage, ink smoke, ring, needles |
| 0.40 | Blink | Teleported behind the target, facing it | Fast whip to a tilted profile shot of both, on the side the camera was already on | |
| 0.42 | Appear | Crouched, blade back | | White flash, ring, glint; dagger returns to the hand |
| 0.56 | Hit 1 | Horizontal cut into a 360° spin | Shake | Crescent, target hit flash, splash |
| 0.72 | Hit 2 | Rising cut | Big shake, FOV punch in, impact frame (contrast/tint + blur) | Big rising crescent, glint and splash on the target, ground ring; 0.09 s hit-stop |
| 0.86 | Retreat | Tucked hop back (~9 studs) | Back-diagonal shot with the target in view | Wind rings, dust, afterimages |
| ~1.1 | End | Lands in guard; control returns | Handed back to the normal camera, blended over 0.35 s | |

- **Targeting** (`Anim/Targeting.ts`): the living non-player humanoid within range, at most 50° off the camera's look, with a clear line of sight. Closest to the crosshair wins, then distance. With no target the skill does not start and the crosshair blinks grey.
- **Landing spot**: 3.4 studs behind the target (opposite its facing), pulled in if a wall is there, snapped to the ground.
- **While casting** you can't move, dash or attack; inputs are buffered for after it.
- **Damage** (`server/skills.server.ts`): the client plays everything at once; the server checks the cooldown, that the target is a living non-player humanoid within range, and at each hit time that you are actually next to it (waits up to 0.6 s for the teleport to replicate). 12 + 26 damage. Players are never damaged.
- **Other players** see the full skill: the target travels with the action, and their clients place the dagger, bursts and crescents from it.
- **Mobs**: any Model with a Humanoid and a HumanoidRootPart (or PrimaryPart) works as a target. Tag it `AscendAnimated` if it is R15 and should use the procedural animation too.

Tuning: `ShadowStep` in `src/shared/Anim/Config.ts` (range, cooldown, damage, beat times, retreat speed). The beat times drive both the clip and the server's damage timing. Camera shots are in `src/client/Anim/SkillCamera.ts`, the pose keys in `src/client/Anim/Clips/Skills.ts`.

### Building more skills from this

- Clip events `throw`, `vanish`, `blink`, `appear`, `retreat`, `hitstop` are generic beats; `CharacterAnimator.hitstop()` freezes the action clock.
- `SkillCamera` takes named shots (`begin`, `cut`, `finish`); a new skill adds its shots to `desired()`.
- `Fx.impactFrame()` and `Fx.setFovOverride()` are reusable.
