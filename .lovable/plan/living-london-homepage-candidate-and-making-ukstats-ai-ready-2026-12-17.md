# Living London homepage candidate, and making UKStats AI-ready

## What you get

A new private page at `/london` showing central London from above the Thames by Westminster Bridge, with Big Ben, Parliament, the bridge, the London Eye and the South Bank in one shot. The current home page, broadcast, feeds, accounts, payments and database stay exactly as they are. Nothing is published, and the page is hidden from search engines until you approve it.

## One thing to know before approving

The reference design gets its photoreal look from Google's Photorealistic 3D Tiles (delivered through Cesium ion, with a usage-billed key). I confirmed this in its code. Your brief rules that source out, so the same look cannot be copied for free.

What is achievable at zero cost, and what this plan builds:

- Real street layout, river shape and building heights for the Westminster area from OpenStreetMap, baked into the site once (no map service at run time).
- Hand-built detailed models for the landmarks that matter in the shot: Elizabeth Tower, the Palace of Westminster, Westminster Bridge, the London Eye, County Hall, plus simpler but correctly placed Shard, St Paul's and distant skyline.
- Free photographic stone, brick, glass and water materials (Poly Haven and AmbientCG, both CC0), real sky lighting, shadows, reflections, haze and colour grading.

Honest expectation: a high-quality, clearly recognisable, cinematic London — closer to a premium architectural visualisation than to aerial photography. It will not match Google's scanned imagery brick for brick, and the final report will say exactly where it falls short.

## Scene behaviour

- **London time:** sun and moon position calculated for London (GMT/BST automatic), moving through dawn, day, golden hour, sunset, blue hour and night. At night, windows, streetlights, the Eye and Westminster light up and reflect in the river. Big Ben's clock shows the real time.
- **Weather:** real London conditions from MET Norway, already cleared for commercial use in your licence register (free, no key, attribution shown). One shared reading refreshed about every 30 minutes, never one request per visitor. Cloud, rain, fog, snow, wind and visibility change the sky, light, wet surfaces and river. If the feed fails, the last valid reading is kept with its time shown, then a neutral scene labelled "Weather unavailable".
- **Living city:** buses, taxis, boats with wakes, drifting clouds, birds, an occasional distant aircraft, the Eye turning slowly. All labelled as illustrative, not live tracking. Pedestrians only as distant figures if they look convincing; otherwise left out and reported.
- **Camera:** gentle mouse drift, limited drag and zoom, touch gestures, idle movement, five curated viewpoints, Reset, and full screen. Movement is fenced in so visitors never see under the ground or unfinished edges.

## Interface

- Top bar: UKStats logo, Live, Statistics, Explore, For Business, account access — all existing pages.
- Headline "Britain, in numbers." with your supporting line, "Watch UKStats Live" and "Explore the Numbers".
- Compact corner readout: London time, weather, temperature.
- Discreet landmark markers (Westminster, Big Ben, London Eye, Thames, Bank of England, Canary Wharf) shown only when the landmark is in view. Each opens a small "Show me the numbers" panel with the current figure, previous figure, change, source, publication date, next release and a link to the matching UKStats page — all from existing figures; missing details say "Not published".
- A slim, rotating strip of sourced indicators (population, inflation, GDP, Bank Rate, unemployment, debt, energy) that can be minimised.
- Headline, links and figures are in the page itself, so they work without the 3D scene and for screen readers and keyboards.

## Reliability and devices

- Four quality levels (Ultra, High, Balanced, Lite) chosen automatically, changeable by the visitor.
- Lite, and any device where 3D fails or takes too long, gets a still picture of the same scene (rendered from our own model, so no licence question) with working time, weather, navigation and statistics.
- Loading progress with a time limit, automatic step-down in quality, recovery if the graphics context is lost, rendering paused when the tab is hidden, reduced-motion respected. No blank or endlessly loading screen.

## Settings panel (admins only)

A "Living London" panel on the existing Agents page, using the same admin check as today: default view, camera speed, quality, weather refresh interval, animation intensity, landmark and effect switches, hero text, which statistics appear. A preview mode lets you try dawn, sunset, night, rain, fog and snow, with a visible "Preview — not live conditions" label. Changes take effect without any further build.

## AI readiness (added at your request)

Checked today: the site has a sitemap, an open robots file and an open data feed (no key needed), but no guide file for AI assistants, no machine-readable description of the data feed, no connector that AI agents can plug into, and source/date markup on only four page types.

What this adds, all free to run and with no AI calls of our own:

