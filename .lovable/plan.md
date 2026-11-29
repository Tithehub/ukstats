# One-level Aim High, Vote Lowe with the Big Christmas Present Prize

## What changes for players
1. **One game, no level buttons.** Easy / Normal / Hard are replaced by a single journey that gets harder the further you fly.
2. **A long, gentle start.** The opening stretch is easier than today's Easy (slower, wider gaps, fewer rivals) and stays that way for a good while, so new players get a proper run before it bites.
3. **Then medium, then hard.** Difficulty rises smoothly with distance, never in a sudden jump.
4. **One leaderboard.** Everyone competes on the same board, and the top of it on 25 December wins the Big Christmas Present.

## How the difficulty rises

```text
London ────────────────► Manchester
0%            45%            75%          100%
|  very easy   |  → medium    |  → hard     |
   boss 1 (15%)     boss 2 (50%)    final boss (85%)
   2 hits           3 hits          4 hits
```

- First 45% of the journey: very easy (about 60% of normal speed, the widest gaps, fewest rivals).
- 45% to 75%: eases up to today's Normal.
- 75% to the end: climbs to today's Hard.
- Three lives for the whole run, with the short protection after a hit that Easy has now.
- The journey is made about half as long again, so a full run lasts longer and the easy opening is roughly a minute and a half.
- Bonus characters, TV Licence men, FINISH THEM and Christmas presents all stay as they are.

## The Big Christmas Present Prize
- **Who wins:** the player at the top of the new single leaderboard at the end of 25 December (London time).
- **What they win (all three):** a shout-out from @ukstatsglobal and a free UKStats Christmas sponsor slot; a mystery Christmas present sent by you; and a Christmas Champion badge by their name on the leaderboard.
- **Fair start:** the prize board starts empty when this goes live. Old Easy / Normal / Hard scores were played under different rules, so they are kept but not counted (see below).
- **Tie:** the score set on the earlier day wins.
- **Where it's announced:** a prize notice with a countdown above the game and on the leaderboard, a line in the "Play the Christmas edition" pop-up, and on the Aim High card on the games page.
- **Short rules shown under the notice:** one winner; scores must be really played and UKStats may remove any that weren't; winner contacted through their UKStats account email; the sponsor slot follows the normal sponsor approval and banned categories.
- **After the 25th:** the notice changes to "Christmas Champion: [name]" and the badge stays by their name while the Christmas edition is on. Switching to Normal game on the Agents page removes the Christmas notice; the one-level game stays.

## What you do by hand
Nothing on the site sends the prize. The Agents page will show the current leader and, after the 25th, the winner with their account email (visible to admins only) so you can contact them, post the shout-out, set up their sponsor slot and send the present.

## Old scores
- Existing Easy, Normal and Hard scores stay saved and are not deleted.
- The main leaderboard shows only the new single game. A small "Earlier levels" view keeps the old three boards readable.

## Unchanged
- The X share wording you dictated, the theme tunes, thumbnails and the mascot.
- Sign-in to save scores, one best score per player per London day, and scores labelled as unchecked.

## Steps
1. Rework the game so difficulty comes from distance instead of a chosen level; lengthen the journey; three lives throughout.
2. Update the score check so the highest believable score matches the new single game.
3. Replace the level picker and per-level boards with the single board, the prize notice, countdown, rules and champion badge.
4. Add the prize line to the pop-up and the games page card; update the Agents page boards and add the leader / winner contact line.
5. Update the game's tests for the difficulty ramp, lives, prize dates and tie rule, then play it through on desktop and phone as a test player and remove the test scores.

## Technical details
- `src/lib/lowes-mission.ts`: add a pure `levelAt(progress)` that interpolates speed, gap, rival rate and tape rate between an "opening" preset (speed 0.6, gap +80), today's `normal` and today's `hard` at the 45% / 75% marks; `step` reads it each frame instead of `LEVELS[s.difficulty]`. Boss HP by boss index (2, 3, 4); FINISH taps by boss index (6, 8, 10). `JOURNEY` 24000 → 36000; `lives` always 3. `licenceEarliestSeconds` and `maxPlausibleScore` use the fastest speed in the ramp as the upper bound.
- Scores are stored in `arcade_scores` / `arcade_runs` with `difficulty = 'journey'` (text column, no schema change); `startArcadeRun` / `submitArcadeScore` accept only `journey`. Old rows keep `easy` / `normal` / `hard`.
- Prize dates live in a pure `src/lib/christmas-prize.ts` (`PRIZE_END = 2026-12-25`, start = launch day, `prizeOpen(londonDay)`, tie rule) with tests.
- Winner lookup needs an end date: one migration replaces `arcade_leaderboard` with a version taking an optional `_until date` (same grants, still security definer returning display names only). The admin contact line comes from an admin-gated POST server function, never from the public function.
- UI: `LowesMission.tsx` (remove picker, HUD, result line, local best key), `ArcadeLeaderboard.tsx` (single board, notice, badge, "Earlier levels"), `ChristmasGamePopup.tsx`, `games.index.tsx`, Agents games panels in `agents.functions.ts`.
- Record the single-level rule and the prize in `src/lib/AGENTS.md` and project memory.

## Optional ideas
- Limit the prize to UK addresses, or name the mystery present in advance.
- A daily "today's leader" post draft for X in the Marketing panel to keep the race visible.
