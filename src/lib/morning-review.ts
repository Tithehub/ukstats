/** Source-verification record; actual decisions are stored in the admin draft queue. */
export const COVERAGE_PRIORITIES = [
  {
    title: "National population — Australia, Canada, United States",
    url: "https://www.abs.gov.au/statistics/people/population",
    detail:
      "Already present in the annual World Bank profiles, but missing from the faster national registers. Assess ABS, Statistics Canada and US Census national estimates. Match resident population definitions and reference dates before connecting series.",
  },
  {
    title: "National accounts — quarterly GDP",
    url: "https://www.bea.gov/data/gdp/gross-domestic-product",
    detail:
      "US BEA, ABS and Statistics Canada are the appropriate publishers. Annual World Bank GDP already exists. Quarterly growth, annualised growth and nominal totals must remain separate; exact machine-readable series mapping is still required.",
  },
  {
    title: "Australia cash rate target",
    url: "https://www.rba.gov.au/statistics/cash-rate/",
    detail:
      "The official public page responds, but the existing automated table download is blocked. Verify a stable official download and effective-date rules before replacing the no-feed notice.",
  },
  {
    title: "Canada asylum claims",
    url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/refugees/asylum-claims/processed-claims.html",
    detail:
      "The official IRCC publication responds. Validate table structure, monthly revisions and coverage. Claims are not border encounters, arrivals or migration totals.",
  },
  {
    title: "Australia crime and housing definitions",
    url: "https://www.abs.gov.au/statistics",
    detail:
      "Select precise national measures and verify downloadable official series. Offenders are not offences; housing starts are not house prices. Do not rank these against UK measures without matched definitions.",
  },
] as const;

export const DRAFT_REVIEW = [
  {
    title: "Average weekly earnings explainer",
    result:
      "Approved and read back on its public page on 21 October. Verified against live ONS KAB9: whole-economy total pay, seasonally adjusted, excluding arrears.",
  },
  {
    title: "Public sector current receipts explainer",
    result:
      "Approved and read back on its public page on 21 October. Verified against ONS ANBT: current-price, non-seasonally-adjusted receipts, annual calendar-year totals and monthly revisions.",
  },
  {
    title: "Clothing and footwear — two social drafts",
    result:
      "Approved, not posted. Live ONS D7GA confirms 0.2% for August 2026 on 21 October; check for the scheduled 21 October release before manually posting.",
  },
  {
    title: "Poland health spending — two social drafts",
    result:
      "Approved, not posted. Eurostat gov_10a_exp cell independently verified on 21 October: PL, S13, GF07, TE, PC_GDP, 2024 = 6.1%. General-government expenditure on health, not total health spending.",
  },
  {
    title: "GDP upcoming release — two social drafts",
    result:
      "Reject: the claimed 19 October release is now past and was not verified. ONS IHYQ confirms the figure but not that release date; a valid figure does not validate the announcement.",
  },
  {
    title: "Weather-model releases — four social drafts",
    result:
      "Reject: these are weather-model outputs, not official statistics. The generator already excludes them. Nothing posted.",
  },
] as const;
