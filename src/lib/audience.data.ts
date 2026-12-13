// Measured audience figures for the sales pages. A dated copy of the site's own visit records — never an estimate.
// Replace the whole block from a fresh reading; never edit one number on its own.
export const AUDIENCE = {
  source: "UKStats' own visit records for ukstats.co.uk and stats.solutions",
  from: "2026-11-13", to: "2026-12-12", readOn: "2026-12-13",
  visits: 10966,
  pageViews: 11513,
  /** Visits by country, largest first, as recorded. */
  countries: [["China", 2881], ["Hong Kong", 2471], ["Singapore", 2073], ["United States", 1406], ["United Kingdom", 797], ["Mexico", 434], ["France", 106], ["Norway", 62], ["Germany", 59], ["Canada", 49]] as [string, number][],
  devices: [["Desktop", 10018], ["Mobile", 912], ["Tablet", 4]] as [string, number][],
  /** Visits that arrived from a search engine, and how long those visits lasted on average. */
  search: { visits: 601, avgSeconds: 63 },
  topPages: [["/world-compare", 709], ["/globe", 632], ["/", 292], ["/compare-countries", 149], ["/history/uk-cpi", 119], ["/world", 100], ["/history/uk-cpi-electricity", 81], ["/register", 70], ["/small-boats", 69]] as [string, number][],
  /** Share of all visits that viewed a single page. */
  singlePagePct: 84,
  caveats: [
    "A visit is one browser session, not one person. Unique and returning visitors are not measured.",
    "84% of all visits viewed a single page. The records cannot tell people from automated visitors, so read the total with care; visits from search engines (about a minute each) are the clearer sign of readers.",
  ],
  /** Things advertisers ask for that are not measured yet. Shown as such, never filled in. */
  notMeasured: ["Unique and returning visitors", "Live stream views, watch hours and peak viewers", "Sponsor impressions (sponsor clicks are recorded from the next published version)"],
} as const;
