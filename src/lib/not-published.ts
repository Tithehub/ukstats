import type { Metric } from "./uk-stats";
import { NOT_PUBLISHED as GROOMING_NOT_PUBLISHED } from "./grooming-inquiry.data";
import { PNC_PATH, PNC_PUBLISHED, PNC_SOURCE } from "./pnc-nationality";
import { FOI_DRAFT_ID, PER_CAPITA_ID, PER_CAPITA_SOURCES } from "./per-capita";

export const NOT_PUBLISHED_PATH = "/not-published";
/** Date the curated entries below were last checked against their official source. */
export const GAPS_CHECKED = "2026-12-27";

/** Official routes for asking; every link here was opened and answered when checked. */
export const HOW_TO_ASK = {
  foi: {
    label: "GOV.UK — how to make a freedom of information request",
    url: "https://www.gov.uk/make-a-freedom-of-information-request",
  },
  osr: {
    label: "Office for Statistics Regulation — raise a concern about official statistics",
    url: "https://osr.statisticsauthority.gov.uk/casework/",
  },
} as const;

export interface AskRoute {
  label: string;
  url: string;
}
const BODIES: { match: RegExp; name: string; routes: AskRoute[] }[] = [
  {
    match: /ministry of justice/i,
    name: "Ministry of Justice",
    routes: [
      {
        label: "Ministry of Justice — publication scheme and information requests",
        url: "https://www.gov.uk/government/organisations/ministry-of-justice/about/publication-scheme",
      },
    ],
  },
  {
    match: /home office/i,
    name: "Home Office",
    routes: [
      {
        label: "Home Office — publication scheme and information requests",
        url: "https://www.gov.uk/government/organisations/home-office/about/publication-scheme",
      },
    ],
  },
  {
    match: /fcdo|oecd|foreign/i,
    name: "Foreign, Commonwealth & Development Office",
    routes: [
      {
        label: "FCDO — publication scheme and information requests",
        url: "https://www.gov.uk/government/organisations/foreign-commonwealth-development-office/about/publication-scheme",
      },
    ],
  },
  {
    match: /ukhsa|health security/i,
    name: "UK Health Security Agency",
    routes: [
      {
        label: "UK Health Security Agency on GOV.UK",
        url: "https://www.gov.uk/government/organisations/uk-health-security-agency",
      },
    ],
  },
  {
    match: /national statistics|\bons\b/i,
    name: "Office for National Statistics",
    routes: [
      {
        label: "Office for National Statistics — making a freedom of information request",
        url: "https://www.ons.gov.uk/aboutus/transparencyandgovernance/freedomofinformationfoi/makingarequest",
      },
    ],
  },
  { match: /nhs england/i, name: "NHS England", routes: [] },
  { match: /general medical council|gmc/i, name: "General Medical Council", routes: [] },
  {
    match: /scottish government/i,
    name: "Scottish Government",
    routes: [
      {
        label: "Scottish Government — how to request information",
        url: "https://www.gov.scot/about/contact-information/how-to-request-information/",
      },
    ],
  },
];
/** The body to ask and its checked contact routes; always ends with the general GOV.UK guide. */
export function askRoutes(holder: string): { name: string; routes: AskRoute[] } {
  const body = BODIES.find((b) => b.match.test(holder));
  return { name: body?.name ?? holder, routes: [...(body?.routes ?? []), HOW_TO_ASK.foi] };
}

export type GapKind =
  /** The body says it does not publish, collect or support this figure. */
  | "not-published"
  /** The body publishes it, but only in files a program cannot read reliably. */
  | "no-open-data"
  /** The feed normally works and is not answering today — not a withheld figure. */
  | "not-answering";

export const GAP_LABEL: Record<GapKind, string> = {
  "not-published": "Not published",
  "no-open-data": "No open data feed",
  "not-answering": "Publisher not answering",
};

