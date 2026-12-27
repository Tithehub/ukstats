# Roadmap
- [x] Add Share on X and matching copy controls to Restore Britain merchandise and shared membership links.
- [x] API recovery (5 Dec): backend running again; every UK, country, council, education, map, globe and report feed refreshed and today's missed nightly jobs re-run; Home Office irregular-arrival and work-visa readers updated to the new release wording; Scotland crime moved to data.gov.scot; RBA cash rate now live; outdated FBI placeholder removed; flights skip OpenSky for 15 minutes after a failure.
- [ ] Still not answering (publisher side): NHS England and GMC pages sit behind a bot challenge (9 cards show "No live feed"); UKHSA has not refreshed its cold-health alerts since 24 Nov; OpenSky does not answer (flights use adsb.lol); The Guardian refuses its headline feed (403); ACLED account has no data access; Google sign-in still needs configuring.
- [x] API recovery: replaced unsupported social redirects with tested redirect rejection; bounded globe feed waits and added shared weather refresh/outage cooldown; 7 tests passed and homepage requests checked.
- [x] Restore the scrolling latest-video ribbon and update the shared site slogan; real thumbnails, scrolling and pause checked on mobile and desktop.
- [x] Improve only the homepage mascot’s Christmas hat to match its existing artwork; original face/body and other-page mascots retained.
- [x] Selected security: sponsors cannot trigger external banner downloads; checks require administrator approval.
- [x] Selected security: quiz and arcade leaderboards are opt-in; only players who agree are listed, and only the site can read the boards.
- [x] Stop raw dates being spoken
- [x] Lock voice to on-screen line timing
- [x] Gold reserves leaderboard on stream, read aloud

- [x] Aim High, Vote Lowe: bonus characters (Ghost of Starmer 500, Tony the Devil 250, Little Pig Cameron 150) and FINISH THEM ultra finishing move
- [ ] Aim High, Vote Lowe intact BBC frontage: image generation refused the approved intact architecture too; needs usable original frontage artwork. London background stays unchanged.
- [x] Aim High, Vote Lowe: gentler Easy mode with three lives and two TV Licence collector/ripping bonus encounters; 40 tests passed, signed-in desktop/phone bonuses and score read-back checked as a temporary test player, live recovery and phone full-screen checked.
- [x] Aim High, Vote Lowe Christmas edition (snow, trees, snowmen, decorations, presents +40, Grinch-green Birdman) with admin switch back to the normal game; 43 tests passed, played in browser as a test player.
- [x] Aim High Christmas: 3D-style Christmas thumbnail live, hatted mascot, once-per-visit Play popup; 14 popup tests passed, desktop/phone checked.
- [x] Aim High X share: owner-dictated wording ("...on Christmas Edition on UKStats..."), Christmas share link + refreshed share picture; tests passed.
- [x] Aim High one-level game (very easy opening → medium → hard, longer journey, three lives) with single leaderboard and Big Christmas Present Prize (to 25 Dec, awarded by hand); 57 tests passed, played and saved as a test player, test scores removed.
- [x] Christmas link title/description/heading on Aim High (?edition=christmas); checked in browser.
- [x] House-price history now runs Apr 1968 to latest (£272,642, Sept 2026) — publisher feed was cut at 200 months; checked in browser.
- [x] Sitemap: US/Canada/Australia explainers and histories, council spending pages and every UK history page added; no existing entry removed.
- [x] "Email me when this figure updates" box on UK and country explainer pages, saved with page, figure and date; checked in browser. Sending the emails is not built yet.
- [x] /embed "Free UK stats widgets for your website" (inflation, unemployment, average house price) linked from the footer and the advertise page.
- [x] Regional dashboards: figures saved per publisher, last saved figures with their date on an outage, loading state, no server-function chaining.
- [x] Press kit funding/about wording updated to the small-local-sponsors text.
- [x] "Release calendar" link in the site footer.

- [x] Add visible Restore Britain merchandise homepage link with original shop thumbnail and sales disclaimer in online/downloadable terms; desktop/mobile links and PDF checked.

