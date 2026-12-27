/**
 * Population-adjusted ("per capita") comparison for the nationality conviction page.
 * A dated, hand-checked statement of what official data exists and what is still missing.
 * Holds wording and sources only; the figures and the calculation live in per-capita-rates.ts.
 */
import { PNC_COVERAGE, PNC_PUBLISHED, PNC_SOURCE } from "./pnc-nationality";
import { PNC_YEARS } from "./pnc-nationality.data";

export const PER_CAPITA_ID = "per-capita";
export const PER_CAPITA_TITLE = "PER CAPITA — Population-Adjusted Comparison";
export const PER_CAPITA_STATUS = "Calculated for 2020, 2021 and 2022 only";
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
    plain: "A count in a group ÷ people in that group × 100,000.",
    answers: "How common conviction occasions are relative to the size of a group.",
    cannot:
      "It is only as good as the population figure, and here it counts occasions, not people. It is not adjusted for age or sex.",
    onPage: "Calculated below where an official population exists",
  },
] as const;

export interface Ingredient {
  need: string;
  /** Short state of play shown beside the heading. */
  status: string;
  /** What a valid rate requires. */
  required: string;
  /** What official data exists today. */
  published: string;
  /** Exactly what is still missing or does not fit. */
  gap: string;
  source: OfficialSource;
}

const span = `${PNC_YEARS[0]} to ${PNC_YEARS.at(-1)}`;

/** One row per thing a defensible rate needs. Each row states only what its source says. */
export const INGREDIENTS: readonly Ingredient[] = [
  {
    need: "Conviction numerator",
    status: "Occasions used — people not published",
    required: "The number of individual people convicted, each counted once.",
    published: `Conviction occasions on the Police National Computer, ${span}.`,
    gap: "One person can be counted more than once, so the rates above are occasions per 100,000 residents, not people convicted. The Ministry of Justice says the figures are “not suitable for calculating population-based conviction rates”.",
    source: PER_CAPITA_SOURCES.mojNotes,
  },
  {
    need: "Population denominator",
    status: "2020, 2021 and 2022 only",
    required: "The resident population of each nationality.",
    published:
      "British and non-British nationals from the Annual Population Survey for 2020 and the year to June 2021; Census 2021 passports held; an experimental non-UK-born estimate for June 2022.",
    gap: "The survey series was discontinued in 2022. The Office for National Statistics says a replacement method for nationality is still being explored, with estimates planned during 2027. Nothing exists for England and Wales for 2023 to 2025.",
    source: PER_CAPITA_SOURCES.onsFoi,
  },
  {
    need: "Reference year",
    status: "Three of six years",
    required: "Convictions and population for the same year.",
    published: `Convictions for each calendar year ${span}. Population for 2020, the year to June 2021, census day 21 March 2021 and 30 June 2022.`,
    gap: "There is no population to divide by for 2023, 2024 or 2025. UKStats does not carry an older population forward.",
    source: PER_CAPITA_SOURCES.onsDiscontinued,
  },
  {
    need: "Geographical coverage",
    status: "Matches",
    required: "Both figures for the same area.",
    published: `Convictions cover ${PNC_COVERAGE}. Every population figure used is for England and Wales.`,
    gap: "The newer non-UK-born estimates for 2023 and 2024 cover the whole UK, so they are not used.",
    source: PER_CAPITA_SOURCES.census,
  },
  {
    need: "Age and sex",
    status: "Not available",
    required: "Both figures split by sex and age band, so like is compared with like.",
    published:
      "The conviction tables have no age or sex breakdown. Mid-year population estimates have age and sex but no nationality.",
    gap: "No rate here is adjusted for age or sex. The Ministry of Justice says differences in age and sex between nationality populations “can influence offending and conviction patterns” and that comparisons ignoring them “may be misleading”.",
    source: PER_CAPITA_SOURCES.guide,
  },
  {
    need: "Matching definition",
    status: "Close for 2020–2021, different for 2022",
    required: "The same meaning of “nationality” above and below the line.",
    published:
      "Convictions use the first nationality recorded by police, unverified. The survey uses the nationality a person states; the census records passports held, which the Office for National Statistics calls a proxy for nationality; the 2022 estimate is by country of birth.",
    gap: "None is the same measure as the police record. Police categories are also non-standard and “may not align with … classifications used in population statistics”.",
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

/** The fuller method UKStats will apply if, and only if, every ingredient is published. */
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