export interface Gap {
  id: string;
  kind: GapKind;
  topic: string;
  title: string;
  /** Who holds or would hold the figure. */
  holder: string;
  /** What the official source says, in plain words. */
  what: string;
  /** What a member of the public could ask the body for. */
  ask: string;
  evidence: { label: string; url: string; published: string | null };
  /** A UKStats page with the surrounding published figures. */
  page?: { label: string; to: string; hash?: string };
}

const PNC_EVIDENCE = {
  label: `${PNC_SOURCE.publisher} — ${PNC_SOURCE.title} (table notes)`,
  url: PNC_SOURCE.url,
  published: PNC_PUBLISHED,
};
const PNC_PAGE = { label: "Sexual offence convictions by recorded nationality", to: PNC_PATH };
const PER_CAPITA_PAGE = {
  label: "Per capita comparison: what is missing and why",
  to: PNC_PATH,
  hash: PER_CAPITA_ID,
};
const FOI_DRAFT_PAGE = { label: "Full draft request to copy", to: PNC_PATH, hash: FOI_DRAFT_ID };
const GROOMING_PAGE = { label: "Grooming gangs inquiry", to: "/grooming-gangs-inquiry" };

/** Dated, hand-checked entries. Each states only what its official source says. */
export const CURATED_GAPS: readonly Gap[] = [
  {
    id: "pnc-rates",
    kind: "not-published",
    topic: "Crime",
    title: "Official conviction rates per head of population, by nationality",
    holder: "Ministry of Justice",
    what: "The Ministry of Justice says its nationality tables count conviction occasions and should not be used to calculate population-based conviction rates or to compare rates between nationalities. No official rate is published. UKStats shows its own calculation for 2020 to 2022 only, labelled as unofficial, and none for 2023 to 2025.",
    ask: "A conviction measure by nationality that counts individual people and is matched to a population estimate for the same group, with its method published.",
    evidence: PNC_EVIDENCE,
    page: PER_CAPITA_PAGE,
  },
  {
    id: "pnc-population",
    kind: "not-published",
    topic: "Population",
    title: "Resident population by individual nationality, age and sex, each year",
    holder: "Office for National Statistics",
    what: "The annual series on population by country of birth and nationality was discontinued in 2022; its last edition covers the year to June 2021. The Office for National Statistics says a replacement method for nationality is still being explored, with estimates planned during 2027, and that it has not assessed such estimates for use as a denominator for crime rates. Without this there is nothing to divide the 2023 to 2025 conviction figures by, and no rate can be adjusted for age or sex.",
    ask: "The estimated usually resident population of England and Wales by individual nationality, sex and age band for each year from 2022, with quality measures, and the planned publication date of the replacement series.",
    evidence: {
      label: `${PER_CAPITA_SOURCES.onsFoi.publisher} — ${PER_CAPITA_SOURCES.onsFoi.label}`,
      url: PER_CAPITA_SOURCES.onsFoi.url,
      published: PER_CAPITA_SOURCES.onsFoi.published,
    },
    page: FOI_DRAFT_PAGE,
  },
  {
    id: "pnc-individuals",
    kind: "not-published",
    topic: "Crime",
    title: "Number of individual people convicted, by nationality",
    holder: "Ministry of Justice",
    what: "The tables are on a conviction-occasion basis: one person can appear more than once, in the same year or across years. A count of unique people is not given.",
    ask: "The number of distinct individuals convicted each year, by recorded nationality and offence group, England and Wales.",
    evidence: PNC_EVIDENCE,
    page: PNC_PAGE,
  },
  {
    id: "pnc-status",
    kind: "not-published",
    topic: "Crime",
    title: "Country of birth and immigration status of people convicted",
    holder: "Ministry of Justice",
    what: "The tables give only the first nationality recorded by police, which is not independently verified. They contain no country of birth and no immigration status.",
    ask: "Convictions broken down by verified nationality, country of birth and immigration status at the time of the offence.",
    evidence: PNC_EVIDENCE,
    page: PNC_PAGE,
  },
  {
    id: "pnc-court",
    kind: "not-published",
    topic: "Crime",
    title: "Court conviction statistics by nationality",
    holder: "Ministry of Justice",
    what: "The Ministry of Justice says the official source of conviction statistics is court data, which does not contain comprehensive nationality information.",
    ask: "Nationality to be recorded in court data so that the official conviction statistics can be published by nationality.",
    evidence: {
      label: "Ministry of Justice — Conviction data by nationality: fact sheet",
      url: PNC_SOURCE.factSheet,
      published: PNC_PUBLISHED,
    },
    page: PNC_PAGE,
  },
  {
    id: "pnc-small",
    kind: "not-published",
    topic: "Crime",
    title: "Conviction counts between 1 and 9 for any nationality",
    holder: "Ministry of Justice",
    what: "Values greater than 0 and less than 10 are marked confidential and suppressed to protect individuals’ identities, with further suppression so they cannot be worked out. This protects personal data and is unlikely to be released on request.",
    ask: "Totals for wider groupings (for example several years or regions of the world combined) large enough not to need suppression.",
    evidence: PNC_EVIDENCE,
    page: PNC_PAGE,
  },
  ...GROOMING_NOT_PUBLISHED.map((title, i): Gap => ({
    id: `grooming-${i + 1}`,
    kind: "not-published",
    topic: "Crime",
    title: `Group-based child sexual exploitation: ${title.charAt(0).toLowerCase()}${title.slice(1)}`,
    holder: "Home Office",
    what: "No official national figure exists. The Casey audit found national data, including ethnicity data, too poor to give one.",
    ask: `The ${title.charAt(0).toLowerCase()}${title.slice(1)}, and the date from which complete data will be collected.`,
    evidence: {
      label: "Home Office — National audit on group-based child sexual exploitation and abuse",
      url: "https://www.gov.uk/government/publications/national-audit-on-group-based-child-sexual-exploitation-and-abuse",
      published: null,
    },
    page: GROOMING_PAGE,
  })),
];