## UKStats LIVE — Energy (plan: .lovable/plan/ukstats-live-energy-2026-12-13.md)
- [x] P0: LIVE hub (/live), Energy dashboard (/live/energy) and broadcast view (/live/energy/broadcast) with links and sitemap; 25 new tests pass, desktop/phone/1920×1080 checked, 5-minute broadcast run with a cut connection recovered by itself
- [ ] P1: interconnector map, energy predictions with leaderboards, sponsor placement on predictions, admin LIVE monitoring, demand and renewable forecasts
- [ ] P2: records, more history charts and 12-month view, regional carbon intensity, shareable figure links

## Energy prices & consumption (brief uploaded 2026-12-13)
- [x] Energy broadcast restyled to the stats broadcast look (no presenter)
- [x] /live/energy/prices: UK household and business electricity and gas price history (DESNZ QEP), electricity consumption since 1960, comparisons, Europe price rankings (Eurostat), cost calculator; linked from menu, footer, home, hub and dashboard
- [ ] After each DESNZ release (next: 17 Dec 2026) re-run scripts/build-energy-prices.py — waits on the release
- [ ] Ofgem price cap history and announced changes — needs a verified reusable Ofgem data file
- [ ] Inflation-adjusted prices, yearly % changes, regional prices, gas consumption, business consumption by sector
- [ ] Global comparisons (EIA, World Bank, Ember) and currency conversion with dated exchange rates
- [ ] Broadcast scenes for prices (components are ready; rotation deliberately not switched on)

## Independent brand (brief uploaded 2026-12-13)
- [x] Donation/ownership wording removed; Restore Britain content consolidated on /restore-britain ("A Personal Dedication"), footer link "Founder's Dedication"; new tagline; flying game character reduced
- [ ] Legal ownership position — waits on the owner's confirmation; no ownership statement added meanwhile
- [x] Final independence update: video thumbnail without UKStats branding, parody game promotion and inquiry/book cards moved to the dedication page, About page and footer line published
- [ ] Merchandise section of the terms (v1.1) — flagged for the owner to review; unchanged until approved

## UKStats V2 — broadcast-first home page (published 13 Dec 2026)
- [x] Broadcast is the home page with the menu; previous home page at /home; upright version on phones only; live site checked at phone, tablet and desktop sizes (emulated)

## Presenter voice
- [x] Each presenter line is voiced once, saved and replayed to every visitor in the same voice; home-page preview starts silent with a "Tap for sound" button; only the owner's stream and signed-in accounts make new lines. Checked in a browser as a visitor and as a temporary test account.
- [x] Home-page preview keeps the current (Orbit) broadcast on every screen shape; the old upright layout was tried on tall windows and withdrawn at the owner's request (13 Dec)
- [x] Home-page controls: menu, sound that says when a line has no voice, full screen, keep screen awake
- [x] Upright (phone and upright tablet) version in the current design, on the home-page preview only; checked at 390×844, 540×960 and wide sizes in an emulated browser, not on a real phone

## Shared presenter voice (brief uploaded 2026-12-13)
- [x] Voice ledger, one voicing path with spend reserved before each line, daily/monthly limits, pause switch and figures on the Agents page; only the private stream link and administrators can have a line made
- [x] Job that voices lines ahead of air time (/api/public/voice-tick) — built, NOT scheduled
- [ ] Switch on voicing ahead (5-minute schedule, 288 runs a day; limits 40 first day / 8 a day / 150 a month) — waits on the owner's approval of the costs
- [ ] One real voiced line through the new path has not been tested yet (costs about 0.02 credits) — do with the owner's approval
- [ ] Saved clips are uncompressed (about 0.4 MB a line; a full cycle would be roughly 350 MB) — compress before the first full fill

