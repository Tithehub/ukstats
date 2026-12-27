// Data status shown beside a figure: metadata only, never a figure. Classification and provisional/final marking are
// copied from a statement by the publisher or the regulator, with a link; where none has been checked the page says
// "Not yet recorded" — a designation is never guessed from the publisher's name.
import { fmtDate, type Metric } from "@/lib/uk-stats";

export type Classification =
  | "Accredited official statistics"
  | "Official statistics"
  | "Operational data"
  | "Management information"
  | "Research";
export type FigureStatus =
  | "Provisional"
  | "Final"
  | "Revised"
  | "Superseded"
  | "Discontinued"
  | "Withdrawn"
  | "Experimental";

export interface Designation {
  classification: Classification;
  /** What the statement says, in a few words. */
  note: string;
  /** Who made the statement. */
  statedBy: string;
  url: string;
  /** Day the statement was read. */
  checked: string;
  /** Only when the publisher itself marks the figures this way. */
  status?: FigureStatus;
}

type Row = Pick<Metric, "id" | "source">;
const RULES: { match: (m: Row) => boolean; d: Designation }[] = [
  {
    match: (m) => /^uk-cpih?(-|$)/.test(m.id),
    d: {
      classification: "Accredited official statistics",
      note: "ONS lists CPI and CPIH as accredited official statistics.",
      statedBy: "Office for National Statistics",
      url: "https://www.ons.gov.uk/economy/inflationandpriceindices/methodologies/consumerpriceinflationincludesall3indicescpihcpiandrpiqmi",
      checked: "2026-12-27",
    },
  },
  {
    match: (m) => m.source.startsWith("Police recorded crime"),
    d: {
      classification: "Official statistics",
      note: "Published as official statistics, not accredited: the regulator removed accreditation in 2014.",
      statedBy: "Office for Statistics Regulation",
      url: "https://osr.statisticsauthority.gov.uk/publications/the-quality-of-police-recorded-crime-statistics-for-england-and-wales/",
      checked: "2026-12-27",
    },
  },
  {
    match: (m) => /^uk-small-boats-/.test(m.id),
    d: {
      classification: "Operational data",
      note: "The Home Office says these are taken from provisional operational data and are subject to change; the quarterly release holds the final figures.",
      statedBy: "Home Office",
      url: "https://www.gov.uk/government/publications/migrants-detected-crossing-the-english-channel-in-small-boats",
      checked: "2026-12-27",
      status: "Provisional",
    },
  },
  {
    match: (m) => /not an official statistic/i.test(m.source),
    d: {
      classification: "Research",
      note: "A weather model reading, not an official statistic.",
      statedBy: "UKStats labelling",
      url: "https://ukstats.co.uk/editorial-standards",
      checked: "2026-12-27",
    },
  },
  {
    match: (m) => m.id === "uk-voting-intention",
    d: {
      classification: "Research",
      note: "Polling companies' published results, not official statistics.",
      statedBy: "UKStats labelling",
      url: "https://ukstats.co.uk/editorial-standards",
      checked: "2026-12-27",
    },
  },
];

export const NOT_RECORDED = "Not yet recorded";
export const designationOf = (m: Row): Designation | null =>
  RULES.find((r) => r.match(m))?.d ?? null;

/** Provisional/final marking: the publisher's own, or "Revised" once our log holds a changed value for a period. */
export function figureStatusOf(m: Row, revisions = 0): FigureStatus | null {
  if (revisions > 0) return "Revised";
  return designationOf(m)?.status ?? null;
}

export type Lifecycle =
  | "Awaiting first release"
  | "Scheduled"
  | "Overdue"
  | "Stale"
  | "No live feed"
  | "No date announced";

type Timing = Pick<Metric, "value" | "status" | "asOf" | "nextDue" | "heldSince">;
/** Where a figure stands against the publisher's announced dates. Partial and embargoed releases cannot be read from a feed, so they are never claimed. */
export function lifecycleOf(m: Timing, now = Date.now()): { state: Lifecycle; text: string } {
  if (m.heldSince)
    return {
      state: "Stale",
      text: `Publisher not answering since ${fmtDate(m.heldSince)}; last verified figure shown`,
    };
  const due = m.nextDue ? Date.parse(m.nextDue) : NaN;
  const published = m.asOf ? Date.parse(m.asOf) : NaN;
  if (!m.value) {
    if (due > now)
      return {
        state: "Awaiting first release",
        text: `First release expected ${fmtDate(m.nextDue)}`,
      };
    if (m.status === "no-feed")
      return { state: "No live feed", text: "The publisher offers no machine-readable feed" };
    return { state: "Stale", text: "The publisher is not answering" };
  }
  if (due > now) return { state: "Scheduled", text: `Next release ${fmtDate(m.nextDue)}` };
  if (due <= now && !(published >= due))
    return { state: "Overdue", text: `Expected ${fmtDate(m.nextDue)} — not yet published` };
  return { state: "No date announced", text: "The publisher has not announced the next release" };
}

/** The line the release calendar shows for an overdue release. */
export const overdueLine = (nextDue: string, checkedAt: string | null): string =>
  `Expected ${fmtDate(nextDue)} — not yet published.${checkedAt ? ` Last checked ${fmtDate(checkedAt)}.` : ""}`;

/** When the figure was last read from its source: the latest check, or the moment the publisher stopped answering. */
export const lastVerified = (
  m: Pick<Metric, "heldSince" | "value">,
  checkedAt: string | null | undefined,
): string | null => (m.value ? (m.heldSince ?? checkedAt ?? null) : null);
