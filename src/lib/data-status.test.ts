import { describe, expect, it } from "vitest";
import {
  designationOf,
  figureStatusOf,
  lastVerified,
  lifecycleOf,
  overdueLine,
} from "./data-status";

const now = Date.parse("2026-12-27T12:00:00Z");
const m = { value: "3.2%", status: "ok" as const, asOf: "2026-11-18", nextDue: "2026-12-16" };

describe("data status", () => {
  it("takes the classification only from a recorded statement", () => {
    expect(
      designationOf({ id: "uk-cpi-food", source: "Office for National Statistics" })
        ?.classification,
    ).toBe("Accredited official statistics");
    expect(
      designationOf({
        id: "uk-crime-burglary",
        source: "Police recorded crime, Home Office (published by ONS)",
      })?.classification,
    ).toBe("Official statistics");
    // Same publisher, no statement checked: nothing is assumed.
    expect(designationOf({ id: "uk-gdp", source: "Office for National Statistics" })).toBeNull();
  });
  it("marks small boats provisional, and any figure with a logged change revised", () => {
    const boats = { id: "uk-small-boats-daily", source: "Home Office" };
    expect(figureStatusOf(boats)).toBe("Provisional");
    expect(figureStatusOf({ id: "uk-gdp", source: "Office for National Statistics" })).toBeNull();
    expect(figureStatusOf({ id: "uk-gdp", source: "Office for National Statistics" }, 2)).toBe(
      "Revised",
    );
  });
  it("flags a release whose announced date has passed without a new figure", () => {
    expect(lifecycleOf(m, now).state).toBe("Overdue");
    expect(overdueLine("2026-12-16", "2026-12-27T03:00:00Z")).toBe(
      "Expected 16 Dec 2026 — not yet published. Last checked 27 Dec 2026.",
    );
  });
  it("does not call a release overdue once the figure was published on or after that date", () => {
    expect(lifecycleOf({ ...m, asOf: "2026-12-16" }, now).state).toBe("No date announced");
    expect(lifecycleOf({ ...m, nextDue: "2027-01-20" }, now).state).toBe("Scheduled");
  });
  it("separates a held figure, a missing feed and a first release still to come", () => {
    expect(lifecycleOf({ ...m, heldSince: "2026-12-20T00:00:00Z" }, now).state).toBe("Stale");
    expect(lifecycleOf({ ...m, value: null, status: "no-feed", nextDue: null }, now).state).toBe(
      "No live feed",
    );
    expect(
      lifecycleOf({ ...m, value: null, status: "no-feed", nextDue: "2027-02-01" }, now).state,
    ).toBe("Awaiting first release");
  });
  it("dates the last verification to the check, or to when the publisher stopped answering", () => {
    expect(lastVerified({ value: "1" }, "2026-12-27T03:00:00Z")).toBe("2026-12-27T03:00:00Z");
    expect(
      lastVerified({ value: "1", heldSince: "2026-12-20T00:00:00Z" }, "2026-12-27T03:00:00Z"),
    ).toBe("2026-12-20T00:00:00Z");
    expect(lastVerified({ value: null }, "2026-12-27T03:00:00Z")).toBeNull();
  });
});