## Post-publication sprint (brief uploaded 13 Dec 2026; full report in Files: ukstats-v2-sprint-report.md)
- [x] Home page fitted to the window from the first moment (no oversized flash); Automatic / Wide / Upright choice in the menu and ?view= for signage; 20 screen sizes and rotation checked in an emulated browser
- [x] Privacy policy (/privacy) and Contact (/contact, messages listed on Agents); branded share picture on the home page; sponsors removed from the dedication page and the parody game; sitemap 3,729 addresses
- [x] Energy LIVE segment for the main broadcast, preview only (?segment=energy, silent); not in the running order
- [x] LIVE sections Economy, Population, Property, Weather, Transport, Employment, Healthcare, Environment, Government from existing figures; Europe and World open the existing pages
- [x] Ticker names travel advice, police notices and news; "Breaking news" only while a news headline is under two hours old; repeated headlines carried once
- [ ] Owner decisions: who legally operates UKStats and a contact email (privacy/contact pages name neither); switch on voicing ahead; put the Energy segment into the hour (proposed 6 minutes); publish this sprint
- [ ] Energy segment: mix, interconnectors, price history and Europe scenes; admin switch for its schedule; voiced lines from a half-hourly snapshot
- [ ] LIVE sections: history charts and geographic comparisons inside each section; dedicated Europe and World sections; broadcast scenes and widgets per section
- [ ] News page organised by subject and geography (today headlines live only on the globe panels and ticker); Government announcements and official release notices as their own feeds
- [ ] Page-specific share pictures for pages that still have none (about, live sections use the branded card; most figure pages already have their own)
- [ ] Search and personal features (saved statistics, favourite countries, natural-language search) — audited only, no change this sprint
- [ ] Turning a phone between upright and wide restarts the presenter's current line (running order and clock carry on) — needs a change inside the approved broadcast
- [ ] Real-device checks (phone, tablet, smart TV, console browser) — only emulated sizes were tested

## Control centre (plan: .lovable/plan/ukstats-v2-interactive-control-centre-2026-12-13.md)
- [x] Home-page menu rebuilt as a control centre over the broadcast: search, viewing controls with Now/Next and volume, six categories, crawlable link list, header Live link, use measured; checked at six emulated sizes, with scripts off and on the broadcast addresses. Waiting for the owner's review before publishing.
- [ ] Not built (nothing exists to link): saved statistics, favourite countries, alerts page, predictions, news page by subject, methodology page; jump-to-section preview needs approval to change the broadcast.

## Sprint 02 (plan: .lovable/plan/ukstats-v2-master-sprint-02-2026-12-13.md)
- [x] S1 explainers: 8 dropped addresses found (6 redirected to the figure that replaced them, 2 restored from the last recorded figure); the 10 NHS/GMC pages open again and a failed publisher can no longer remove a page; tests added
- [x] S1 branded share picture is the site-wide fallback; pages with their own picture keep it (checked in the raw page)
- [x] S1 the 8 failing checks fixed at their cause; full run 792 pass
- [x] S1 founder attribution: kinds and labels, Founder's Portfolio and founder profile on About, founder ventures fill only unsold places, Harbour & Hale removed, no sponsors on political pages
- [ ] SS Global: shown as "Listed by UKStats" — relationship wording waits on the owner
- [ ] Broadcast sponsor box still says "Supported by" above founder's ventures — changing it alters the approved broadcast, waits on the owner
- [x] S1 "For Business" section in the control centre; contact email on Privacy and Contact
- [x] S1 basic security scan clean (13 Dec)
- [ ] S1 deep security scan and accessibility audit of the commercial pages
- [x] S2 one product list tied to the payment catalogue (test and live prices match), /advertise rebuilt as a sales page, quiet business prompts on six free pages
- [ ] S2 same structure for /rent, /reports, /api-docs, /embed, /widget; test-mode checkout walked through as a test customer
- [ ] S2 branded widgets, dashboard and data feed have prices but no online checkout (quote form only) — owner to decide whether to add checkout
- [x] S3 measured audience section, media kit and two sales sheets (PDF), commercial dashboard on Agents, events for menu, product, checkout, enquiry and sponsor clicks
- [ ] S3 UKStats' own promotions in the broadcast sponsor box (off by default, admin controls, QR links) — previews for approval first
- [ ] S3 not measured: unique/returning visitors, stream views and watch hours, sponsor impressions, QR visits
- [ ] S4 Energy scenes (previews only), history charts in LIVE sections; news by subject, saved statistics, predictions, methodology page

## Nine section broadcasts (13 Dec 2026)
- [x] Nine section broadcasts with official source dates, unavailable states, pause controls and menu/page links; all nine exercised in a browser, phone fit and 1920×1080 checked, 18 focused tests passed. No new feeds, voice or main-stream schedule changes.
- [ ] Flagged security fixes after broadcasts: arcade sign-in/score verification, YouTube check, sponsor link checks, rented logo ownership.

