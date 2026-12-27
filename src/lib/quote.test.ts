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
  it("marks a request with the hidden field filled as automated", () => {
    const r = parseQuoteRequest({ ...good, fax: "123" });
    expect(r.ok && r.value.trap).toBe(true);
  });
});