/** Register figures that currently carry no value, each with the register's own explanation. */
export function registerGaps(metrics: readonly Metric[]): Gap[] {
  return metrics
    .filter((m) => m.value === null)
    .map((m): Gap => {
      const kind: GapKind =
        m.emptyLabel === "Not published"
          ? "not-published"
          : m.status === "no-feed"
            ? "no-open-data"
            : "not-answering";
      return {
        id: m.id,
        kind,
        topic: m.category,
        title: m.title,
        holder: m.source,
        what: m.note ?? "The register holds no published value for this figure.",
        ask:
          kind === "not-published"
            ? `Whether “${m.title}” is collected, and if so for it to be published.`
            : kind === "no-open-data"
              ? `For “${m.title}” to be published as open data (a CSV file or data feed) alongside the existing release.`
              : "Nothing yet — this figure is normally published and UKStats will show it again when the publisher answers.",
        evidence: { label: m.source, url: m.sourceUrl, published: m.asOf },
        page: { label: "How this figure is sourced", to: `/explained/${m.id}` },
      };
    });
}

/** Curated entries first, then register rows, without repeating an id. */
export function allGaps(metrics: readonly Metric[]): Gap[] {
  const seen = new Set<string>();
  return [...CURATED_GAPS, ...registerGaps(metrics)].filter((g) =>
    seen.has(g.id) ? false : (seen.add(g.id), true),
  );
}

/** Plain request wording a visitor can copy; states the request, never a figure. */
export function requestText(g: Gap): string {
  const body = askRoutes(g.holder).name;
  return `To: ${body}\n\nUnder the Freedom of Information Act 2000, please provide:\n\n${g.ask}\n\nIf the information is not held, please say so, and say whether there are plans to collect or publish it.\n\nBackground: ${g.title}. Official source: ${g.evidence.url}`;
}