## Selected security findings (13 Dec 2026)
- [x] Restrict YouTube embedding checks to the administrator-configured stream; private rented logos scoped to their stored owner on every read.
- [x] Arcade start awaits an authenticated server grant; fixed-step replay computes new scores from the server seed, edition and recorded inputs.
- [x] Selected sponsor-picture security fix: upload-only submissions; legacy external-link-only banners cannot be approved; external downloader removed.
- [ ] Christmas prize: verified-only eligibility awaits owner confirmation; 41 older scores remain unchanged and unverified.

- [x] Section broadcasts restyled like the home/Energy broadcasts with the sponsor card; interactive viewing at /live/<section>/watch (navigation bar, LIVE channel selector, previous/pause/next, figure panel, upright shape on phones) with clean output kept at /live/<section>/broadcast; Energy viewing page. Europe LIVE listed as not yet available. 814 tests passed; nine sections checked in a browser at desktop, phone, tablet, ultrawide and 4K sizes (emulated, no physical devices; full screen not exercised). Not published.

## Master Sprint 03 (brief uploaded 13 Dec 2026; report in Files: ukstats-sprint-03-report.md)
- [x] P0: labelled Menu and visible links on the home broadcast; sponsors page sent with the page; report price 75p everywhere; cookies page; contact address on press and terms; home-page structured data
- [x] Audience quality from the visit records (engaged visits, UK, search, no-activity, declared automated) and first broadcast viewing figures on /advertise; re-run scripts/build-audience.py for a fresh reading
- [x] Sponsor displays and clicks counted fairly and shown on the sponsor dashboard; promotion-card switches and YouTube figures form on Agents
- [ ] Media kit PDFs still quote the 13 Dec audience panel wording — regenerate with the engaged-visit figures
- [ ] Promotion cards: frequency, placement and scheduling controls (only on/off exists); cards for the home broadcast need a change inside the approved broadcast
- [ ] "Viewers right now" live counter (peak together is read from the records instead) — needs owner approval of a small always-on counter
- [ ] UK search visibility pass (related-figure links, share text); Previous/Next on the main home broadcast; P2 intelligence backlog
- [ ] Owner: publish; SS Global label; legal operator name; enter YouTube Studio figures on Agents; a signed-in test checkout

## Global Intelligence (specification uploaded 13 Dec 2026; controlling strategy and backlog in Files: ukstats-global-intelligence-strategy.md)
- [x] Strategy document for founder review: inventory, licence risk register, top 100, pilot ten, four architectures, backlog P0–P5, estimates, approvals
- [ ] Owner: Open-Meteo decision (free service is non-commercial only — read from their terms 13 Dec); headlines on sponsored/rented broadcasts; pilot ten; go-ahead for P0
- [ ] P0 licence registry (one record per source); P1 search; P2 Show Me the Numbers pilot; P3 version store and release engine (off by default) — none started

