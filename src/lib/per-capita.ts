/**
 * Population-adjusted ("per capita") comparison for the nationality conviction page.
 * A dated, hand-checked statement of what official data exists and why no rate can be
 * calculated. Holds wording and sources only — never a rate, a population or a ranking.
 */
import { PNC_COVERAGE, PNC_PUBLISHED, PNC_SOURCE } from "./pnc-nationality";
import { PNC_YEARS } from "./pnc-nationality.data";

export const PER_CAPITA_ID = "per-capita";
export const PER_CAPITA_TITLE = "PER CAPITA — Population-Adjusted Comparison";
export const PER_CAPITA_STATUS = "Cannot be calculated from published data";
export const FOI_DRAFT_ID = "foi-draft";
/** Date every source below was last opened and read. */
export const PER_CAPITA_CHECKED = "2026-12-27";

export interface OfficialSource {
  publisher: string;
  label: string;
  url: string;
  /** ISO date of publication or last revision, as shown on the page. */
  published: string;
}

export const PER_CAPITA_SOURCES = {
  mojNotes: {
    publisher: PNC_SOURCE.publisher,
    label: `${PNC_SOURCE.title} — information sheet and table notes`,
    url: PNC_SOURCE.url,
    published: PNC_PUBLISHED,
  },
  onsDiscontinued: {
    publisher: "Office for National Statistics",
    label: "Statement on the population of the UK by country of birth and nationality series",
    url: "https://www.ons.gov.uk/news/statementsandletters/statementonpopulationoftheukbycountryofbirthandnationalityseries",
    published: "2022-10-27",
  },
  onsFoi: {
    publisher: "Office for National Statistics",
    label: "Development of nationality population estimation methodology (FOI-2026-3909)",
    url: "https://www.ons.gov.uk/aboutus/transparencyandgovernance/freedomofinformationfoi/developmentofnationalitypopulationestimationmethodology",
    published: "2026-12-22",
  },
  census: {
    publisher: "Office for National Statistics",
    label: "International migration, England and Wales: Census 2021",
    url: "https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/internationalmigration/bulletins/internationalmigrationenglandandwales/census2021",
    published: "2022-11-02",
  },
  definitions: {
    publisher: "Office for National Statistics",
    label: "Guidance on using country of birth, nationality and passports held data",
    url: "https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/internationalmigration/methodologies/guidanceonusingcountryofbirthnationalityandpassportshelddata",
    published: "2022-08-25",
  },
  guide: {
    publisher: "Office for National Statistics",
    label: "Population statistics and sources guide",
    url: "https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationestimates/methodologies/populationstatisticsandsourcesguide",
    published: "2026-11-26",
  },
} as const satisfies Record<string, OfficialSource>;

/** The three kinds of number a reader meets, in the order the page shows them. */
export const THREE_MEASURES = [
  {
    name: "Absolute count",
    plain: "How many conviction occasions were recorded.",
    answers: "How large the number is.",
    cannot: "It says nothing about the size of the group it comes from.",
    onPage: "Published — shown above",
  },
  {
    name: "Percentage share",
    plain: "A count divided by the year's total of conviction occasions.",
    answers: "What part of all recorded occasions a group makes up.",
    cannot:
      "It is a share of convictions, not of people. A large group can have a large share and a low rate.",
    onPage: "Published — shown above",
  },
  {
    name: "Population-adjusted rate",
    plain: "People convicted in a group ÷ people in that group × 100,000.",
    answers: "How common conviction is within a group of a known size.",
    cannot:
      "It needs a count of people and a population for exactly the same group. Neither is published.",
    onPage: PER_CAPITA_STATUS,
  },
] as const;

export interface Ingredient {
  need: string;
  /** What a valid rate requires. */
  required: string;
  /** What official data exists today. */
  published: string;
  /** Exactly why the published data does not fit. */
  gap: string;
  source: OfficialSource;
}

const span = `${PNC_YEARS[0]} to ${PNC_YEARS.at(-1)}`;

/** One row per thing a defensible rate needs. Each row states only what its source says. */
export const INGREDIENTS: readonly Ingredient[] = [
  {
    need: "Conviction numerator",
    required: "The number of individual people convicted, each counted once.",
    published: `Conviction occasions on the Police National Computer, ${span}.`,
    gap: "One person can be counted more than once. The Ministry of Justice says the figures are “not suitable for calculating population-based conviction rates”. A count of people is not published.",
    source: PER_CAPITA_SOURCES.mojNotes,
  },
  {
    need: "Population denominator",
    required: "The resident population of each nationality.",
    published:
      "None for individual nationalities. The annual survey series by country of birth and nationality was discontinued in 2022.",
    gap: "The Office for National Statistics says a replacement method for nationality is still being explored, with estimates planned during 2027. The Ministry of Justice also notes that population estimates for smaller nationality groups are uncertain.",
    source: PER_CAPITA_SOURCES.onsFoi,
  },
  {
    need: "Reference year",
    required: "Convictions and population for the same year.",
    published: `Convictions for each calendar year ${span}. Census population for one day, 21 March 2021.`,
    gap: "There is no population by nationality for 2022 to 2025, so five of the six conviction years have nothing to be divided by.",
    source: PER_CAPITA_SOURCES.onsDiscontinued,
  },
  {
    need: "Geographical coverage",
    required: "Both figures for the same area.",
    published: `Convictions cover ${PNC_COVERAGE}. Census 2021 also covers England and Wales; the discontinued survey series covered the UK.`,
    gap: "Coverage would match for the census day only. It does not cure the other gaps.",
    source: PER_CAPITA_SOURCES.census,
  },
  {
    need: "Age and sex",
    required: "Both figures split by sex and age band, so like is compared with like.",
    published:
      "The conviction tables have no age or sex breakdown. Mid-year population estimates have age and sex but no nationality.",
    gap: "The Ministry of Justice says differences in age and sex between nationality populations “can influence offending and conviction patterns” and that comparisons ignoring them “may be misleading”.",
    source: PER_CAPITA_SOURCES.guide,
  },
  {
    need: "Matching definition",
    required: "The same meaning of “nationality” above and below the line.",
    published:
      "Convictions use the first nationality recorded by police, unverified. The census records passports held, which the Office for National Statistics calls a proxy for nationality.",
    gap: "The two are different measures. Police categories are also non-standard and “may not align with … classifications used in population statistics”.",
    source: PER_CAPITA_SOURCES.definitions,
  },
];

