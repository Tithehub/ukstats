# UKStats V2 — Master Sprint 03 plan

Everything is built in the preview only. Nothing is published, no paid voicing is switched on, no prices change, and the approved broadcast, sponsor cards and OBS/TV addresses stay as they are.

## What I checked today (live site and current code)

| Audit point | Found | Status |
|---|---|---|
| `/cookies` | Returns "not found" on the live site | Outstanding |
| `/sponsors` shows "Loading" | Confirmed: the list is only fetched after the page opens, so the page arrives with "Loading…" | Outstanding |
| Report price mismatch | Confirmed: `/rent` says "Daily PDF reports from £1"; the real catalogue price is 75p a day (£2.49 week, £9.99 month, £99 year) | Outstanding |
| `admin@xpre.ai` | Confirmed on `/press` and in the terms (two places) | Outstanding |
| Home-page links hidden | 101 real links are in the page, but the list is closed until the menu button is pressed, and that button fades to 30% when idle | Partial |
| Home-page title, description, canonical, share picture, X card | Present, one of each, no conflicts | Completed |
| Home-page structured data | None | Outstanding |
| Picture descriptions on the home page | Both pictures have them | Completed (other pages still to review) |
| Controls on the nine section broadcasts and Energy | Built last session, in preview, not published | Awaiting approval (publish) |
| Sponsor "shown" and "clicked" counts | Recorded from the section broadcasts only; the sponsor account page shows no results | Partial |
| Sprint 02 items (audience panel, media kit, founder labels, example sponsor removed, political-page exclusions, share pictures, 18 explainer addresses) | Built in Sprint 02 | Re-verify in step 1, no rebuild |

## Build order

### Step 1 — Baseline
- Record the current saved version as the recovery point and run the full automated checks (815 passed last session).
- Re-check the 18 restored/redirected explainer addresses, the sitemap, and share pictures on the main pages; list each Sprint 02 item as completed, partial or outstanding in the final report.

### Step 2 — P0 fixes
1. **Visible navigation on the home page.** Keep the broadcast full size. Make the menu button a clearly labelled "Menu" control that never fades below readable, add a short always-present row of real links beside it (Dashboard, LIVE, Search, For Business) that fades like the other controls but returns on any movement, touch or key press. The link list sent with the page stays the same list the menu opens, so visitors and search engines see the same thing. Without scripts the compact list still shows.
2. **Sponsors page.** Send the sponsor list with the page itself so it never arrives as "Loading…"; add clear empty and error states with a retry. Labels and grouping unchanged.
3. **Prices.** Change the `/rent` wording to the real 75p, reading it from the one product list so it cannot drift again; sweep every page, PDF and promotion for any other typed-in price and tie them to the same list, with a test. No catalogue price is changed.
4. **Cookies page.** New `/cookies` page written from what the site really stores (I will list the actual cookies and device storage found in the code and in a browser, nothing assumed), linked from the footer and privacy page.
5. **Contact address.** Replace `admin@xpre.ai` on `/press` and in the terms with `ukstatsglobal@gmail.com` (the address you confirmed). The terms text changes only in that one detail.
6. **Home-page structured data.** Add the standard organisation/website description for search engines.

### Step 3 — Measurement
7. **Audience reconciliation.** Read the site's visit records for the same period as the audit and state exactly what each number means (visit, page view, visitor). First task is to confirm what the records can separate; anything they cannot (for example known bots) is shown as "not measured", never estimated.
8. **Audience quality.** Add a light "engaged visit" signal: a visit counts as engaged only after real interaction or 30 seconds in a visible tab. Known automated browsers (those that announce themselves) are counted separately. Country is never used to label anyone a bot, nobody is blocked, and filtered figures are described as "filtered", not "verified human".
9. **Broadcast viewing.** One small signal per minute while the broadcast is on screen and the tab is visible; nothing while hidden. Gives viewing sessions, average and median viewing time, watch hours, channel popularity, full-screen and sound use. Long-running displays (TVs, signage) are flagged after an hour with no interaction and reported separately as "unattended display".
10. **Viewers right now and peak.** Needs a small counter in Lovable Cloud (one tiny write per viewer per minute, summarised hourly, raw rows deleted after a day). I will report the expected load before switching it on.
11. **Sponsor results.** Define an impression as: the sponsor card fully on screen for at least 2 seconds in a visible tab, counted once per sponsor per rotation per viewer. Extend counting from the section broadcasts to the home broadcast wrapper, sponsor strip and sponsors page; separate campaign codes for website, YouTube, rented/external broadcasts and each LIVE channel on the QR links. Clean OBS/TV outputs record nothing (they cannot tell if anyone is watching) and are reported as "displayed, not measured".
12. **Sponsor results page.** Extend the existing sponsor account page: displays, clicks, QR visits, click rate, dates and placement for that sponsor only, with "measured" and "not measured" clearly separated and no promises.

