import { describe, expect, it } from "vitest";
import {
  parseQuoteRequest,
  processQuote,
  QUOTE_EMAILS_PER_HOUR,
  QUOTE_HOURLY_LIMIT,
  QUOTE_SAVES_PER_HOUR,
  quoteGate,
  quoteSummary,
  type QuoteInbox,
} from "./quote";

const good = {
  kind: "Institutional licence",
  name: "Ann Lee",
  email: "Ann@Example.org",
  company: "Example Council",
  option: "Organisation",
  message: "Two screens",
};
describe("quote requests", () => {
  it("accepts a complete request and keeps what was asked for", () => {
    const r = parseQuoteRequest(good);
    expect(r.ok && r.value.email).toBe("ann@example.org");
    expect(r.ok && quoteSummary(r.value)).toBe(
      "[Institutional licence]\nInterested in: Organisation\nNotes: Two screens",
    );
  });
  it("refuses a missing organisation, a bad email and an unknown kind", () => {
    expect(parseQuoteRequest({ ...good, company: " " }).ok).toBe(false);
    expect(parseQuoteRequest({ ...good, email: "ann@" }).ok).toBe(false);
    expect(parseQuoteRequest({ ...good, kind: "Anything" }).ok).toBe(false);
  });
  it("drops unseen control characters but keeps tabs, line breaks and everything else", () => {
    const codes = Array.from({ length: 0x20 }, (_, i) => i);
    const note = codes.map((c) => `a${String.fromCharCode(c)}`).join("") + "z";
    const r = parseQuoteRequest({ ...good, message: note, name: "An\u0000n\u001f Lee\u0007" });
    expect(r.ok && r.value.name).toBe("Ann Lee");
    // Only tab (9) and line feed (10) survive of the 32 characters below a space.
    expect(r.ok && r.value.message).toBe(
      codes.map((c) => (c === 9 || c === 10 ? `a${String.fromCharCode(c)}` : "a")).join("") + "z",
    );
    const kept = "Caf\u00e9 \u00a3149 \u{1F4C8} \u007f \u0085 end";
    const same = parseQuoteRequest({ ...good, message: kept });
    expect(same.ok && same.value.message).toBe(kept);
  });
  it("trims the ends, cuts to the field limit and ignores anything that is not text", () => {
    const r = parseQuoteRequest({ ...good, name: `\t ${"n".repeat(200)} \n`, message: 42 });
    expect(r.ok && r.value.name).toBe("n".repeat(120));
    expect(r.ok && r.value.message).toBe("");
    expect(parseQuoteRequest({ ...good, company: "\u0001\u0002" }).ok).toBe(false);
  });
  it("marks a request with the hidden field filled as automated", () => {
    const r = parseQuoteRequest({ ...good, fax: "123" });
    expect(r.ok && r.value.trap).toBe(true);
  });
});

