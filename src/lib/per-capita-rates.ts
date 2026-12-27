/**
 * Per capita conviction-occasion rates: a UKStats calculation from two official figures.
 * A rate exists only where the Office for National Statistics published a population for
 * England and Wales for that year. Nothing is rolled forward, estimated or filled in.
 */
import {
  CENSUS_PASSPORTS,
  MID_2022,
  NON_UK_BORN_2022,
  SURVEY_BY_YEAR,
  SURVEY_PAGE,
} from "./per-capita-population.data";
import { PNC_YEARS, type PncCell } from "./pnc-nationality.data";
import { OTHER_RECORDED, UK, UNKNOWN, cellFor } from "./pnc-nationality";

export const PER = 100_000;
/** Conviction occasions per 100,000 residents; null unless both figures are real positive numbers. */
export function ratePer100k(count: PncCell, population: number | null): number | null {
  return typeof count === "number" && typeof population === "number" && population > 0
    ? (count / population) * PER
    : null;
}
export const rateText = (r: number | null): string => (r === null ? "No rate" : r.toFixed(1));
export const wholeText = (n: number): string => n.toLocaleString("en-GB");

export type Basis = "nationality" | "birth";
export interface Denominator {
  population: number;
  /** Outer 95% bounds where the publisher gives confidence intervals; otherwise null. */
  low: number | null;
  high: number | null;
  label: string;
  /** How the figure was put together from the publisher's cells. */
  working: string;
}
export interface GroupRate {
  /** Row in the conviction tables. */
  name: string;
  count: PncCell;
  denominator: Denominator;
  rate: number | null;
  /** Rate using the population's outer bounds: [lowest, highest]. */
  range: [number, number] | null;
}
export interface YearRates {
  year: number;
  basis: Basis | null;
  /** Why no rate is shown, when basis is null. */
  missing: string | null;
  source: {
    publisher: string;
    label: string;
    url: string;
    published: string;
    period: string;
  } | null;
  groups: GroupRate[];
  unknown: PncCell;
  cautions: string[];
}

const ONS = "Office for National Statistics";
type SurveyYear = keyof typeof SURVEY_BY_YEAR;
const hasSurvey = (y: number): y is 2020 | 2021 => String(y) in SURVEY_BY_YEAR;

function group(name: string, year: number, d: Denominator): GroupRate {
  const count = cellFor(name, year);
  const lo = d.high === null ? null : ratePer100k(count, d.high);
  const hi = d.low === null ? null : ratePer100k(count, d.low);
  return {
    name,
    count,
    denominator: d,
    rate: ratePer100k(count, d.population),
    range: lo !== null && hi !== null ? [lo, hi] : null,
  };
}

function surveyDenominator(year: 2020 | 2021, key: "british" | "nonBritish"): Denominator {
  const s = SURVEY_BY_YEAR[String(year) as SurveyYear][key];
  const population = s.england.estimate + s.wales.estimate;
  // The interval of a sum is never wider than the sum of the intervals, so this is an outer bound.
  const ci = s.england.ci + s.wales.ci;
  return {
    population,
    low: population - ci,
    high: population + ci,
    label: key === "british" ? "British nationals" : "Non-British nationals",
    working: `England ${wholeText(s.england.estimate)} (cell ${s.england.cell}, ±${wholeText(s.england.ci)}) + Wales ${wholeText(s.wales.estimate)} (cell ${s.wales.cell}, ±${wholeText(s.wales.ci)})`,
  };
}

const NO_POPULATION: Record<number, string> = {
  2023: "No official population by nationality or country of birth for England and Wales. The only estimate of the non-UK-born population for mid-2023 covers the whole UK.",
  2024: "No official population by nationality or country of birth for England and Wales. The only estimate of the non-UK-born population for mid-2024 covers the whole UK.",
  2025: "No official population by nationality or country of birth has been published for 2025.",
};

/** Rates for recorded UK nationality and all other recorded nationalities, one year. */
export function yearRates(year: number): YearRates {
  const unknown = cellFor(UNKNOWN, year);
  if (hasSurvey(year)) {
    const s = SURVEY_BY_YEAR[String(year) as SurveyYear];
    return {
      year,
      basis: "nationality",
      missing: null,
      source: {
        publisher: ONS,
        label: `Population by country of birth and nationality, Table ${s.table} (Annual Population Survey)`,
        url: SURVEY_PAGE,
        published: s.published,
        period: s.period,
      },
      groups: [
        group(UK, year, surveyDenominator(year, "british")),
        group(OTHER_RECORDED, year, surveyDenominator(year, "nonBritish")),
      ],
      unknown,
      cautions: [
        "Survey estimate of people living in households; most communal establishments, such as prisons and hostels, are not covered.",
        "Nationality in the survey is what the person told the interviewer; in the conviction tables it is what police recorded. They are close but not the same.",
        ...(year === 2021
          ? ["Population is for the year to June 2021; convictions are for calendar year 2021."]
          : []),
      ],
    };
  }
  if (year === 2022) {
    const nonUk = NON_UK_BORN_2022.euBorn + NON_UK_BORN_2022.nonEuBorn;
    return {
      year,
      basis: "birth",
      missing: null,
      source: {
        publisher: ONS,
        label: "International migration research, progress update: November 2022 (experimental)",
        url: NON_UK_BORN_2022.url,
        published: NON_UK_BORN_2022.published,
        period: "30 June 2022",
      },
      groups: [
        group(UK, year, {
          population: MID_2022.population - nonUk,
          low: null,
          high: null,
          label: "UK-born residents",
          working: `Mid-2022 population ${wholeText(MID_2022.population)} − non-UK-born ${wholeText(nonUk)} (UKStats subtraction)`,
        }),
        group(OTHER_RECORDED, year, {
          population: nonUk,
          low: null,
          high: null,
          label: "Non-UK-born residents",
          working: `EU-born ${wholeText(NON_UK_BORN_2022.euBorn)} + non-EU-born ${wholeText(NON_UK_BORN_2022.nonEuBorn)}`,
        }),
      ],
      unknown,
      cautions: [
        "Population is by country of birth; convictions are by police-recorded nationality. These are different groups: many people born abroad are British nationals, so this year is not comparable with 2020 or 2021.",
        "The Office for National Statistics describes the non-UK-born figure as experimental and provisional, and gives no margin of error.",
      ],
    };
  }
  return {
    year,
    basis: null,
    missing: NO_POPULATION[year] ?? "No official population has been published for this year.",
    source: null,
    groups: [],
    unknown,
    cautions: [],
  };
}

export const allYearRates = (): YearRates[] => PNC_YEARS.map((y) => yearRates(y));

export const CENSUS_YEAR = 2021;
export interface PassportRate {
  name: string;
  count: PncCell;
  passportHolders: number;
  rate: number | null;
}
/**
 * Individual nationalities, 2021 only, against Census 2021 passports held. Listed in the
 * census's own order — never sorted by rate. A suppressed count gives no rate.
 */
export function passportRates(): PassportRate[] {
  return Object.entries(CENSUS_PASSPORTS.byCountry).map(([name, passportHolders]) => {
    const count = cellFor(name, CENSUS_YEAR);
    return { name, count, passportHolders, rate: ratePer100k(count, passportHolders) };
  });
}
