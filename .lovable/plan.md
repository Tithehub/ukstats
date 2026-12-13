# UKStats V2 — Master Sprint 02

One coordinated sprint in your priority order. Nothing is published, no price changes, no paid voicing, no change to the approved broadcast design, and no new broadcast scheduling without your approval.

## Where things stand today (checked just now)

Done and verified in the preview, waiting for you to publish:
- Control centre over the broadcast with search, viewing controls, Now/Next, six categories, and the "Live" link back from other pages.
- Home page sends 92 real links to search engines (it sent none) and shows a plain list with scripts off.
- Privacy and Contact pages, branded share picture on the home page, sponsors off the Founder's Dedication and parody game.

Findings against the audits:
- Explainer pages: all 156 explainer addresses in the live sitemap answer correctly right now. I cannot reproduce the 15 broken ones without the audit's list of addresses.
- Share picture: pages without their own picture (including /advertise) fall back to an automatic screenshot. Confirmed.
- Failing checks: 8, in three files (6 sponsor banner review, 1 broadcast side panel, 1 leaderboard list).
- "Harbour & Hale Estate Agents" is a built-in example shown in the sponsor preview and banner, not a real sponsor.
- Six sponsors are listed as live and paid. Only RAREITUP has a card subscription behind it. GoPharma, Gold.live, XPRE, YachtFino and SS Global were added by hand with no payment record.
- The sponsor strip sits in the site footer, so it appears on the grooming gangs inquiry page.
- Products that exist with prices in the site: Supporter £5 and Sponsor £10 a month; branded stream £9, widgets £29, dashboard £99, data feed £49 and £249 a month; remove-sponsor-box +£49; reports 75p / £2.49 / £9.99 / £99. I found no separate "£49 sponsorship plan"; the £49 is the sponsor-box removal.
- The public widgets and data pages say "free". The paid versions are the branded ones sold through Rent UKStats. The menu and pages should say so clearly.

## Stage 1 — Reliability, search engines, trust (P0)

1. Explainers: add an automatic check that every explainer, history and sitemap address opens, so a figure dropping out can never silently break a page. Pages whose figure is temporarily unavailable keep their written content and show "No live feed". Fix the 15 once I have the list; moved pages get a proper permanent redirect to their real replacement, never to the home page.
2. Share picture: the branded UKStats picture becomes the site-wide fallback; pages with their own figure picture keep it. Check the tags in the raw page for /advertise and the other commercial pages.
3. Fix the 8 failing checks at their cause, without loosening them.
4. Sponsors:
   - Remove Harbour & Hale from anything a visitor sees; previews use a clearly marked "Example" card.
   - Add a sponsor type: paying sponsor, connected company, UKStats promotion, expired. Each shows its own label. Only card-backed sponsors are called sponsors.
   - XPRE, YachtFino, GoPharma, Gold.live and SS Global are relabelled once you confirm the wording (question below). Until then they show as "Listed by UKStats", not as paying sponsors.
   - Remove the sponsor strip from the grooming gangs inquiry page and from the other political pages (parties, polling, scandals, governments, online speech, citizen journalists) so no sponsor appears to back political content. The broadcast's Recommended cards stay as approved.
5. Control centre: rename the business tile "For Business" and add the branded stream, branded dashboard, branded widgets and data feed entries pointing at the Rent UKStats page sections. Things the site does not have stay out.
6. Fresh security scan and an accessibility pass on the home page, control centre and commercial pages; fix what they find.

## Stage 2 — Selling what already exists (P0)

7. One product list in the code, read from the existing prices, checked against the card-payment catalogue in test mode. Each product marked Working, Enquiry only or Planned.
8. /advertise rebuilt as a proper sales page: what you get, where it appears (with real screenshots), packages and approved prices, audience section, questions and answers, buy and enquire buttons. No invented numbers. Any "10,000 visits" style claim is removed unless the measured figure supports it.
9. /rent, /reports, /api-docs, /embed and /widget each get the same clear structure: what it does, who it is for, a real demonstration, price, how to buy, questions.
10. Quiet, relevant prompts on existing pages (no pop-ups): figures pages to widgets and data, history pages to reports, the data page to the paid feed, custom pages to the branded dashboard, the Live link area to "rent your own stream".
11. Checkout tested in test mode only for each product, as a test customer, with no real charge. I will report exactly which ones I completed.

