# Section broadcasts: match the existing broadcasts, add sponsor cards and interactive navigation

## Goal

The nine section broadcasts (Economy, Population, Property, Weather, Transport, Employment, Healthcare, Environment, Government) look like the approved home and Energy broadcasts, carry the same sponsor card, and work as interactive channels: watch, explore a figure, switch channel, find business pages, return to the main broadcast. No new figures, prices, voice, schedules or paid services. Nothing is published until you approve.

## 1. Appearance (unchanged from the earlier plan, matches your sketch)

```text
+--------------------------------------------------------------------+
| [UKSTATS | • LIVE]   ECONOMY                            clock/date |
| NEXT UP rail        (newsroom globe, held on     FEATURED FIGURE   |
| (selectable)         Great Britain)              value, source,    |
|                                                  period, dates     |
| SPONSOR CARD                                     mini tiles        |
| picture, label, QR  [lower-third tag]                              |
| ticker: this section's published figures with dates -------------- |
+--------------------------------------------------------------------+
```

Same badge, clock, glass panels, globe and rings, lower-third and ticker as the existing broadcasts. Every figure keeps its source, reference period, publication date and next release; unavailable figures say so.

## 2. Two ways to view each broadcast

- Interactive viewing, for website visitors: `/live/<section>/watch`. The menu, the LIVE page and the "Watch full-screen broadcast" buttons point here.
- Clean output, for OBS, TVs and signage: `/live/<section>/broadcast`. Unobstructed picture, sponsor card, ticker and automatic rotation only; no overlays, no buttons.

This follows the rule already used on the site: addresses ending in /broadcast are always clean. The home broadcast, `/globe/broadcast`, `/live/energy/broadcast` and rented streams are not changed. Energy gains `/live/energy/watch`, which places the same navigation over the unchanged Energy picture.

## 3. Navigation bar (interactive viewing only)

A small row of round buttons in the home page's existing style, fading when idle and returning on pointer, touch, key or focus:

