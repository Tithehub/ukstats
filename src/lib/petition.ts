// UK Parliament petition count — pure parser. A petition is not an official statistic.
export interface PetitionCount {
  signatures: number;
  /** Parliament's own state for the petition, e.g. "open" or "closed". */
  state: string;
  /** When UKStats read Parliament's feed. */
  checkedAt: string;
}

export const petitionJsonUrl = (source: string) => `${source.replace(/\/$/, "")}.json`;

/** Reads Parliament's petition JSON; null for any other shape — never a guessed count. */
export function parsePetition(json: unknown, checkedAt: string): PetitionCount | null {
  const a = (json as { data?: { attributes?: Record<string, unknown> } } | null)?.data?.attributes;
  if (!a) return null;
  const n = a["signature_count"];
  const state = a["state"];
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || typeof state !== "string" || !state)
    return null;
  return { signatures: n, state, checkedAt };
}

/** Clock time in London with its zone, e.g. "11:27 GMT". */
export function fmtLondonTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(d);
}
