import { describe, expect, it } from "vitest";
import { fmtLondonTime, parsePetition, petitionJsonUrl } from "./petition";

const at = "2026-12-05T11:27:20.000Z";
const body = (attributes: Record<string, unknown>) => ({
  data: { type: "petition", id: 769762, attributes },
});

describe("parsePetition", () => {
  it("reads Parliament's own count and state", () => {
    expect(parsePetition(body({ signature_count: 1158365, state: "open" }), at)).toEqual({
      signatures: 1158365,
      state: "open",
      checkedAt: at,
    });
  });
  it("gives no count when Parliament's count is missing or not a whole number", () => {
    expect(parsePetition(body({ state: "open" }), at)).toBeNull();
    expect(parsePetition(body({ signature_count: "1158365", state: "open" }), at)).toBeNull();
    expect(parsePetition({ error: "not found" }, at)).toBeNull();
    expect(parsePetition(null, at)).toBeNull();
  });
  it("keeps a closed petition's state", () => {
    expect(parsePetition(body({ signature_count: 1200000, state: "closed" }), at)?.state).toBe(
      "closed",
    );
  });
});

describe("petition helpers", () => {
  it("builds the feed address from the petition page", () => {
    expect(petitionJsonUrl("https://petition.parliament.uk/petitions/769762")).toBe(
      "https://petition.parliament.uk/petitions/769762.json",
    );
  });
  it("shows the checked time in London", () => {
    expect(fmtLondonTime(at)).toBe("11:27 GMT");
    expect(fmtLondonTime("2026-07-01T10:05:00Z")).toBe("11:05 BST");
  });
});
