# UKStats V2 — Interactive Control Centre

## What you get

The home page stays the live broadcast. The small menu button on it grows into a full control centre that opens over the broadcast while it keeps playing, and closes back to the clear broadcast at once. The broadcast itself, its addresses, OBS sources, rented streams and paid voicing (still off) are not touched.

## What I found first

- The home page currently sends search engines no links at all: the menu's links only exist after someone opens it. This is the audit finding, confirmed.
- The menu already lists every page in 15 groups, and a check stops any entry pointing at a page that does not exist. The control centre reuses that one list.
- The site has no news page, no saved statistics, no favourite countries, no alerts page and no predictions. These cannot be linked as if they worked.
- The broadcast follows the London clock and has no way to jump to one section without changing the broadcast itself.
- The site already records visits and clicks, with no paid service.

## 1. The control centre

- Opens from the existing menu button; the broadcast, sound and running order carry on underneath; nothing reloads.
- One shared panel that changes shape:
  - Desktop, laptop, tablet, phone held sideways: side panel, broadcast still visible beside it.
  - Upright phone: bottom sheet with large touch targets, clear of the notch and home bar.
  - TVs, consoles and very wide screens: larger tiles, arrow-key movement and a clear focus ring.
- Top to bottom: search, viewing controls, then six category tiles. Choosing a tile shows its pages; Back returns to the tiles.
- Closes by its close button, Escape, the TV Back key or a tap outside; focus returns to the menu button.

## 2. The six categories (only pages that exist)

- Explore: Statistics dashboard (/home), All UK statistics, by-topic registers, Interactive globe, Country registers, World rankings, Historical figures, Compare figures, Compare countries, Explainers, Maps, Regions.
- LIVE Intelligence: Energy, Economy, Population, Property, Weather, Transport, Employment, Healthcare, Environment, Government; Europe and World open their existing pages, as on the LIVE hub.
- News: Official releases and calendar, Daily statement, National alerts, Weather warnings, Travel advice (on the globe), News and police notices (globe layer), Media coverage. Labelled for what each page is; no "Latest news" entry, because that page does not exist.
- My UKStats: My pages (custom dashboards), Create a live page, Games and leaderboards, Daily 5, Profile and settings, Sign in. Recent searches appear here too.
- Business and Commercial: Sponsor UKStats, Our sponsors, Rent UKStats (your brand), Daily PDF reports, Widgets, Widget builder, Data API, Business directory, Press kit, Contact for business enquiries. Each at most two selections from the broadcast. No prices are shown in the menu; the product pages keep their own.
- About UKStats: About, Contact, Privacy, Terms, Official sources, Source availability, Founder's Dedication (kept as the last, discreet entry).

Left out because they do not exist: saved statistics, favourite countries, alerts page, predictions, a methodology page, data licensing as a separate product. They go on the backlog rather than into the menu.

## 3. Search

- One search box at the top of the control centre, results as you type, grouped: Statistics, Countries, LIVE sections, Places (regions and councils), Games, Business, Pages.
- Uses figures and lists the page has already loaded and the site's existing matcher. No AI requests, no new background calls.
- Recent searches are kept on the device only. Favourites are not included (nothing exists to store them).
- News headlines are not searched: there is no saved news archive to search.

## 4. Viewing controls

- Sound on/off (existing button), Full screen, Keep screen awake, Automatic / Wide / Upright.
- "Now" and "Next": the current and upcoming broadcast section, worked out from the same timetable the broadcast uses.
- Volume slider: only if the shared player can take it without touching the broadcast; otherwise left out and reported.
- Jump to a section: not supported by the broadcast today, and adding it would mean changing the approved broadcast. Instead the controls link to the full-screen views that already exist (Globe broadcast, Energy broadcast). The Energy segment preview stays off.

## 5. Search engines

- The same category list is sent in the home page's first response as a real navigation block of ordinary links, including /home. It is the visible menu's own content, not a hidden duplicate, so there is no cloaking.
- With JavaScript off, a plain link list appears below the broadcast.
- Sitemap, canonical addresses and page titles are unchanged.

## 6. Return to LIVE

- On the rest of the site, the header gets a clear "LIVE" link back to the broadcast (the logo already goes there).
- Leaving the home page already stops the broadcast and its sound, so nothing plays twice. I will confirm this in the check.

## 7. Measuring use

Using the visit recording the site already has, with no personal details:

- Control centre opened.
- Category chosen.
- Search used (the words typed are not recorded, only that a search happened and which group the chosen result was in).
- Destination chosen, with a flag for commercial pages (sponsorship, rental, reports, API).
- Return to LIVE used.

## 8. Checks before you review

- Emulated sizes: desktop, laptop, iPhone and Android upright and sideways, tablet both ways, ultrawide, 4K TV. No real devices are available to me; the report will say so.
- Keyboard only, arrow keys, screen-reader labels, focus return.
- Every destination opens (automatic check on the list).
- The home page's raw response contains the links.
- Broadcast continuity: the on-screen line and sound state are the same before and after opening and closing.
- /globe/broadcast, /live/energy/broadcast and a rented stream address show no menu and are unchanged.
- Full test run, compared with the present 8 known failures.

## 9. Report

Before and after screenshots, desktop and phone previews, the full route list, search examples, the crawl check, how many selections each commercial page takes, findings and limits. Left in the preview for your review; nothing is published.

## Technical details

- `src/lib/v2-nav.ts`: regroup into the six categories (keeping `category`, `metricId`, `section` fields), add a `commercial` flag; `src/test/v2-nav.test.ts` keeps the every-route-exists check and adds "commercial within two selections" and "/home present".
- `src/lib/v2-search.ts` (pure, tested): builds an index from `V2_NAV`, the cached uk-stats metrics (via `matchesMetric`), `countries.ts`, LIVE `sections.ts`, regions/councils lists and games; returns grouped results. Recent searches in localStorage, read after hydration.
- `src/components/v2/V2Menu.tsx` becomes the control centre: Radix Sheet with `side` chosen from the window (right, or bottom on upright phones), tiles view and category view, roving arrow-key focus, `overscroll-contain`. Viewing block stays in `V2Controls`.
- Crawlable links: a `<nav aria-label="Site">` rendered by `BroadcastHome` in the server HTML with all `V2_NAV` links, visually clipped under the fixed broadcast frame but in the accessibility tree order after the controls; a `<noscript>` style makes it visible when scripts are off. Outside `BroadcastView`.
- Now/Next: `positionAt` + `buildUkHour` + `ukSlotAt` from `stream-schedule.ts` with the rundown from the already-cached queries; computed only while the panel is open, one timer, cleared on close.
- Volume: only via an added setter in `voice-channel.ts` (page-wide player) if it needs no change inside `BroadcastView`.
- Events: `window.__lovableEvents?.track?.("project.control_centre_opened" | "project.nav_category_selected" | "project.nav_search_used" | "project.nav_destination_selected" | "project.return_to_live")`; registered in `.lovable/events.json`.
- `SiteHeader.tsx`: add the "LIVE" link to `/` on the UK brand only.
- `BroadcastView` and all `*/broadcast` routes: no edits. No new dependencies, tables or paid services.
- Update `src/components/v2/AGENTS.md`, roadmap and the sprint report.

## Optional ideas (not in this build)

- Saved statistics, favourite countries and an alerts page under My UKStats.
- A news page by subject and place.
- A "jump to section" preview, which needs your approval to change the broadcast.
