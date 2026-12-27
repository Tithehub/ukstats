// Measured audience figures for the sales pages. A dated copy of the site's own visit records — never an estimate.
// Replace the whole block from a fresh reading; never edit one number on its own.
export const AUDIENCE = {
  source: "UKStats' own visit records for ukstats.co.uk and stats.solutions",
  from: "2026-11-13",
  to: "2026-12-12",
  readOn: "2026-12-13",
  visits: 10966,
  pageViews: 11513,
  /** Visits by country, largest first, as recorded. */
  countries: [
    ["China", 2881],
    ["Hong Kong", 2471],
    ["Singapore", 2073],
    ["United States", 1406],
    ["United Kingdom", 797],
    ["Mexico", 434],
    ["France", 106],
    ["Norway", 62],
    ["Germany", 59],
    ["Canada", 49],
  ] as [string, number][],
  devices: [
    ["Desktop", 10018],
    ["Mobile", 912],
    ["Tablet", 4],
  ] as [string, number][],
  /** Visits that arrived from a search engine, and how long those visits lasted on average. */
  search: { visits: 601, avgSeconds: 63 },
  topPages: [
    ["/world-compare", 709],
    ["/globe", 632],
    ["/", 292],
    ["/compare-countries", 149],
    ["/history/uk-cpi", 119],
    ["/world", 100],
    ["/history/uk-cpi-electricity", 81],
    ["/register", 70],
    ["/small-boats", 69],
  ] as [string, number][],
  /** Share of all visits that viewed a single page. */
  singlePagePct: 84,
  caveats: [
    "A visit is one browser session, not one person. Unique and returning visitors are not measured, so the same person visiting twice counts twice.",
    "Most recorded visits show no activity at all: one page, no click and no time with the page on screen. The records cannot say whether those were people who left at once or automated browsers that do not identify themselves, so we do not call them either. We never decide what a visit is from its country.",
    "Engaged visits and time on screen are counts of activity. They are the figures to plan on, but they are not a verified count of people.",
  ],
  /** Things advertisers ask for that are not measured. Shown as such, never filled in. */
  notMeasured: [
    "Unique and returning visitors",
    "YouTube live stream views, watch hours and peak viewers (kept separate from website figures)",
    "Viewing on TVs, OBS and rented broadcasts, which show the broadcast without counting",
  ],
} as const;
