// One quote request from the licensing or data feed page. Pure, so the same rules are tested and used on the server.
export const QUOTE_KINDS = ["Institutional licence", "Data feed licence"] as const;
export type QuoteKind = (typeof QUOTE_KINDS)[number];
export const QUOTE_HOURLY_LIMIT = 3;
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
const text = (v: unknown, max: number) =>
  (typeof v === "string" ? v : "")
    .replace(/[\u0000-\u0008\u000b-\u001f]/g, "")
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
