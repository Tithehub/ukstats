import { describe, expect, it } from "vitest";
import type { Metric } from "./uk-stats";
import { CURATED_GAPS, allGaps, askRoutes, registerGaps, requestText } from "./not-published";

const metric = (over: Partial<Metric>): Metric => ({
  id: "x",
  category: "Crime",
  title: "X",
  source: "Home Office",
  sourceUrl: "https://www.gov.uk/x",
  value: null,
  sub: null,
  period: null,
  asOf: null,
  nextDue: null,
  cadence: "",
  change: null,
  spark: [],
  status: "unavailable",
  note: "Why",
  ...over,
});

describe("figures not published", () => {
  it("every hand-checked entry names a holder, a request and an official https source", () => {
    expect(CURATED_GAPS.length).toBeGreaterThanOrEqual(8);
    for (const g of CURATED_GAPS) {
      expect(g.holder).toBeTruthy();
      expect(g.ask.length).toBeGreaterThan(20);
      expect(g.evidence.url).toMatch(/^https:\/\/(www\.)?(gov\.uk|ons\.gov\.uk)\//);
      expect(`${g.title} ${g.what} ${g.ask}`).not.toMatch(
        /\d{2,}[,\d]*\s*(people|offenders|convictions)/i,
      );
    }
    expect(new Set(CURATED_GAPS.map((g) => g.id)).size).toBe(CURATED_GAPS.length);
  });
  it("lists only register figures that have no value, and tells the three reasons apart", () => {
    const gaps = registerGaps([
      metric({ id: "has", value: "12" }),
      metric({ id: "np", emptyLabel: "Not published" }),
      metric({ id: "nf", status: "no-feed", source: "NHS England" }),
      metric({ id: "down" }),
    ]);
    expect(gaps.map((g) => [g.id, g.kind])).toEqual([
      ["np", "not-published"],
      ["nf", "no-open-data"],
      ["down", "not-answering"],
    ]);
  });
  it("never calls a figure withheld when its publisher is only failing to answer", () => {
    const [down] = registerGaps([metric({ id: "down" })]);
    expect(down?.ask).toMatch(/Nothing yet/);
  });
  it("does not repeat an entry and keeps hand-checked ones first", () => {
    const all = allGaps([metric({ id: CURATED_GAPS[0]!.id }), metric({ id: "new" })]);
    expect(all.filter((g) => g.id === CURATED_GAPS[0]!.id)).toHaveLength(1);
    expect(all[0]?.id).toBe(CURATED_GAPS[0]!.id);
  });
  it("always offers the GOV.UK request guide and the right body", () => {
    expect(askRoutes("Ministry of Justice").routes.at(-1)?.url).toBe(
      "https://www.gov.uk/make-a-freedom-of-information-request",
    );
    expect(askRoutes("Some Unknown Body").name).toBe("Some Unknown Body");
    expect(askRoutes("Home Office").routes[0]?.url).toContain("home-office");
  });
  it("request wording asks for information and states no figure", () => {
    const text = requestText(CURATED_GAPS[0]!);
    expect(text).toContain("Freedom of Information Act 2000");
    expect(text).toContain("Ministry of Justice");
    expect(text.replace(/https:\S+/g, "").replace("Act 2000", "")).not.toMatch(/\d{2,}/);
  });
});
