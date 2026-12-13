# UKStats LIVE — Energy

Your brief is large, so this plan builds it in the order the brief itself sets: the essentials (P0) first and complete, then growth (P1), then enhancements (P2). Each stage ends with a working, checked release.

## What I checked before planning

- All five sources in the brief answered today without a key or payment:
  - Elexon: generation by fuel every 5 minutes, half-hourly demand, grid frequency every 15 seconds, per-interconnector flows, market index price, day-ahead wind and solar forecast.
  - Carbon Intensity API: national intensity, generation mix shares, 14 regional readings.
  - Sheffield Solar PV_Live: estimated national solar output.
  - NESO data portal: catalogue reachable (49 demand datasets).
- Elexon's "latest day-ahead demand forecast" address needs a date range; I will confirm the exact request during the build before showing any forecast.
- `/live` already exists: it is the page showing the 24/7 YouTube stream, linked from the header, phone tab bar and home page.
- The site already has what the brief asks to reuse: saved-snapshot caching, request pooling, a fixed 1920×1080 broadcast frame, sponsor banner and stream corner box, sign-in, leaderboards, the admin (Agents) page, sitemap and chart components.
- There is no general prediction game yet (only the hidden racing predictor), so energy predictions are new work, placed in stage P1.

## Decisions I am making (say if you disagree)

1. `/live` becomes the LIVE hub. The existing 24/7 stream stays at the top of it, followed by the module list: Energy (open) and Economy, Weather, Transport, Population, Environment, Markets, Housing (shown as "Coming soon", with no figures).
2. Sponsors keep the site's standing rule: never beside a figure. On Energy LIVE they appear in the existing banner zone and, on the broadcast, in the existing sponsor corner box, clearly labelled, using current sponsor records and prices. No new prices.
3. Everything is labelled "Great Britain" (the GB electricity system). Northern Ireland appears only as the far end of an interconnector.
4. No timed background jobs. Readings refresh only when someone is viewing, and all viewers share one saved copy per source, so the running cost stays near zero when nobody is watching.

## Stage P0 — essentials (first build)

Pages
- `/live` — hub, as above.
- `/live/energy` — the dashboard.
- `/live/energy/broadcast` — full-screen 16:9 view for TVs and OBS: no menu, popups, mascot, cookie or sign-in prompts.
- "LIVE" link in the header, footer and phone tab bar; Energy card on the home page.

Dashboard content
- Headline readings: demand (GW), generation (GW), grid frequency (Hz), renewable / low-carbon / fossil shares, net imports, carbon intensity (gCO₂/kWh), market index price (£/MWh, naming the market and settlement period), today's peak and minimum demand so far, energy generated and consumed today (GWh, summed from timestamped intervals, not from instantaneous readings).
- Generation mix: wind, solar, nuclear, gas, biomass, hydro, pumped storage, coal, oil/other, and each interconnector, with MW, share and colour. Solar is marked "Estimated" (Sheffield Solar), since it is not metered on the transmission system. Imports and storage are counted once.
- Demand chart: last hour, 24 hours, 7 days, 30 days. Gaps stay as gaps.
- Every reading shows its source, the time of the measurement (London time) and a status: Live, Delayed, Estimated, Unavailable or Historical. If a source stops answering, the last verified reading stays with a clear "stale" marker. Nothing is simulated or made to wobble between readings.
- Methodology and sources section: origin, calculation, update frequency, coverage, limits, licence and attribution for each reading.
- Search and sharing: page titles, descriptions, canonical links, share cards, structured data, sitemap entries, and plain readable text on the page (not only charts).

Broadcast
- Fixed 1920×1080 frame scaled to any 16:9 screen (1440p, 4K): branding, demand, frequency, renewable share, mix, flows list, demand chart, carbon intensity, price, London clock, sources, last successful update, ukstats.co.uk address, sponsor box, QR code to `/live/energy`.
- Runs unattended: refreshes data in place, recovers from failed requests on its own, never reloads the whole page.

## Stage P1 — growth (second build)

- Map of Great Britain and neighbours with real interconnector flows (direction, MW, name) as lightweight drawn graphics; capacity use only where the publisher states capacity.
- Free energy predictions (tomorrow's peak demand, peak wind, renewable share, peak solar, average carbon intensity), each tied to one named official dataset and settled automatically from it; shown on existing profiles and opt-in leaderboards. No stakes, entry fees or cash prizes.
- Sponsor placement on prediction pages (same rule as above).
- LIVE section on the admin page: source health, last successful update, failures, freshness, module on/off switch, prediction settlement status.

## Stage P2 — enhancements (third build)

- Records (highest/lowest demand, wind, solar, renewable share, carbon intensity, price), each stated with the period the data covers, never as "all-time".
- More history charts (mix, renewables, carbon, price, flows) and a 12-month view where the publishers supply it.
- Regional carbon intensity on the map.
- More shareable figure links, each carrying its timestamp and source.

## Not included in this version (as the brief says)

- Cloud video encoding, paid streaming or automatic YouTube publishing; you point free OBS at the broadcast page.
- Paid data feeds or new paid services.
- A 24-hour stability claim: I will run a shorter continuous test and report its real length.

## Technical details

- Framework (reusable by later modules), under `src/lib/live/`:
  - `source.ts` — adapter shape: id, publisher, licence, cadence, pure parser, status rule (Live/Delayed/Estimated/Unavailable/Historical from measurement age vs cadence).
  - `live-cache.server.ts` — read saved snapshot first (`payload_cache` key `live-<module>-<source>`), refetch only past the source's TTL, in-flight de-duplication, timeout, two retries with backoff, keep last-good on failure. One row per source; no per-viewer rows.
  - `live.functions.ts` — POST server functions + shared Query options; client refetch interval matches each source's cadence.
- Energy adapters in `src/lib/live/energy/` with pure, tested parsers: Elexon FUELINST (5 min), INDO/ITSDO demand (30 min), FREQ (narrow time window, 60 s cache), interconnector outturn (30 min), MID price (30 min), DGWS forecast; Carbon Intensity national/regional (30 min); PV_Live (30 min). Server TTLs: frequency 60 s, fuel mix 2 min, half-hourly feeds 5 min, carbon 10 min.
- `energy-calc.ts` (pure, tested): category shares without double counting, net flows, GWh by interval integration, BST days of 46/50 periods, missing periods left empty.
- History comes from the publishers' own date-range requests, cached; no new history table in P0. P2 records add one small daily-summary table with a retention rule.
- Shared components in `src/components/live/`: LiveMetric, FreshnessBadge, SourceLine, MixBar, LiveChart (existing chart approach), BroadcastFrame (reusing the globe broadcast scaler), ModuleCard.
- Routes: `live.tsx` becomes a layout with `live.index.tsx`, `live.energy.tsx`, `live_.energy.broadcast.tsx`; broadcast paths added to the popup, mascot and header exclusion lists.
- Loaders server-render the latest snapshot so readings and explanatory text are in the page for search engines.
- Licences and attribution wording are read from each publisher's terms as the first build step and written into the methodology section and `src/lib/AGENTS.md`.
- No database changes in P0; P1 adds prediction tables (entries readable only by their owner; boards via the existing opt-in server path).
- Checks: parser and calculation tests, browser checks at desktop, phone and 1920×1080, failure simulation (blocked source shows stale marker), existing test suite, and a final report in the format the brief asks for.
