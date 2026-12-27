import { describe, expect, it } from "vitest";
import { GONE_NOTE, HELD_NOTE, retainLastVerified } from "./retain-last-verified";
import type { Metric } from "./uk-stats";

const NOW = "2026-12-13T16:27:00.000Z";
const m = (id: string, over: Partial<Metric> = {}): Metric => ({
  id,
  category: "Finance",
  title: id,
  source: "ONS",
  sourceUrl: "https://www.ons.gov.uk",
  value: "£2.9tn",
  sub: null,
  period: "2026 OCT",
  asOf: "2026-11-20T07:00:00.000Z",
  nextDue: null,
  cadence: "Monthly",
  change: null,
  spark: [],
  status: "ok",
  note: null,
  ...over,
});
const down = (id: string, over: Partial<Metric> = {}) =>
  m(id, {
    value: null,
    asOf: null,
    period: null,
    status: "unavailable",
    note: "Source unreachable: fetch failed",
    ...over,
  });

describe("keeping the last verified figure", () => {
  it("keeps the published figure and its own dates when the publisher does not answer", () => {
    const [kept] = retainLastVerified([down("uk-national-debt")], [m("uk-national-debt")], NOW);
    expect(kept?.value).toBe("£2.9tn");
    expect(kept?.asOf).toBe("2026-11-20T07:00:00.000Z");
    expect(kept?.period).toBe("2026 OCT");
    expect(kept?.heldSince).toBe(NOW);
    expect(kept?.note).toContain(HELD_NOTE);
  });

  it("uses the new figure as soon as the publisher answers again", () => {
    const held = m("uk-national-debt", { heldSince: "2026-12-12T00:00:00.000Z", note: HELD_NOTE });
    const [fresh] = retainLastVerified([m("uk-national-debt", { value: "£3.0tn" })], [held], NOW);
    expect(fresh?.value).toBe("£3.0tn");
    expect(fresh?.heldSince).toBeUndefined();
  });

  it("stops holding a figure after a week and never says the hold started later", () => {
    const sixDays = m("a", { heldSince: "2026-12-07T16:27:00.000Z", note: HELD_NOTE });
    const eightDays = m("b", { heldSince: "2026-12-05T16:27:00.000Z", note: HELD_NOTE });
    const out = retainLastVerified([down("a"), down("b")], [sixDays, eightDays], NOW);
    expect(out[0]?.value).toBe("£2.9tn");
    expect(out[0]?.heldSince).toBe("2026-12-07T16:27:00.000Z");
    expect(out[0]?.note).toBe(HELD_NOTE);
    expect(out[1]?.value).toBeNull();
  });

  it("brings back figures a failed collection left out, only where the topic came back shorter", () => {
    const before = [
      m("crime-1", { category: "Crime" }),
      m("crime-2", { category: "Crime" }),
      m("crime-3", { category: "Crime" }),
    ];
    const out = retainLastVerified([m("crime-1", { category: "Crime" })], before, NOW);
    expect(out.map((x) => x.id)).toEqual(["crime-1", "crime-2", "crime-3"]);
    expect(out[1]?.heldSince).toBe(NOW);
    const renamed = retainLastVerified(
      [
        m("crime-1", { category: "Crime" }),
        m("crime-2b", { category: "Crime" }),
        m("crime-3", { category: "Crime" }),
      ],
      before,
      NOW,
    );
    expect(renamed.map((x) => x.id)).toEqual(["crime-1", "crime-2b", "crime-3"]);
  });

  it("never invents a figure: no earlier value, no feed, or a publisher's own 'not published' stay as they are", () => {
    const noFeed = m("nhs", {
      value: null,
      status: "unavailable",
      note: "NHS England publishes this only as spreadsheets",
    });
    const out = retainLastVerified(
      [down("new"), noFeed, down("was-down")],
      [m("nhs"), down("was-down")],
      NOW,
    );
    expect(out.map((x) => x.value)).toEqual([null, null, null]);
    expect(out[1]).toBe(noFeed);
  });

  it("keeps a known figure listed, without a value, when its collector fails outright — its page must not disappear", () => {
    const before = [
      m("nhs-a", { category: "NHS & doctors" }),
      m("nhs-nofeed", {
        category: "NHS & doctors",
        value: null,
        status: "unavailable",
        note: "No machine-readable feed",
      }),
      m("nhs-old", { category: "NHS & doctors", heldSince: "2026-12-01T00:00:00.000Z" }),
    ];
    const out = retainLastVerified([], before, NOW);
    expect(out.map((x) => x.id)).toEqual(["nhs-a", "nhs-nofeed", "nhs-old"]);
    expect(out[0]?.value).toBe("£2.9tn");
    expect(out[1]).toMatchObject({ value: null, note: "No machine-readable feed" });
    expect(out[2]).toMatchObject({
      value: null,
      period: null,
      status: "unavailable",
      note: GONE_NOTE,
    });
    expect(out[2]?.heldSince).toBeUndefined();
  });
});
