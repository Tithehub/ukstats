import { describe, expect, it } from "vitest";
import { parseQuoteRequest, quoteSummary } from "./quote";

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
