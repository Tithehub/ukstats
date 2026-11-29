# Aim High, Vote Lowe: easier play and TV Licence bonus encounters

## Easier to enjoy for longer
- Start new players on **Easy**, while keeping Normal and Hard available and their existing challenge settings unchanged.
- Make Easy slower: speed multiplier **0.70** instead of 0.82, and widen its obstacle gaps by another **25 game pixels**.
- Give Easy **three lives**. A collision costs one life rather than immediately ending the run; safely reposition Rupert, clear nearby hazards and grant **two seconds of protection**. The third collision ends the run. Normal and Hard retain one-hit endings.
- Show a compact lives indicator without covering the flight path or the real-statistics strip. Keep existing boss health and bonus-character rewards.

## New TV Licence encounter
- Use your suggested **TV Licence men alternative**, rather than a burning or collapsing BBC building.
- Create original cartoon licence collectors with oversized heads and clipboards, matching the game's existing artwork. Use your image as a reference for the BBC frontage, not as a copied background or a source of factual claims.
- Add an intact, cartoon BBC frontage to the London scenery, behind the gameplay.
- Include **two optional licence-collector encounters in the London opening**, away from boss fights. Missing them costs no life and does not block progress.
- A successful hit defeats the collector with a non-graphic slapstick retreat and awards **100 points**. It opens a brief **RIP THE LICENCE!** opportunity: one more tap or Space press triggers Rupert tearing a cartoon “TV LICENCE” paper into confetti for **200 extra points**.
- Hold the world still and protect Rupert during the short rip animation; resume safely afterwards. The complete encounter earns **300 points**, keeping Starmer's 500-point reward the largest character bonus.
- Keep the existing power punch, FINISH THEM boss move, Rule Britannia music toggle and real-statistics banner.

## Scores and compatibility
- Preserve saved scores and the separate Easy, Normal and Hard leaderboards; do not reset or fabricate entries.
- Keep account requirements, one-use server-timed runs and the higher-score-only daily replacement rule.
- Extend the score allowance only for the two new encounters, gated by the earliest distance/time at which they can actually occur. Do not weaken the existing impossible-score checks.

## Technical details
- Extend the pure game engine in `src/lib/lowes-mission.ts` for lives, temporary protection, encounter timing and one-time rewards; render artwork and moves in `LowesMission.tsx`.
- Use original sprites/background additions and the existing project asset flow. If image generation refuses a design, report it and hold that artwork rather than silently replacing it.
- Keep changes limited to this game, its assets, score validation tests and relevant project guidance/roadmap. No changes to other games, site popups, funding or statistical feeds.

## Verification
- Add and run tests for three Easy lives, two-second protection, safe recovery, unchanged Normal/Hard deaths, one-time 100/200-point rewards, missed encounters, boss separation and score limits.
- Play through the opening as a signed-in player on desktop and phone: verify the collector hit, licence rip, life loss/recovery and score read-back through the leaderboard.
- Check full-screen play, artwork loading, readable HUD/statistics, and no new runtime errors. Use a deterministic test setup to check later bosses and existing finishers.