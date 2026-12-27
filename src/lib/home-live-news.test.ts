import { describe, expect, it } from "vitest";
import { articleUrl, homepageHeadlines, newsroomLive, newsHeld } from "./home-live-news";
import { tickerLabel } from "./stream-ticker";
import type { ReportItem } from "./news-reports";
const now = Date.parse("2026-12-27T02:00:00Z");
const report = (
  title: string,
  link = "https://publisher.example/article",
  official = false,
  published = "2026-12-27T01:00:00Z",
): ReportItem => ({
  id: title,
  title,
  link,
  official,
  published,
  kind: "protest",
  publisher: "Publisher",
  summary: "",
  place: null,
  lat: null,
  lng: null,
});
describe("homepage news", () => {
  it("keeps verbatim titles and source links, deduplicated by the on-air rule", () => {
    const first = report("Protest in city centre");
    expect(homepageHeadlines([first, report("Protest in City Centre.")])).toEqual([first]);
  });
  it("rejects unsafe, relative and credential-bearing article links", () => {
    for (const url of [
      "javascript:alert(1)",
      "data:text/html,hi",
      "/news",
      "https://me:pass@example.com",
    ])
      expect(articleUrl(url)).toBeNull();
    expect(articleUrl("https://publisher.example/news")).toBe("https://publisher.example/news");
    expect(homepageHeadlines([report("Unsafe", "javascript:alert(1)")])).toEqual([]);
  });
  it("breaking news expires after two hours and excludes official notices and future dates", () => {
    expect(tickerLabel([report("News", undefined, false, "2026-12-27T00:00:00Z")], now)).toBe(
      "Breaking news",
    );
    expect(tickerLabel([report("Old", undefined, false, "2026-12-26T23:59:59Z")], now)).toBe(
      "Latest updates",
    );
    expect(tickerLabel([report("Police", undefined, true)], now)).toBe("Latest updates");
    expect(tickerLabel([report("Future", undefined, false, "2026-12-27T03:00:00Z")], now)).toBe(
      "Latest updates",
    );
  });
  it("labels retained updates after twenty minutes, including invalid dates", () => {
    expect(newsHeld("2026-12-27T01:40:00Z", now)).toBe(false);
    expect(newsHeld("2026-12-27T01:39:59Z", now)).toBe(true);
    expect(newsHeld("unknown", now)).toBe(true);
  });
});
describe("virtual newsroom LIVE eligibility", () => {
  it("requires a recent rendered timetable tick", () => {
    expect(newsroomLive(now - 1000, now, true, false)).toBe(true);
    expect(newsroomLive(null, now, true, false)).toBe(false);
    expect(newsroomLive(now - 4000, now, true, false)).toBe(false);
    expect(newsroomLive(now + 1000, now, true, false)).toBe(false);
  });
  it("never claims LIVE when hidden, paused or failed", () => {
    expect(newsroomLive(now, now, false, false)).toBe(false);
    expect(newsroomLive(now, now, true, true)).toBe(false);
  });
});
