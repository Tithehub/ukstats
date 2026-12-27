// One quote request from the licensing or data feed page. Pure, so the same rules are tested and used on the server.
export const QUOTE_KINDS = ["Institutional licence", "Data feed licence", "Bespoke work"] as const;
export type QuoteKind = (typeof QUOTE_KINDS)[number];
export const QUOTE_HOURLY_LIMIT = 3;
/** Owner emails sent for requests in any one hour, across every sender. Past this, requests are saved without an email. */
export const QUOTE_EMAILS_PER_HOUR = 10;
/** Requests saved in any one hour, across every sender. Past this, nothing more is taken until the hour moves on. */
export const QUOTE_SAVES_PER_HOUR = 40;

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

export type QuoteGate = "send" | "duplicate" | "sender_limit" | "save_quietly" | "closed";
/** Decides what happens to one request from what the last hour already holds. */
export function quoteGate(hour: {
  fromSender: number;
  sameRequest: number;
  all: number;
}): QuoteGate {
  if (hour.sameRequest > 0) return "duplicate";
  if (hour.fromSender >= QUOTE_HOURLY_LIMIT) return "sender_limit";
  if (hour.all >= QUOTE_SAVES_PER_HOUR) return "closed";
  return hour.all >= QUOTE_EMAILS_PER_HOUR ? "save_quietly" : "send";
}

/** What saving a request needs from the outside world; the server supplies the real inbox and email, tests supply stand-ins. */
export interface QuoteInbox {
  lastHour(
    email: string,
    message: string,
  ): Promise<{ fromSender: number; sameRequest: number; all: number }>;
  save(id: string, q: QuoteRequest, message: string): Promise<boolean>;
  notify(id: string, q: QuoteRequest, message: string): Promise<void>;
}
export type QuoteSaved = { ok: true } | { ok: false; error: string; busy?: true };

/** One request, start to finish: spam trap, hourly limits, duplicates, save, then at most one email to the owner. */
export async function processQuote(
  q: QuoteRequest,
  inbox: QuoteInbox,
  opts: { via?: string; contact: string; newId: () => string },
): Promise<QuoteSaved> {
  // An automated sender is told it worked; nothing is saved or emailed.
  if (q.trap) return { ok: true };
  const message = [quoteSummary(q), opts.via && `Sent by: ${opts.via}`].filter(Boolean).join("\n");
  const gate = quoteGate(await inbox.lastHour(q.email, message));
  // The same request sent twice is answered as received once; no second row and no second email.
  if (gate === "duplicate") return { ok: true };
  if (gate === "sender_limit")
    return {
      ok: false,
      busy: true,
      error: "We already have your recent requests. Please wait a while before sending another.",
    };
  if (gate === "closed")
    return {
      ok: false,
      busy: true,
      error: `We are receiving a lot of requests right now. Please email ${opts.contact} instead.`,
    };
  const id = opts.newId();
  if (!(await inbox.save(id, q, message)))
    return { ok: false, error: "We couldn't send that just now. Please try again." };
  if (gate !== "send") return { ok: true };
  // Counted again after saving: requests arriving together each see the others, so a burst cannot all email.
  // If the recount fails the request stays saved and no email is sent.
  const after = await inbox.lastHour(q.email, message).catch(() => null);
  if (after && after.all <= QUOTE_EMAILS_PER_HOUR) await inbox.notify(id, q, message);
  return { ok: true };
}
