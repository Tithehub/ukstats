# Energy broadcast in the stats broadcast style

## Goal
Restyle `/live/energy/broadcast` so it looks like the main stats broadcast (`/globe/broadcast`): same studio look, glass panels, red and yellow accents, badge, lower third and bottom ticker. No presenter, no voice, no desk. Same readings as today, nothing new.

## What you will see

```text
+--------------------------------------------------------------------------+
| [UKSTATS | LIVE]                                        London clock/date |
|                                                                          |
| ON SCREEN rail      (globe turned to Britain,     HERO CARD              |
|  > Demand  ON AIR    orbit rings behind)           featured reading, big  |
|    Frequency                                       status, time, source   |
|    Renewables       GENERATION MIX panel                                 |
|    Carbon            bar + fuel list              KEY READINGS (2x2 grid) |
|                                                    the other readings     |
| SPONSOR card        DEMAND, LAST 24 HOURS                                |
|  + QR code           chart                        IMPORTS & EXPORTS      |
|                                                                          |
|          [UK STATS LIVE • ENERGY]                                        |
| [ENERGY LIVE] scrolling readings with times and sources ......   [clock] |
+--------------------------------------------------------------------------+
```

- **Background**: the same night-time globe and orbit rings as the stats broadcast, held on Great Britain, with the same dark fade so text stays readable. If the globe cannot start, a plain dark studio background is shown instead and the readings carry on.
- **Top left badge**: red "UKSTATS" + glass "LIVE", as on the stats broadcast.
- **Left rail**: the stats broadcast's "Next up" rail, relabelled "On screen". It lists the readings (Demand, Grid frequency, Renewable share, Carbon intensity, Wholesale price) and marks the one currently featured.
- **Hero card (right)**: one reading at a time, large, changing every 15 seconds, in the same glass card with the red accent line and slide-in. It always shows the reading's status badge, measurement time and publisher. "Estimated" stays marked on anything that includes solar.
- **Key readings grid**: the other four readings as small glass tiles (same as the stats "Key figures" rail), so every reading stays on screen all the time, not only when featured.
- **Centre** (where the presenter stands on the stats broadcast): generation mix panel and the 24-hour demand chart, in glass panels.
- **Imports & exports**: glass panel under the key readings.
- **Sponsor card**: same left-hand sponsor card and QR code as the stats broadcast, using current approved sponsors; with no sponsor it shows the "Sponsor this broadcast" invitation. It stays in its own column, not beside a figure.
- **Lower third**: "UK STATS LIVE • ENERGY".
- **Bottom ticker**: the stats ticker, with the yellow tab reading "Energy live" instead of "Breaking news" (these are readings, not news). It scrolls the current readings with their times and publishers, the required Elexon / NESO / Sheffield Solar credits, "Great Britain only" and the last update time. If a source stops answering, the ticker says so and the last verified readings stay up, as now.

## What stays the same
- Every figure, its source, time and status label; unavailable readings show "No verified reading", never a zero.
- Fixed 1920×1080 frame scaled to the window, runs unattended, no page reloads, same refresh timing.
- The `/live/energy` dashboard, the hub and the stats broadcast itself are not touched.
- Numbers show the published value; only panels animate.

## Technical details
- `src/components/live/EnergyBroadcast.tsx`: rebuild the layout inside the existing frame; add `data-variant="orbit"` to the frame so the existing orbit CSS variables (`orbit-glass`, `orbit-accent`, `orbit-shine`, `orbit-scrim`) apply. Keep queries, fit/clock logic and sponsor selection.
- Reuse from `src/components/stream/`: `OrbitBackdrop`, `OrbitLowerThird`, lazy `OrbitGlobe` behind `ClientOnly` + `Suspense` with `country="GB"` wrapped in an error boundary. Do not import `BroadcastView`, the presenter or voice code.
- `OrbitTicker` and `OrbitNextUp` (`OrbitScene.tsx`): add an optional `label` prop each (defaults "Breaking news" / "Next up") so the stats broadcast renders unchanged.
- New small pure helper `src/lib/live/energy/broadcast-rotation.ts`: `featuredIndex(nowMs, count, 15_000)` and `tickerItems(snapshot, sources)` built only from readings present in the snapshot (missing ones skipped). Unit tests for both, including skipped readings and attribution lines always present.
- Hero and mini tiles are local components in `EnergyBroadcast.tsx` using `orbit-glass` and `FreshnessBadge`; sponsor card reuses the orbit sponsor card markup (extract `OrbitSponsor` from `BroadcastView.tsx` to its own file if it can be done without changing its output, otherwise a local glass card).
- Checks: existing energy tests plus the new ones; browser check at 1920×1080 and at the current preview size for no cut-off text (`data-fit` overflow), all five readings visible, hero rotation, ticker scrolling, globe-failure fallback, and that `/globe/broadcast` looks unchanged.