- Home (main live broadcast), Dashboard (/home), LIVE Sections (selector), Explore Data (this section's page), Search, For Business (/advertise), Full screen (where the device supports it), Menu.
- Menu and Search open the existing control centre and its existing search; no second menu is built.
- Every destination is a real link, present in the page as it arrives, inside a labelled navigation landmark, and readable as a plain list without scripts. Each section links to the home page, dashboard, its statistics page, the other LIVE sections and business pages. Watch pages are not indexed separately; they point search engines to the section's statistics page.

## 4. LIVE selector

One shared selector: compact overlay on desktop, slide-up sheet on phones. Lists Main UKStats LIVE, Energy and the nine sections with consistent icons, the current one highlighted. World LIVE opens the existing globe. Europe LIVE is shown as "Not yet available" and cannot be selected, because no Europe broadcast exists.

## 5. Viewing controls

A discreet control bar: Previous, Pause/Resume, Next, "3 of 12" position, Return to LIVE, Full screen, and Automatic/Wide/Upright shape.

- The Next Up rail, featured figure and mini tiles are selectable. Choosing a figure enters personal exploration, shown by a clear "Paused — your selection" marker in place of the LIVE dot.
- Return to LIVE rejoins the clock-driven position, so the screen matches every other viewer again.
- These controls affect only that visitor's screen. The shared rotation and clean outputs are never altered.
- Reduced-motion visitors start on a held figure with the controls available.
- Left/right arrow keys step figures, space pauses, Escape returns; this also serves TV remotes and console browsers.
- Upright shape: on phones held upright the same panels are stacked in a tall frame, as on the home page. Clean output is always wide.

## 6. Figure detail

Selecting a figure opens an expanded panel over the broadcast with: the figure and its dates, Official source, Explainer page, History page (only for figures that already have one), related figures from the same section, Share (existing share buttons), and Return to broadcast. All destinations are existing pages; no new history or comparison is created.

## 7. Sponsor card

- Same look, sponsors, order and slot count as the home broadcast; no new slots or prices.
- Labels follow the saved honesty rules: "Sponsored by" only with a real payment record, "Founder's venture", "Connected company" or "Listed by UKStats" otherwise. Founder's ventures and UKStats promotions (Sponsor this broadcast, Rent UKStats, Reports — prices read from the product list) fill only unsold slots.
- In interactive viewing the card is a link to the sponsor's approved address, the same address its QR code holds. With no sponsor, the card is a working "Sponsor this broadcast" link to /advertise.
- Clicks use the existing sponsor-click measurement; a matching "sponsor shown" count is added, once per sponsor per visit, on interactive viewing only (clean outputs are not counted as people).
- Government section: checked against the existing rule that keeps sponsors off political pages; if it applies, a UKStats "Explore this section" card is shown instead.

## 8. Checks and what I will report

For all nine sections, in a browser: Home, Dashboard, section switching, Explore Data, Previous/Next, Pause/Resume, choosing a figure, Return to LIVE, sponsor link and QR address, full screen, keyboard use, reduced motion, sponsor labels, no clipped content, clean output free of overlays, and no voice requests. Sizes: desktop, laptop, phone upright and sideways, tablet, ultrawide and TV (1920×1080 and 3840×2160). Screenshots of the controls at desktop, phone and TV sizes. The home, Energy, globe and rented broadcasts compared before and after.

All of this is browser emulation. I cannot test on a physical phone, television, console or signage player, and the report will say so plainly.

## Technical details

- Shared sponsor pieces: move `OrbitSponsor`, `SponsorPicture`, `sponsorSlide`, `CornerSlide` from `BroadcastView.tsx` to `src/components/stream/OrbitSponsor.tsx` (pure move; BroadcastView imports them back). `OrbitSponsor` gains an optional `href` wrapper used only by interactive section viewing; tag text via `sponsorLabel(row)` passed in by the section broadcast only.
- `SectionBroadcast.tsx` rebuilt on `OrbitBackdrop`, lazy `OrbitGlobe` behind `ClientOnly`, `OrbitNextUp`-style rail, `OrbitLowerThird`, `OrbitTicker` (plain), hero and mini tiles in EnergyBroadcast's style, `data-fit` on panels. Prop `mode: "clean" | "interactive"`; clean renders no buttons or links.
- New pure `src/lib/live/section-broadcast.ts` additions with tests: `sectionTicker(cards, now)`; `viewIndex(state, now, count)` where state is `{ mode: "live" } | { mode: "held", index }` — live reads `sectionSlot`, held never touches the clock; `stepHeld`. `sectionSlot` and `broadcastValue` kept. One existing 1-second clock; no new timers, requests, audio or render loops.
- New shared components in `src/components/live/`: `BroadcastNav.tsx` (bar; reuses `V2Menu`, `GoLink`, idle-fade behaviour extracted from `V2Controls` into a small `useIdleFade` hook and `useFullscreen` hook, both then used by V2Controls without visual change), `LiveSelector.tsx` (Radix dialog, sheet under 768px; list from new `src/lib/live/channels.ts`: id, name, icon, to, available), `BroadcastControls.tsx`, `FigureDetail.tsx` (Radix dialog; links to `/explained/$metricId`, `/history/$metricId` only when the id is in the section's existing history links or the history list, `ShareRow`).
- Routes: `live.$section_.watch.tsx` (interactive, `?view=` validated, noindex + canonical to `/live/<id>`, loader shares `sectionBroadcastQuery`), `live.$section_.broadcast.tsx` passes `mode="clean"`, `live.energy_.watch.tsx` renders `EnergyBroadcast` unchanged with `BroadcastNav` + `LiveSelector` layered outside it. `v2-nav.ts` full-screen broadcast entries and the section-page buttons point to `/watch`; v2-nav test updated.
- Server-rendered links: `BroadcastNav` renders a `<nav aria-label="Broadcast navigation">` with real `<a href>`; a `<noscript>` style shows it as a plain list, same pattern as `SiteLinks`.
- Sponsors: existing `["stream-sponsors"]` POST query → `sponsorsForRegion` → `fillUnsold` → slides; promotions built from `products.ts`; skipped when `noSponsorPage` applies. Events: existing `project.sponsor_click` with `place: "section-broadcast"`; register `project.sponsor_shown`, `project.live_channel_selected`, `project.figure_opened` in `.lovable/events.json`.
- Upright: a 1080×1920 arrangement of the same panels inside `SectionBroadcast`, chosen by the existing `chooseLayout` and `?view=`; interactive mode only.
- Tests: pure helpers above, channel list (every available channel resolves to a route; Europe unavailable), sponsor label and unsold-fill choice, clean mode renders no interactive elements. Browser scripts per section and size.
- AGENTS.md updates: `src/components/live/AGENTS.md` (clean vs watch addresses, personal viewing state separate from the clock, shared components) and `src/components/stream/AGENTS.md` (OrbitSponsor location).
- roadmap.md gets one entry for this work when building starts.