- **A guide for AI assistants** (`/llms.txt`) listing the public pages and data addresses, with the rule that every figure must be quoted with its source and date. Admin, account, sign-in and studio pages are left out.
- **A described data feed:** a standard description file for the existing open feed, so an agent can discover figures, history and countries without guessing.
- **A UKStats connector for AI agents** (an MCP server) with read-only tools: search figures, get a figure with its source, period, publication date and next release, get its history, list countries, and the release calendar. It returns only what the public pages already show; figures held out of paid products (weather, polls and the others in the licence register) stay out, and no account data is reachable.
- **In-page tools for browsing agents:** search the register and open a figure, mirroring controls a visitor already has. Nothing that pays, sends or signs in.
- **Clear markup on figure pages:** each explainer, history and section page states its value, source, period and dates in a machine-readable form, and the essential text is in the page before any script runs.
- **Robots file:** named AI crawlers explicitly welcomed on public pages, admin and account areas excluded.

Two decisions for you, asked when the build reaches them:

1. Whether the connector is open to anyone without sign-in (it only carries public statistics), which I must ask before switching it on.
2. Whether a free connector sits comfortably beside your paid commercial data feed. My default: the connector follows the same limits as today's free open feed, and the paid feed keeps its allowance and licence terms.

The connector and guide only reach the live site when you publish.

## Deliverables

- Working private page at `/london` in the preview.
- Asset and licence register, list of added dependencies, running-cost assessment (expected: nothing beyond today's hosting), a quality and performance report from desktop, tablet and phone sizes, and a plain list of anything incomplete or provisional.

## Not included

- Replacing the home page or publishing (your decision after review).
- Google or other paid imagery, paid models, paid weather, AI calls at run time.
- Any change to existing feeds, broadcast, sponsors, payments, accounts or security rules.
- Checks on real iPhones and Macs; I can only emulate their screen sizes, and 3D may not fully render in my test browser, so some visual checks will be yours.

## Cost note

This is a large build. I will do it in one pass as the brief asks and stop when it is delivered; any follow-up refinement waits for your approval.

## Technical details

- Route `src/routes/london.tsx` (`noindex`, canonical to `/`), SSR shell with hero text, nav and statistics; the scene is a client-only lazy module preloaded before mount, following the existing globe start-up pattern (retry, light-mode rebuild, reason plus Try again).
- Rendering with the existing `three` dependency (0.187) directly, WebGL2; add `suncalc` (BSD) only. No Cesium, no map tiles at run time.
- `scripts/build-london.py`: one-off Overpass extract of buildings, roads, river and bridges for a ~3 km box around Westminster → compact binary/JSON asset on the Lovable CDN; ODbL attribution on the page.
- `src/components/london/`: `LondonScene` (renderer, quality tiers, context-loss handling), `landmarks/*` (procedural geometry), `sky`, `water`, `weather-fx`, `traffic` (instanced), `camera-rig`, `Markers`, `StatPanel`, `StatStrip`, `WeatherClock`, own `AGENTS.md`.
- Pure, tested logic in `src/lib/london/`: `sun.ts` (phase from solar altitude), `weather.ts` (MET Norway symbol → scene state), `quality.ts`, `views.ts`, `markers.ts` (landmark → existing metric ids), `settings.ts` (clamp/validate).
- Weather: `london-weather.server.ts` + POST server function, cached in `payload_cache` "london-weather-v1" with lastGood; identifying User-Agent and Expires handling as MET Norway requires. Add the row's use to `licence-registry.data.ts`; weather stays out of paid outputs per the existing rule.
- Settings: `payload_cache` "london-settings", POST server functions gated by `has_role(admin)` like `live-stream.functions.ts`; no schema change, no new table.
- Statistics read the existing cached `uk-stats` payload through the shared Query options; no new figures.
- Still fallback: rendered from the scene in the sandbox (day and night versions), stored as CDN assets.
- AI readiness: `public/llms.txt`; `src/routes/api/public/v1/openapi[.]json.ts`; `@lovable.dev/mcp-js` with `mcpPlugin()` at `/mcp`, one `defineTool` per file under `src/lib/mcp/` reading the cached payloads through `paidSafe`-style filtering (no service-role access to user tables); WebMCP tools via `use-webmcp-tool` on the register search; `Dataset`/`Observation` JSON-LD on explained, history and live section routes; per-host robots updated in `robots[.]txt.ts`; manifest extraction after each MCP change.
- Tests for sun phases, weather mapping, settings clamping and marker → metric mapping; Playwright checks at 1920×1080, 1280×800, 768×1024 and 390×844 including a forced no-WebGL run.
