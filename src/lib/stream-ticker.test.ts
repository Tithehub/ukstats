import { describe, expect, it } from "vitest";
import { tickerItems, tickerLabel } from "./stream-ticker";
import type { OfficialWarning } from "./unrest";
import type { ReportItem } from "./news-reports";

const warn = (country: string, text: string, mentionsUnrest = true): OfficialWarning => ({
  source: "FCDO",
  country,
  key: country,
  url: "https://www.gov.uk",
  updated: "2026-12-13T10:00:00Z",
  text,
  level: null,
  mentionsUnrest,
});
const report = (
  title: string,
  published: string,
  official = false,
  publisher = "BBC News",
): ReportItem => ({
  id: title,
  kind: "protest",
  title,
  summary: "",
  link: "https://example.org",
  published,
  publisher,
  official,
  place: null,
  lat: null,
  lng: null,
});
const NOW = Date.parse("2026-12-13T18:00:00Z");

describe("broadcast ticker", () => {
  it("names each kind of item instead of calling everything breaking", () => {
    const items = tickerItems(
      [warn("Lebanon", "New information about demonstrations")],
      [
        report("Protest in city centre", "2026-12-13T17:30:00Z"),
        report("Appeal after disorder", "2026-12-13T12:00:00Z", true, "Police Scotland"),
      ],
    );
    expect(items.map((i) => i.tag)).toEqual(["Travel advice", "News", "Police notice"]);
    expect(items[0]!.text).toBe("FCDO · Lebanon: New information about demonstrations");
  });
  it("carries the same headline once", () => {
    const items = tickerItems(
      [],
      [
        report("Protest in city centre", "2026-12-13T17:30:00Z"),
        report("Protest in City Centre.", "2026-12-13T17:31:00Z", false, "Sky News"),
      ],
    );
    expect(items).toHaveLength(1);
  });
  it("routine official updates are never breaking news", () => {
    expect(tickerLabel([], NOW)).toBe("Latest updates");
    expect(tickerLabel([report("Appeal after disorder", "2026-12-13T17:55:00Z", true)], NOW)).toBe(
      "Latest updates",
    );
  });
  it("a news headline is breaking for two hours after it was published, then it is not", () => {
    expect(tickerLabel([report("Protest in city centre", "2026-12-13T16:30:00Z")], NOW)).toBe(
      "Breaking news",
    );
    expect(tickerLabel([report("Protest in city centre", "2026-12-13T15:59:00Z")], NOW)).toBe(
      "Latest updates",
    );
  });
});
