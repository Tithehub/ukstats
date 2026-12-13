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
- [ ] S1 explainer/sitemap address check and fallback; 15 audit addresses — waits on the owner's list
- [ ] S1 branded share picture as site-wide fallback
- [ ] S1 fix the 8 failing checks
- [ ] S1 sponsor types and labels, Harbour & Hale example removed from public view, no sponsors on political pages — final wording waits on the owner
- [ ] S1 "For Business" tile with branded products
- [ ] S1 founder attribution: sponsor kinds Founder's venture / Connected company / Paid sponsor / UKStats promotion; RareItUp, GoPharma, XPRE, Gold.live, YachtFino as founder's ventures; SS Global kept, classification waits on the owner; Founder's Portfolio section and founder profile on About; founder ventures fill only unsold slots
- [ ] S1 security scan and accessibility pass
- [ ] S2 product list, /advertise sales page, product pages, prompts, test-mode checkout
- [ ] S3 audience figures, media kit, measurement events, commercial dashboard, own promotions (off), sales sheets
- [ ] S4 Energy scenes (previews only), history charts in LIVE sections
- [ ] Privacy/Contact: show ukstatsglobal@gmail.com as the contact email (no operator name or address given)
- [ ] Identify the audit's 15 broken explainer addresses independently (sitemaps, git history, saved explainers, links, live 404s); restore or 301; report any left unidentified