### Step 4 — Commercial presentation
13. **`/advertise` audience panel and media kit.** Regroup the existing panel into UK audience, global audience, search discovery, broadcast viewing and filtered traffic, each with dates and definitions, all from one dated source so `/advertise`, `/press` and the PDFs agree. Broadcast figures show "collecting since <date>" until real data exists.
14. **YouTube.** Check whether the channel's private statistics can be read through an official, free connection. If not, add an admin form on the Agents page for dated figures copied from YouTube Studio, shown separately from website figures and never added to them.
15. **Internal promotions.** Extend the existing promotion cards (currently three) to cover local sponsorship, branded broadcast, widgets, dashboards, data feed, reports and licensing, each with a working link and its own tracked QR, upright and wide. Admin switches for on/off, how often, where and when; every new promotion starts switched off with a preview for you to approve. Paying sponsors' places are never reduced.
16. **Funnel board for you.** On the Agents page: product views, button clicks, enquiries, sign-ups, checkouts started, successful payments, active subscriptions, monthly income, cancellations — from real payment records and measured events only; blank where nothing is measured.
17. **UK search visibility.** Better titles, descriptions, related-figure links and source/date share text on the existing figure and section pages for the listed UK topics. No new mass-made pages.

### Step 5 — Checks
- Automated checks, a fresh security scan, picture-description review, link and redirect check, page-speed readings for the home page (before and after), and a browser pass at phone, tablet, desktop and TV sizes.
- One consolidated report in your Files covering the 25 points in the brief, marking what was really verified, what is assumed, and that device checks are emulated, not physical.

## Not in this pass (stays on the task list)
- Previous/Next/Pause on the **main** home broadcast: these controls would have to go inside the approved broadcast itself, which you asked me not to alter. The home page gets navigation, channel switcher, search and full screen; stepping through figures is available on the section broadcasts. Say if you want this opened up.
- P2 backlog: remaining Energy scenes, history charts inside LIVE sections, regional and Europe/World sections, categorised news page, saved statistics and personalisation.
- Test-mode checkout walk-through: I will check prices against the catalogue without paying; a full test purchase needs you signed in.

## Waiting on you (work continues around these)
- Publishing (this sprint and last session's broadcast controls).
- SS Global's relationship label.
- Who legally operates UKStats (the cookies and privacy pages will name only the contact address until then).
- Switching on the "viewers right now" counter after you see the expected load.
- Switching on any new on-air promotion after its preview.
- Paid voicing: stays off.

## Technical details
- Sponsors: move the fetch into a route loader via the existing POST server function and shared Query options; PageFeedback for errors.
- Navigation: changes stay in `V2Controls`/`V2Links`, outside `BroadcastView`; `*/broadcast` routes untouched.
- Prices: `rent.tsx` reads `REPORT_PRICES` through `products.ts`; a test scans route/component sources for hard-coded report prices.
- Engagement: new `project.*` events in `.lovable/events.json` (`broadcast_heartbeat` with channel, mode, visible minute count; `engaged_visit`; `fullscreen_used`; `sound_enabled`), sent with `document.visibilityState` and an IntersectionObserver for sponsor impressions, deduplicated per session in memory. Pure helpers with tests for the impression rule and the engaged-visit rule.
- Concurrent viewers: one new table (`viewer_presence`, session hash + channel + minute, no personal data, service-role writes through a POST server function, hourly roll-up and 24h delete by a managed schedule). Built but not scheduled until approved.
- Sponsor results and funnel: read through `user_app_events` aggregates where available; if events cannot be read from app code, mirror only sponsor impression/click counts into a small per-day totals table scoped by sponsor owner with row-level security.
- YouTube: public Data API key already used for uploads cannot read private analytics; the fallback is an admin-only table of dated manual entries.
- Cookies page content comes from a code search for `document.cookie`, `localStorage`, `sessionStorage` and auth storage plus a browser reading.

## Optional ideas
- A public "How we measure our audience" page linked from `/advertise`.
- A weekly email of sponsor results (needs email sending switched on).