## Stage 3 — Audience figures and marketing (P1)

12. Audience section on /advertise and a downloadable media kit, built only from measured figures with their dates and source: visitors, page views, countries and devices from the site's own visit records. YouTube figures shown separately if the channel's own figures can be read; otherwise "Not yet measured".
13. Start measuring sponsor impressions and clicks, commercial page views, checkout starts and enquiry sends, with the existing visit recording. Until there is data, the page says "Measuring since <date>".
14. Commercial dashboard on the Agents page: visitors, where they came from, menu use, product views, enquiries, checkout starts, payments, active subscriptions, monthly recurring income, cancellations. Payment figures come only from confirmed payment records.
15. UKStats' own promotions for the broadcast's existing sponsor box (Sponsor from £5, Rent your stream, Widgets, Data feed, Dashboard, Reports, Enquiries), each labelled "UKStats", with its own trackable link and QR code, wide and upright. Built switched off, with an admin panel for on/off, how often, dates and destination. They only ever fill empty slots, never a paying sponsor's. You see previews before anything goes on air.
16. Sales sheets (PDF) for local businesses and for broadcasters, publishers and developers, from the verified product list. Nothing is sent or posted.

## Stage 4 — Intelligence backlog (P1/P2)

17. Energy LIVE scenes for the broadcast: generation mix, renewables, interconnectors, demand history, household and business prices, Europe. Built as previews like the existing one; the six-minute slot stays off until you approve.
18. History charts inside the LIVE sections, with "live reading" and "published statistic" clearly marked.
19. Kept on the backlog, not in this sprint: news pages by subject, saved statistics and favourites, global energy comparisons, predictions, methodology page, physical-device testing, presenter line restarting when a phone turns.

## Presenter voice

Unchanged and still off. The report will give readiness, known playback issues, storage and the cost estimate already agreed (first fill up to about 35 credits, then roughly 2 to 5 a day within your limits). No paid test without your say-so.

## What I need from you (work carries on without these)

- The audit's list of the 15 broken explainer addresses.
- How to describe XPRE and YachtFino (and GoPharma, Gold.live, SS Global): for example "Connected company — same founder".
- The legal operator name, address and contact email for Privacy and Contact. Until then they stay as they are.
- Approval before: publishing, any promotion going on air, the Energy slot, any price change.

## Report

One report with the 20 items the brief lists, including before and after screenshots, the product inventory, checkout test results, the audience figures and what is not yet measured, test results, and the remaining backlog. Emulated-browser checks will be marked as such. Credits used cannot be measured from inside the project.

## Technical details

- Explainers: `explained.$metricId.tsx` falls back to written explainers and fixed series ids when a metric is absent; new test walks sitemap ids against route loaders' id sources; redirects in the route `beforeLoad` with status 301.
- Share picture: default `og:image` / `twitter:image` on leaf routes via a shared `brandOg()` helper (not on `__root`, whose head merges into children), reusing `public/og/ukstats-live.jpg`.
- Sponsors: migration adding `kind` (`paying | connected | internal | expired`) to `sponsors`, default derived from `stripe_subscription_id`; `SponsorBanner`/footer strip read `kind` for the label; `partisan-pages.ts` extended to a `noSponsorPages` list with tests; `SponsorPreview` example flagged and never rendered in public lists.
- Products: `src/lib/products.ts` built from `sponsor-plans`, `rent-pricing.ts`, `reports.ts`; test asserts prices equal those sources; checkout tests use the Stripe sandbox environment already wired (`environment: "sandbox"`).
- Audience: server function reading the project's visit analytics into `payload_cache "audience-v1"` with period and source; no figure rendered without both.
- Events: `project.sponsor_impression`, `project.sponsor_click`, `project.product_viewed`, `project.checkout_started`, `project.enquiry_sent`, registered in `.lovable/events.json`; deduplicated per page view.
- Promotions: `payload_cache "house-promos"` config (admin server functions); slides appended after paying sponsors in the home/own stream only behind an `enabled` flag that defaults to false; `BroadcastView` change limited to reading that list, shown to you first.
- Energy scenes: extend `broadcast-segment.ts` with further `?segment=` previews; `ENERGY_SEGMENT_PROPOSAL.enabled` stays false.
- Control centre: `v2-nav.ts` gains hash targets for `/rent` sections; tests updated.
