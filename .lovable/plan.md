# Three bonus characters for Aim High, Vote Lowe

## Step 1 — designs first (nothing goes into the game yet)
I'll draw the three characters in the same big-head cartoon style as the current rivals and send you one design sheet showing all three side by side, next to an existing rival for scale. The game is not changed until you approve the designs or ask for changes.

| Character | Design | Suggested in-game name |
| --- | --- | --- |
| Keir Starmer | A see-through, pale blue-white ghost: his grey quiff, glasses and suit collar and tie on top, fading into a wispy ghost tail instead of legs, with a faint glow. | GHOST OF STARMER |
| David Cameron | A small pink pig that still clearly has David Cameron's face and neat side-parted hair: pig snout, ears and curly tail, wearing a navy suit jacket and blue tie. Smaller than the other characters. | LITTLE PIG CAMERON |
| Tony Blair | A red devil with Tony Blair's wide grin and hair: small horns, pointed tail, a pitchfork, dark suit with a red tie. | TONY THE DEVIL |

The names are suggestions in the style of the existing nicknames — tell me if you want different ones.

## Step 2 — after you approve the designs
Add them to the game as bonus characters. They are semi-bosses: bigger moment than a normal rival, but they only ever give points — they never hurt you or end the run, and missing one costs nothing.

- **How they appear:** one at a time, at random points between the boss fights, announced with a "BONUS!" flash and the character's name. Each drifts across the screen and leaves if not hit.
- **Little Pig Cameron — 150 points.** Trots along low and fairly slowly; the easiest to hit.
- **Tony the Devil — 250 points.** Swoops up and down in a wave; medium difficulty.
- **Ghost of Starmer — 500 points, the biggest prize.** Hardest to hit: he's fast, zig-zags, and fades in and out — he can only be hit while he's solid, not while he's faded. He also turns up least often.
- For comparison: a normal rival is 50 points and beating a boss is 300.
- A hit shows the points popping up and counts on the score screen as "Bonus characters".
- Works the same on all three levels (Easy, Normal, Hard), a little faster on Hard.

### Leaderboard
The top-score limit that stops impossible scores being saved will be raised to allow for the bonus points, so genuine high runs still save. Scores stay "one best per level per day", labelled unchecked, as now.

## Technical details
- New sprite PNGs in `src/assets/games/dash/` (starmer-ghost, cameron-pig, blair-devil), generated to match the existing sprites, transparent background.
- `src/lib/lowes-mission.ts`: `BONUS` definitions (id, name, points, radius, speed, motion, spawn weight), `bonus: Bonus | null` and `bonusPoints` in `State`, spawn/move/hit logic in the pure step function (seeded like other spawns; none during a boss fight), Starmer's solid/faded phase gating hits, `score()` adds `bonusPoints`, `maxPlausibleScore` raised by a capped bonus allowance tied to run length.
- `src/components/games/LowesMission.tsx`: load and draw the three sprites (ghost drawn with varying opacity), "BONUS!" banner, points pop-up, score-screen line.
- `src/lib/arcade.functions.ts`: no rule change beyond the new cap.
- Tests in the existing lowes-mission test file: each bonus awards its points once (150 / 250 / 500), Starmer cannot be hit while faded, a missed bonus costs nothing, bonuses never end the run, and the raised cap still rejects implausible scores.
- Update the game rule in project notes (AGENTS.md) for the bonus characters and new cap.
