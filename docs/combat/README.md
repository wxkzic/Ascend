# Combat and training mobs

## Training mobs (Shades)

`src/server/mobs.server.ts` spawns dark R15 figures with violet eyes. They stand still, turn to face the nearest player within 45 studs, take hits, dissolve on death and respawn after 4 s. 120 HP each.

- **Where:** every BasePart in a Workspace folder named `MobSpawns` (its position and facing). Without that folder, four spawn in a line about 26 studs in front of the SpawnLocation.
- Tagged `AscendMob` (can be hit) and `AscendAnimated` (procedural animation, no dagger).

## Damage

The client animates at once; the server decides all damage. Players are never damaged.

- **Combo and moves** (`src/server/combat.server.ts`): each move's hits come from `src/shared/Combat/Hits.ts` (time, damage, reach, cone, knockback). At each hit time the server takes the attacker's current position and hits every mob in the cone. Air Slam damages around you when you land. The server limits attack rate and move cooldowns.
- **Shadow Step** (`src/server/skills.server.ts`): see `docs/skills/README.md`.
- The client warns at startup if a clip's hit frames drift from `Hits.ts`. Change both together.

| Move | Damage | Reach | Cone (half-angle) |
|---|---|---|---|
| Slash 1 / 2 | 8 / 8 | 7.5 | 70° |
| Slash 3 (spin) | 6 + 7 | 8 | all around |
| Slash 4 (finisher) | 14 | 9 | 60° |
| Heavy | 20 | 8.5 | 75° |
| Flurry | 5 + 5 + 10 | 7.5–8 | 50–75° |
| Cross Cut | 10 + 16 | 8–8.5 | 65° |
| Rush | 12 | 10 | 80° |
| Air Slam | 18 on landing | 9 | all around |
| Shadow Step | 12 + 26 | target only | |

## Feedback on hit (client, `src/client/Combat/MobFx.ts`)

Driven by the mob's health changing, so it only shows server-confirmed damage: white hit flash, a short flinch animation (`Clips/Reactions.ts`), and a floating damage number (`UI/DamageNumbers.ts`, violet-tinted for 14+). On death: a shadow burst and the body fades out.
