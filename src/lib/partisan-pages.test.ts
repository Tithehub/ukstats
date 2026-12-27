import { describe, expect, it } from "vitest";
import { isPartisanPage, noSponsorPage } from "./partisan-pages";
import { fillUnsold, sponsorLabel, visibleSponsors } from "./sponsor-visibility";

describe("sponsors stay off partisan and political pages", () => {
  it("the dedication page and the parody game carry no sponsors", () => {
    for (const p of [
      "/restore-britain",
      "/restore-britain/",
      "/games/aim-high-vote-lowe",
      "/games/lowes-mission",
    ]) {
      expect(isPartisanPage(p)).toBe(true);
      expect(noSponsorPage(p)).toBe(true);
    }
  });
  it("the inquiry page and other political pages carry no sponsors", () => {
    for (const p of [
      "/grooming-gangs-inquiry",
      "/parties",
      "/polling",
      "/scandals",
      "/scandals/post-office",
      "/governments",
      "/online-speech",
      "/citizen-journalists",
    ])
      expect(noSponsorPage(p)).toBe(true);
  });
  it("statistics and ordinary pages keep them", () => {
    for (const p of [
      "/home",
      "/register",
      "/games",
      "/games/daily",
      "/restore-britain-news",
      "/live/energy",
      "/advertise",
    ])
      expect(noSponsorPage(p)).toBe(false);
  });
});

describe("only paying entries are called sponsors", () => {
  it("labels each kind in its own words", () => {
    expect(sponsorLabel({ kind: "paying", plan: "sponsor" })).toBe("Sponsor");
    expect(sponsorLabel({ kind: "paying", plan: "supporter" })).toBe("Supporter");
    expect(sponsorLabel({ kind: "listed", plan: "sponsor" })).toBe("Listed by UKStats");
    expect(sponsorLabel({ kind: "connected", plan: "sponsor" })).toBe("Connected company");
    expect(sponsorLabel({ kind: "internal" })).toBe("UKStats");
    expect(sponsorLabel({ kind: "founder", plan: "sponsor" })).toBe("Founder's venture");
  });
  it("founder ventures fill only unsold places and never displace a paying sponsor", () => {
    const pay = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ id: `p${i}`, kind: "paying" }));
    const own = [
      { id: "f1", kind: "founder" },
      { id: "f2", kind: "founder" },
      { id: "f3", kind: "connected" },
    ];
    expect(fillUnsold([...own, ...pay(2)], 6).map((r) => r.id)).toEqual([
      "p0",
      "p1",
      "f1",
      "f2",
      "f3",
    ]);
    expect(fillUnsold([...own, ...pay(5)], 6).map((r) => r.id)).toEqual([
      "p0",
      "p1",
      "p2",
      "p3",
      "p4",
      "f1",
    ]);
    expect(fillUnsold([...own, ...pay(7)], 6).map((r) => r.id)).toEqual(pay(7).map((r) => r.id));
  });
  it("never shows an expired campaign", () => {
    const row = {
      id: "1",
      name: "A",
      url: "https://a.example",
      tagline: null,
      approved: true,
      active: true,
      paid: true,
      environment: "live",
      starts_at: null,
      ends_at: null,
    };
    expect(
      visibleSponsors(
        [
          { ...row, kind: "expired" },
          { ...row, id: "2", kind: "listed" },
        ],
        "live",
      ).map((r) => r.id),
    ).toEqual(["2"]);
  });
});
