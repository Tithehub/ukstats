# Restore UKStats services after the outage

Scope confirmed: restore stats, games, globe, stream, reports, sponsorship and rental. Donations and crypto stay paused.

## What I checked today (29 Nov, 17:10)

Working now:
- Home page, games, globe, broadcast frame, reports, sponsors and rent pages all load on ukstats.co.uk; stats.solutions loads.
- Flights and the video feed on the globe refreshed within the last few minutes.
- All nine scheduled jobs are still switched on, and all six update addresses on the live site answer.
- Sponsorship is open and donations are paused in the site settings, as intended.

Stopped or out of date:
- Daily statement, daily PDF report, schools, councils and world wellbeing updates: last ran 16 Nov.
- UK register snapshot, small boats, world rankings, news and police reports: last refreshed 13 Nov.
- Travel warnings: 15 Nov. Migration layer and most country pages: 12 Nov.
- Overnight agent team and marketing drafts: last ran 12 Nov.
- No quiz or arcade scores saved since 15–16 Nov.

Not yet known:
- Why the UK register snapshot did not refresh when the home page was opened today.
- Whether the two oldest scheduled jobs (daily statement, overnight agents) still point at the right address; their settings cannot be read, and the agent team stopped four days before everything else.
- Whether the live site is running the latest version (banner, music and stats strip changes for the game).

## Steps

1. Catch up every scheduled update once, in order: schools, councils, world wellbeing, daily report, daily statement, overnight agents. Confirm each wrote a fresh dated entry.
2. Refresh the on-demand snapshots by opening each area on the live site: UK register, small boats, world rankings, travel warnings, migration, news reports, and each country page. Confirm each snapshot's date moves to today.
3. For anything that does not refresh, read the live site's error log, find the cause and fix it. The UK register snapshot is first, since it should have refreshed already.
4. Replace the two oldest scheduled jobs with fresh ones of the same name and timing, so their target is known and visible. This avoids a silent failure if they still point at an old address.
5. Check games end to end: sign in, play a quiz round and an arcade round, confirm the score saves and the leaderboards load.
6. Check the stream: broadcast frame runs, the running order follows the clock, and the saved live stream ID still plays.
7. Check sponsorship and rental: start a sponsor checkout and a rental checkout and confirm they reach the payment page (no payment made). Confirm the donations notice still shows and crypto addresses stay hidden.
8. Publish the latest version if the live site is behind.
9. Report back with a short list: each service, its latest update date, and anything still waiting on you.

## Left unchanged

- No figures are edited or backfilled by hand. Missed days are simply skipped; each figure keeps its publisher's own date.
- Missed daily PDF editions (17–28 Nov) are not recreated unless you ask.
- Donations and crypto remain paused.
- X posting still waits on you pressing Check login next to X on the Marketing panel.

## Technical details

- Managed schedules 3–9 target `/api/public/*-tick`; jobs 1 (`ukstats-daily-statement`) and 2 (`ukstats-overnight-agents`) are legacy with no target metadata. Step 4 deletes and recreates them with `create_http_schedule` (`30 6 * * *` and `0 1 * * *`) once their intended routes and bodies are confirmed from the code; if job 1 duplicates job 3 (`outreach-tick`, same time), keep only one.
- Catch-up runs go through the same tick routes with the cron credential, not through direct table writes.
- Freshness evidence: `payload_cache.updated_at`, `metric_snapshots`, `daily_briefings`, `report_editions`, `agent_runs`, `education_institutions`.
- Diagnosis for step 3 uses published server logs filtered by the failing route; fixes stay within the existing loaders (read stored payload first, serve lastGood during refresh).
