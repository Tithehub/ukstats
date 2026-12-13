# Presenter voice for every visitor, voiced once and shared — plus full-size home page

## What you get

- Any visitor, signed in or not, hears the presenter after tapping for sound.
- The site itself voices each line of the running order ahead of air time, once, in the current voice, and saves it. The home page, the existing broadcast addresses and rented streams all replay the same saved clip.
- A visitor's browser can only play saved clips. It can never cause a line to be voiced.
- A line is re-voiced only when its words change. A clip is found by its exact words plus the voice settings, so an old clip can never be played against a newer figure — the new words simply have no clip until it is voiced.
- If a clip is missing, the figures carry on silently (as now).
- You set a daily and a monthly spending limit on the Agents page. When a limit is reached nothing new is voiced; everything already saved keeps playing.
- The home page preview shows the broadcast as large as the window allows, in its original shape, with the surround in the broadcast's own colour.

Nothing inside the approved broadcast or live views changes. No new paid service is added: it uses the voice service the presenter already uses.

## Expected cost — for your approval

Measured today: the six lines voiced at 17:16 cost 0.105 credits in total. The published price works out at about 0.002 credits per second of speech (0.02 credits for a typical 9-second line).

These are estimates from the size of the running order, not measurements — the first day's ledger will give the real figure:

| | Speech | Credits |
| --- | --- | --- |
| First full fill, one-off (UK hours 1 and 2, all 33 countries, explainer, promos) | up to about 4.5 hours | up to about 35 |
| Each day after (changed figures, weather, new headlines, new warnings) | about 15–40 minutes | about 2–5 |
| Each month | | about 60–150 |

The one-off figure is a ceiling: it assumes every second of the three-hour cycle and every country slot is new speech.

Proposed starting limits, which you can change at any time: 40 credits on the first day, then 8 a day and 150 a month. Listening itself stays free however many people tune in.

Two smaller running costs, both existing services:
- Saved clips take storage: roughly 0.8 GB for the full set, growing by about 0.1 GB a day until old clips are cleared. I will check whether the voice service can return a smaller file in the same voice; if it can, this falls to about a tenth.
- The background job runs every 5 minutes (288 short runs a day).

## Steps

1. Ledger and limits
   - New `voice_clips` record per line: clip name, seconds, credits, status (being made / ready / failed), first made, last needed. Site-only; visitors cannot read or write it.
   - Limits stored like the live-stream setting and edited on the Agents page, which also shows today's and this month's spend, clips saved, and lines waiting.
2. One place that voices a line
   - Claims the line in the ledger first, so two requests at once can never voice (or pay for) the same line twice.
   - Checks the daily and monthly limits before every line; stops cleanly when credits run out or the service refuses.
   - Saves the clip, records its length and cost.
3. Voicing ahead (new timed job, every 5 minutes)
   - Builds the upcoming running order on the site from the same saved figures and the same script builders the screen uses, so the words match exactly.
   - Voices missing lines in order of air time, a bounded number per run; marks lines still in use so they are never cleared.
   - Clears clips not needed for 14 days.
4. Who may voice on demand
   - Visitors and ordinary signed-in accounts: never (today any signed-in account can — that is closed).
   - Your private stream link and administrators: yes, through the same ledger and limits, so the OBS stream is never silent on a brand-new line.
5. Home page wrapper only (`/v2`)
   - Wide windows: the existing landscape broadcast. Tall windows (phones held upright): the existing portrait broadcast, so the frame fills the screen instead of leaving large bars.
   - Page background, browser bar colour and overscroll set to the broadcast's dark navy on this page, so no white shows around the frame.
   - "Tap for sound" stays; once on, it says when a line has no voice yet instead of implying sound.
6. Checks
   - Tests: a line is voiced once under simultaneous requests; limits stop new voicing but not playback; a changed figure never matches an old clip; the job's lines equal the lines the screen reads.
   - Browser: signed-out visitor hears saved lines on the home page and on the broadcast address; desktop, tablet and phone sizes; existing broadcast unchanged.
   - Report the first day's actual spend against the estimate.

## Decisions I have made — say if you want them different

- Phones held upright get the existing portrait broadcast rather than a small landscape frame with bars.
- Lines that depend on a live count that changes minute to minute (emergency flights) are voiced only when the count is one already saved; otherwise that line is silent.
- The first fill takes several hours, because lines are voiced in air-time order within the limits rather than all at once.

## Technical details

- Reuse: `voice-clips` storage, `clipKey` (voice version + cleaned text), `GET /api/voice/$key` (playback only), the page-wide player and sound gate — all already in place.
- New: `voice_clips` table (RLS on, no client policies; service-role only), `src/lib/voice-studio.server.ts` (claim → budget check → generate → save → record), `src/lib/voice-rundown.server.ts` (calls `buildRundown`, `buildUkHour`, `readingList`, `countrySegment`, `goldSegment`, `scriptForPromo`, `scriptForSponsorBreak`, explainer chapters, bridge line via `loadUkStats` and saved payloads — never a publisher fetch), `/api/public/voice-tick` with `authenticateCronRequest` and a managed HTTP schedule.
- Claim is an `insert … on conflict do nothing` on the clip name; a stale "being made" row older than a few minutes may be reclaimed. Failed lines back off rather than retry every run. No automatic replay after an unknown outcome.
- Cost per clip is computed from its length at the published rate and reconciled against the request log.
- `speakLine`: generation branch requires the stream key or `has_role(admin)`; otherwise returns saved audio or nothing.
- `/v2` picks `layout` from the window shape after hydration (existing `layout` prop; no edit to `BroadcastView`), sets the document background and `theme-color` for that route only.
- Voice model and voice name unchanged; `VOICE_VERSION` stays `kore-v1`, so the six clips already saved remain valid.