describe("quote requests cannot flood the inbox or the owner's email", () => {
  const request = (over: Record<string, unknown> = {}) => {
    const p = parseQuoteRequest({
      kind: "Bespoke work",
      name: "Ada",
      email: "ada@example.com",
      company: "Ada Ltd",
      ...over,
    });
    if (!p.ok) throw new Error(p.error);
    return p.value;
  };
  /** A stand-in inbox that remembers what was saved and emailed. */
  const inbox = (already = 0) => {
    const rows: { email: string; message: string }[] = [];
    const emails: string[] = [];
    const box: QuoteInbox = {
      lastHour: async (email, message) => ({
        fromSender: rows.filter((r) => r.email === email).length,
        sameRequest: rows.filter((r) => r.email === email && r.message === message).length,
        all: already + rows.length,
      }),
      save: async (_id, q, message) => (rows.push({ email: q.email, message }), true),
      notify: async (id) => void emails.push(id),
    };
    return { box, rows, emails };
  };
  let n = 0;
  const opts = { contact: "hello@example.com", newId: () => `id-${++n}` };

  it("gates in order: duplicate, sender limit, closed, quiet save, send", () => {
    expect(quoteGate({ fromSender: 0, sameRequest: 0, all: 0 })).toBe("send");
    expect(quoteGate({ fromSender: 2, sameRequest: 1, all: 99 })).toBe("duplicate");
    expect(quoteGate({ fromSender: QUOTE_HOURLY_LIMIT, sameRequest: 0, all: 0 })).toBe(
      "sender_limit",
    );
    expect(quoteGate({ fromSender: 0, sameRequest: 0, all: QUOTE_EMAILS_PER_HOUR })).toBe(
      "save_quietly",
    );
    expect(quoteGate({ fromSender: 0, sameRequest: 0, all: QUOTE_SAVES_PER_HOUR })).toBe("closed");
  });
  it("saves and emails a request once, and treats an identical repeat as already received", async () => {
    const { box, rows, emails } = inbox();
    expect(await processQuote(request(), box, opts)).toEqual({ ok: true });
    expect(await processQuote(request(), box, opts)).toEqual({ ok: true });
    expect(rows).toHaveLength(1);
    expect(emails).toHaveLength(1);
  });
  it("refuses a fourth different request from one address within the hour", async () => {
    const { box, rows, emails } = inbox();
    for (const m of ["one", "two", "three"])
      expect((await processQuote(request({ message: m }), box, opts)).ok).toBe(true);
    const fourth = await processQuote(request({ message: "four" }), box, opts);
    expect(fourth).toMatchObject({ ok: false, busy: true });
    expect(rows).toHaveLength(3);
    expect(emails).toHaveLength(3);
  });
  it("stops emailing after ten requests in an hour from many addresses, and stops saving after forty", async () => {
    const { box, rows, emails } = inbox();
    const results = [];
    for (let i = 0; i < 60; i++)
      results.push(await processQuote(request({ email: `bot${i}@example.com` }), box, opts));
    expect(emails).toHaveLength(QUOTE_EMAILS_PER_HOUR);
    expect(rows).toHaveLength(QUOTE_SAVES_PER_HOUR);
    expect(results.filter((r) => r.ok)).toHaveLength(QUOTE_SAVES_PER_HOUR);
    expect(results.at(-1)).toMatchObject({ ok: false, busy: true });
    expect(JSON.stringify(results.at(-1))).toContain("hello@example.com");
  });
  it("keeps to ten emails when sixty requests from different addresses arrive at the same moment", async () => {
    const { box, emails } = inbox();
    // Every request reads the hour before any other has been saved, as a simultaneous burst does.
    const tick = () => new Promise<void>((r) => setTimeout(r, 0));
    const slow: QuoteInbox = {
      ...box,
      lastHour: async (e, m) => (await tick(), box.lastHour(e, m)),
    };
    const results = await Promise.all(
      Array.from({ length: 60 }, (_, i) =>
        processQuote(request({ email: `burst${i}@example.com` }), slow, opts),
      ),
    );
    expect(results.some((r) => r.ok)).toBe(true);
    expect(emails.length).toBeLessThanOrEqual(QUOTE_EMAILS_PER_HOUR);
  });
  it("sends no email when the count after saving cannot be read", async () => {
    const { box, rows, emails } = inbox();
    let calls = 0;
    const flaky: QuoteInbox = {
      ...box,
      lastHour: async (e, m) => {
        if (++calls > 1) throw new Error("down");
        return box.lastHour(e, m);
      },
    };
    expect(await processQuote(request(), flaky, opts)).toEqual({ ok: true });
    expect(rows).toHaveLength(1);
    expect(emails).toHaveLength(0);
  });
  it("saves and emails nothing for the spam trap or when saving fails", async () => {
    const { box, rows, emails } = inbox();
    expect(await processQuote(request({ fax: "x" }), box, opts)).toEqual({ ok: true });
    const failing: QuoteInbox = { ...box, save: async () => false };
    expect((await processQuote(request(), failing, opts)).ok).toBe(false);
    expect(rows).toHaveLength(0);
    expect(emails).toHaveLength(0);
  });
});
