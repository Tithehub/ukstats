// One quote request from the licensing or data feed page. Pure, so the same rules are tested and used on the server.
export const QUOTE_KINDS = ["Institutional licence", "Data feed licence", "Bespoke work"] as const;
export type QuoteKind = (typeof QUOTE_KINDS)[number];
export const QUOTE_HOURLY_LIMIT = 3;

/** Where a request stands, for the owner only; never shown publicly. Saved value first, label second. "new" is a request nobody has answered yet. */
export const QUOTE_STATES = [
  ["new", "Requested"],
  ["quote_sent", "Quote sent"],
  ["pilot_active", "Pilot active"],
  ["licence_active", "Licence active"],
  ["licence_expired", "Licence expired"],
] as const;
export type QuoteState = (typeof QUOTE_STATES)[number][0];
export const isQuoteState = (v: unknown): v is QuoteState => QUOTE_STATES.some(([k]) => k === v);
export const quoteStateLabel = (v: string): string =>
  QUOTE_STATES.find(([k]) => k === v)?.[1] ?? "Requested";
export interface QuoteRequest {
  kind: QuoteKind;
  name: string;
  email: string;
  company: string;
  website: string | null;
  option: string;
  message: string;
  /** Hidden field people never see; anything in it marks an automated sender. */
  trap: boolean;
}
/** Unseen control characters (below a space) are dropped; tab and line feed are kept so notes keep their layout. */
const unseen = (code: number) => code <= 0x08 || (code >= 0x0b && code <= 0x1f);
const text = (v: unknown, max: number) =>
  Array.from(typeof v === "string" ? v : "")
    .filter((ch) => !unseen(ch.charCodeAt(0)))
    .join("")
    .trim()
    .slice(0, max);

export function parseQuoteRequest(
  d: unknown,
): { ok: true; value: QuoteRequest } | { ok: false; error: string } {
  const r = (d ?? {}) as Record<string, unknown>;
  const kind = QUOTE_KINDS.find((k) => k === r["kind"]);
  const name = text(r["name"], 120);
  const email = text(r["email"], 200).toLowerCase();
  const company = text(r["company"], 160);
  if (!kind) return { ok: false, error: "Unknown request" };
  if (!name || !company) return { ok: false, error: "Please give your name and organisation." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
    return { ok: false, error: "Please give a valid email address." };
  return {
    ok: true,
    value: {
      kind,
      name,
      email,
      company,
      website: text(r["website"], 300) || null,
      option: text(r["option"], 160),
      message: text(r["message"], 2000),
      trap: text(r["fax"], 50) !== "",
    },
  };
}

/** The text saved for the owner and sent in the notification. */
export const quoteSummary = (q: QuoteRequest) =>
  [`[${q.kind}]`, `Interested in: ${q.option || "not stated"}`, q.message && `Notes: ${q.message}`]
    .filter(Boolean)
    .join("\n");