## Founder direction (uploaded 13 Dec 2026 — the pasted text stops part-way through section 7; the rest is awaited)
- [x] Weather-model figures kept on the free pages only: out of PDF reports, rented broadcasts and the data feed (checked in the running feed)
- [x] Version history: every scheduled check now keeps each figure's published state for good (starts from the records held since 11 Oct 2026; nothing older reconstructed)
- [x] Government borrowing added from the ONS (series J5II, shown as published with the sign explained); explainer and history pages open; the register card fills in at the next scheduled refresh
- [x] Release check of the unpublished work: 832 automated checks pass, 40 key pages load, basic security scan clean
- [x] Licence registry (40 providers: 20 allowed, 8 not without permission, 12 not established; in Files: ukstats-licence-registry.md). Uncleared sources held out of PDF reports, rented broadcasts and the data feed: weather model, polls, GMC, OECD aid, Met Office warnings card, publisher headlines, gold table; OpenSky switched off. Checked in the running data feed; rented broadcast and a fresh PDF not opened.
- [ ] Owner decisions from the registry: headlines on the free sponsored broadcast (BBC needs permission for business use); weather on free pages (MET Norway is free and allows commercial use for today's temperature; no cleared free 30-day history); gold page (IMF permission); Frontex; cameras from TfL/Caltrans/NZTA/Oregon; globe pictures
- [ ] Registry: read the sources not yet read (other countries' statistics offices, US federal, StatCan, ABS, RBA, Public Health Scotland, Electoral Commission) and re-read the "seen via search" entries
- [ ] Release for approval: accessibility pass on commercial pages; list of anything that must be held back
- [ ] Show Me the Numbers on the ten pilot figures; search synonyms and questions; Explore control on the home broadcast (preview first)
- [ ] Checkout for widgets, dashboard and data feed in test mode — after data rights are confirmed

## Living London homepage + AI readiness (plan approved 17 Dec 2026; homepage approved 18 Dec)
- [x] Approved London panorama is the UK homepage; visitor broadcast at /broadcast; /london and /v2 redirect permanently; old viewing links keep their settings; clean OBS and rented broadcast addresses unchanged. Desktop/phone journeys and redirects checked; 91 focused tests pass. Not published.
- [x] Cinematic statistics-first /london overhaul: figures visible immediately, saved London settings applied, compact viewing controls, all landmarks, touch/keyboard/full-screen, outage and no-WebGL checks; verified at 743×771, 390×844, 1920×1080 and 1280×1800; current home and published site unchanged.
- [x] London candidate is now a real 360° photograph from Westminster Bridge (Domob, 2025, CC BY-SA 4.0): drag to turn all the way round, zoom, place markers with register figures. Awaits owner review before it replaces the home page.
- [x] London candidate now uses a sharp 8,195px photograph of Westminster (Domob, 2025, CC BY-SA 4.0), no wash, blur or enlargement; words sit over the water. Checked at 743x771@2x, phone and 1920x1080. Current home and broadcasts unchanged; /london awaits owner review.
- [x] (dropped by owner, replaced by the photograph) Private page /london: real street layout from OpenStreetMap, hand-built landmarks, London time and lighting, MET Norway weather (shared reading), living-city motion, camera views, markers, indicator strip, quality levels, still-picture fallback
- [x] London candidate is now interactive: the same real photograph with measured depth (look around by moving or dragging, zoom, moving water, three place markers opening register figures); old drawn city removed. No Google tiles or map service. Checked on desktop 1440x820 and phone 390x844.
- [ ] Admin "Living London" settings panel on Agents with labelled preview conditions
- [ ] AI readiness: /llms.txt, data-feed description, robots for AI crawlers, figure markup, in-page tools; AI connector open to anyone without sign-in (owner chose Public, 17 Dec), public statistics only
- [ ] Reports in Files: asset and licence register, dependencies, running cost, quality and performance, incomplete items

## London homepage live news (27 Dec 2026)
- [x] Linked red headline ribbon and compact existing Orbit newsroom preview, muted with saved audio only; London/statistics and clean broadcasts preserved. Checked at 743×771, 390×844, 768×1024 and 1280×1800; sound, fullscreen, expand, reduced motion, hidden tabs, outages and retries pass; 981 tests pass. Real-device playback and a signed-in browser session not checked; no new AI audio generated. Not published.

## Convictions by nationality and unpublished figures (brief uploaded 2026-12-27)
- [x] /sexual-offence-convictions-by-nationality from the Ministry of Justice PNC release (18 Dec 2026): headline cards, 2020–2025 chart, searchable table, comparison, offence types, CSV, limits beside figures; four register cards; homepage ribbon lines
- [x] /not-published: figures not published, with official source, who to ask and request wording
- [ ] Per-head rates stay off until an official compatible dataset exists — waits on the publisher
- [x] Email each quote request (licensing, data feed) to ukstatsglobal@gmail.com as well as saving it for the admin page.

## Fee model and data status (brief uploaded 2026-12-27)
- [x] Four data feed tiers, licensing guide prices, Bespoke work page, legacy labels, funding page £0 and ceiling label, quote statuses for the owner, data status on figure cards, overdue releases on the calendar
- [ ] Classification and provisional/final marking are recorded only for CPI/CPIH, police recorded crime, small boats, the weather model and polling; every other figure says "Not yet recorded" until its publisher's own statement is checked and added
- [ ] "Funded by" sentence and review panel target date — wait on Marco's wording