export interface Definition {
  term: string;
  means: string;
  recordedIn: string;
  inConvictionData: boolean;
}

/** Four different things that are often confused. Only the first is in the conviction tables. */
export const DEFINITIONS: readonly Definition[] = [
  {
    term: "Nationality",
    means:
      "The country a person is a national of. It can change, and a person can have more than one.",
    recordedIn:
      "Police National Computer (first nationality recorded, not independently verified). In population statistics: the discontinued survey series; Census 2021 offers passports held as a proxy.",
    inConvictionData: true,
  },
  {
    term: "Country of birth",
    means: "Where a person was born. It never changes. Many people born abroad are British.",
    recordedIn: "Census 2021. Not in the conviction tables.",
    inConvictionData: false,
  },
  {
    term: "Citizenship",
    means:
      "Legal membership of a state, including British citizenship gained by naturalisation or registration, and dual citizenship.",
    recordedIn:
      "Not in the conviction tables. The Ministry of Justice notes that someone recorded with a foreign nationality “may also be a British national”.",
    inConvictionData: false,
  },
  {
    term: "Immigration status",
    means:
      "A person's permission to be in the UK — for example settled status, a visa, an asylum claim or none.",
    recordedIn: "Home Office records. Not in the conviction tables or the census.",
    inConvictionData: false,
  },
];

/** The method UKStats would apply if, and only if, every ingredient were published. */
export const METHOD_IF_PUBLISHED = [
  "Numerator: individual people convicted of a sexual offence in a calendar year, each counted once, by recorded nationality, sex and age band.",
  "Denominator: the official estimate of usual residents of the same nationality, sex and age band, at the middle of the same year.",
  `Coverage: ${PNC_COVERAGE} for both.`,
  "Calculation: numerator ÷ denominator × 100,000, shown with both figures, the year and the official uncertainty range beside it.",
  "Age and sex: rates shown within each sex and age band, and standardised to one reference population before any two groups are compared.",
  "Suppressed, unknown or unlisted cells stay as published. No rate is calculated from them, and Unknown is never treated as foreign.",
  "No rate is published until the method has been independently checked.",
] as const;

export interface FoiPart {
  to: string;
  /** Matches a body in the Not Published contact routes. */
  holder: string;
  asks: readonly string[];
}

export const FOI_PARTS: readonly FoiPart[] = [
  {
    to: "Ministry of Justice",
    holder: "Ministry of Justice",
    asks: [
      `For each calendar year ${span}, the number of distinct individuals (each person counted once per year) convicted of a sexual offence in ${PNC_COVERAGE}, by first recorded nationality.`,
      "The same figures broken down by sex and by age band at conviction (for example 10–17, 18–24, 25–34, 35–44, 45–54, 55–64, 65 and over).",
      "The number of those individuals with more than one nationality recorded, and the number with nationality recorded as Unknown.",
      "Any assessment held of the completeness and accuracy of nationality recording on the Police National Computer.",
    ],
  },
  {
    to: "Office for National Statistics",
    holder: "Office for National Statistics",
    asks: [
      `The estimated usually resident population of ${PNC_COVERAGE} by individual nationality, sex and age band, for each year ${span}, or for the most recent years held, with confidence intervals or other quality measures.`,
      "The planned publication date and coverage of the nationality population estimates described in FOI-2026-3909.",
      "Any guidance held on using nationality population estimates as the denominator for criminal justice rates.",
    ],
  },
  {
    to: "Home Office",
    holder: "Home Office",
    asks: [
      "Whether conviction records are, or can be, matched to Home Office records to confirm nationality and immigration status.",
      `Any existing tables of people convicted of sexual offences in ${PNC_COVERAGE}, ${span}, by verified nationality or by immigration status at the time of the offence.`,
    ],
  },
];

/** Request wording a visitor can copy. States requests only — never a figure. */
export function foiDraft(part: FoiPart): string {
  return [
    `To: ${part.to}`,
    "",
    "Subject: Freedom of Information request — data needed for population-adjusted conviction rates by nationality",
    "",
    "Under the Freedom of Information Act 2000, please provide the following existing recorded information:",
    "",
    ...part.asks.map((a, i) => `${i + 1}. ${a}`),
    "",
    "I accept that small numbers may be suppressed to protect individuals, and would welcome wider groupings where that allows a figure to be released.",
    "",
    "If any of this information is not held, please say so, and say whether there are plans to collect or publish it. If the request would exceed the cost limit, please advise how it could be narrowed.",
    "",
    `Background: the ${PNC_SOURCE.publisher} release “${PNC_SOURCE.title}” counts conviction occasions rather than people and states that it should not be used to calculate population-based conviction rates. ${PNC_SOURCE.url}`,
  ].join("\n");
}

export const foiDraftAll = (): string => FOI_PARTS.map(foiDraft).join("\n\n----------\n\n");
