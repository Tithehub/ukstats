# UKStats V2 — audit and layout proposal

**Status: awaiting your approval. Nothing on the live site has changed.**
The proposed layout is a working page you can open now in the preview at **/v2**. It uses the site's real figures and existing parts, is not linked from anywhere and is hidden from search engines.

## 1. What exists today (the baseline)

Recoverable baseline: the saved version from before this proposal ("Final independence update"). V2 work is added on top and can be rolled back to it.

| Area | What is there |
| --- | --- |
| Pages | 117 page files, 3,696 addresses in the sitemap |
| UK figures | 129 official figures in 12 topics; 115 currently published; 35 with full history pages |
| Countries | 30+ country registers (Eurostat and national offices), world rankings for 200+ countries (World Bank) |
| Live energy | Electricity dashboard, energy broadcast, price and consumption history, Europe rankings, cost calculator |
| Globe | Interactive globe with official travel advice, flights, migration, news and camera layers |
| Broadcast | 24/7 stream page, globe broadcast, energy broadcast, studio view, rented branded streams |
| Play | 8 quiz games with leaderboards, Daily 5 |
| Accounts | Sign-in, profile, custom live pages ("My pages"), saved shareable pages |
| Business | Sponsorship (self-serve dashboard, admin approval), daily PDF reports, widgets, data API page, Rent UKStats, business directory, press kit |
| Admin | Agents page: figures checks, games, leaderboards, marketing drafts, social posting, stream settings, edition switch |
| Stored data | 48 tables (figures history, snapshots, scores, sponsors, reports, pages, roles and more) |
| Tests | 123 test files: 661 pass, 8 fail. The 8 failed before this work too (sponsor banner review ×6, leaderboard picker, globe broadcast side panel) |

Parts V2 reuses rather than rebuilds: the figures feed and its saved copy, figure cards and sparklines, history charts, live energy readings and mix bar, energy price series, register search, country registry, globe, broadcast frames, theme switch, sign-in, footer.

## 2. Proposed layout (see /v2)

**Desktop — four areas**
```text
+--------------------------------------------------------------------------------+
| [=] UKStats  [ Search…            ]   [United Kingdom v] Broadcast  My dashboard  Theme  Sign in [=] |
+-----------+--------------------------------------------------+-----------------+
| OVERVIEW  | United Kingdom · London time · 115 of 129 figures | LATEST RELEASES |
| ECONOMY   |--------------------------------------------------| UPCOMING        |
| ENERGY    | Economy: debt, GDP, inflation, jobs, pay, tax… | DAILY CHALLENGE |
| POPULATION| Electricity right now (live readings)            | BROADCAST       |
| HOUSING   | Energy prices (yearly statistics, not live)      |                 |
| SOCIETY   | Population · Housing · Society · Environment     |                 |
| …         | Global                                           |                 |
+-----------+--------------------------------------------------+-----------------+
```
Both side columns fold away with one button and the choice is remembered on that device.

**Phone and tablet** — not a shrunken desktop: one bar with menu, search and broadcast; country picker; a swipeable row of topic chips that jump down the page; figures two to a row; releases, challenge and broadcast follow underneath; the existing bottom tab bar stays.

**Every figure tile shows:** name, published value, direction in words and symbols (not colour alone), small history line, publisher, period, how often it is published, age, next release and a link to its history. Live readings are labelled Live / Estimated / Delayed with their measurement time; yearly energy prices are labelled "yearly statistic, not live".

**If a publisher does not answer**, the tile says so and shows nothing in place of the figure.

## 3. Where every existing feature goes

| Section | Existing pages it holds |
| --- | --- |
| Overview | Dashboard (home), all UK statistics, release calendar, daily statement, compare figures, sources, source availability |
| Economy | Public finances / GDP / jobs, inflation and cost of living, debt history, tax vs welfare, public and council spending, foreign aid, gold reserves |
| Energy | Live electricity grid, energy prices and bills history (Europe rankings and calculator inside) |
| Population | Population and migration, visas, irregular immigration, small boats |
| Housing | Housing figures, house price history, moving comparison |
| Society | Crime, city crime rankings, NHS, education, happiest places, defence, polling, parties, governments, politics explained, founding documents, scandals, grooming gangs inquiry, citizen journalists, preparedness |
| Environment | Weather, national alerts, maps, UK regions |
| Global | Globe, world rankings, country registers, compare countries, rest of the world |
| Play | Games and leaderboards, Daily 5 |
| Broadcast | UKStats Live, globe broadcast, energy broadcast |
| Business | Sponsor, our sponsors, PDF reports, widgets, data API, Rent UKStats, business directory, press kit, support |
| Account (top bar) | My dashboard (existing "My pages"), profile, create a page, sponsorship and stream dashboards |
| Footer only | About, terms, Founder's Dedication (unchanged, still separate) |

No address changes. Every current link keeps working; the sitemap is untouched.

**Home page contents that move rather than disappear:** the globe stays on the home page below the dashboard and loads only when reached; the live stream panel and the latest-videos ribbon stay below it; the founding documents strip becomes a link in Society.

## 4. Things in the brief that have no official feed on the site yet

These are **not** shown in V2 until a real source is added — no empty sections and no placeholder numbers:
interest rates, trade, productivity, births and deaths, population projections, mortgage statistics, housing affordability, construction and housing supply, emissions and climate series, energy comparisons outside Europe.

## 5. Problems found during the audit

1. **Figures could go blank after one failed check — fixed today.** At 16:27 a refresh in which some publishers did not answer replaced the saved figures with a shorter set: national debt went blank and 30 figures (mostly crime and migration) dropped out until 16:46. The site now keeps the last verified figure, with its original dates and a note, for up to a week when a publisher fails to answer. This is the one change made outside the proposal, because it affected real figures; it reaches the live site when you publish.
2. **Sponsors in the right-hand panel** (brief section 4D) conflicts with the published promise "Sponsors never appear next to figures". The proposal keeps sponsors away from figures — your decision is asked below.
3. Site search finds pages only; figures are searched in the register. "Instant answers" (stage P1) will join the two.
4. Horse racing pages exist but are deliberately hidden until launch; V2 leaves them hidden.
5. The parody game stays linked only from the dedication page, as agreed.

## 6. Build steps after approval (P0, smallest safe batches)

1. Make the dashboard the home page, with the globe, stream and videos below it.
2. One menu everywhere: the new top bar and sections on every page, phone menu included.
3. One figure-tile family (compact, standard, chart, comparison) used by the home page, register and country pages; country picker opens each country's dashboard.
4. Energy, globe and broadcast joined in; full test run; completion report.

Not in P0: instant answers, personal dashboard changes, sharing graphics, admin controls for the home page, analytics (P1); broadcast scene rotation, notifications, postcode data (P2).

**Running costs:** no new paid services. The dashboard reads the same saved copies the site already keeps; live energy readings are fetched only while someone is viewing.
