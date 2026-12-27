import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FOOTER_COLUMNS, navBlocks, PUBLIC_NAV, V2_NAV } from "@/lib/v2-nav";
import { CATEGORIES } from "@/lib/uk-stats";
import { addRecent, searchAll } from "@/lib/v2-search";
import { nowNext } from "@/lib/v2-now-next";

const tree = readFileSync("src/routeTree.gen.ts", "utf8");
const all = V2_NAV.flatMap((g) => g.items);

describe("control centre menu", () => {
  it("only links pages that exist", () => {
    for (const g of V2_NAV)
      for (const i of g.items)
        expect(tree.includes(`'${i.to}'`), `${g.name} → ${i.label} (${i.to})`).toBe(true);
  });
  it("has the six categories, none empty, with only real register categories and no repeated label", () => {
    expect(V2_NAV.map((g) => g.id)).toEqual([
      "uk",
      "live",
      "world",
      "investigations",
      "business",
      "about",
    ]);
    for (const g of V2_NAV) {
      expect(g.items.length).toBeGreaterThan(0);
      expect(new Set(g.items.map((i) => i.label)).size).toBe(g.items.length);
      for (const i of g.items) if (i.category) expect(CATEGORIES).toContain(i.category);
    }
  });
  it("links the London home, main broadcast and statistics dashboard, and keeps the Founder's Dedication last", () => {
    expect(all.some((i) => i.to === "/")).toBe(true);
    expect(all.some((i) => i.to === "/broadcast")).toBe(true);
    expect(all.some((i) => i.to === "/home")).toBe(true);
    expect(all.at(-1)).toMatchObject({ to: "/restore-britain" });
    expect(all.filter((i) => i.to === "/restore-britain")).toHaveLength(1);
  });
  it("reaches every commercial page in two selections: the Business category, then the page", () => {
    const business = V2_NAV.find((g) => g.id === "business")!;
    for (const to of [
      "/advertise",
      "/rent",
      "/reports",
      "/embed",
      "/widget",
      "/api-docs",
      "/sponsors",
      "/licensing",
    ])
      expect(business.items.find((i) => i.to === to)?.commercial, to).toBe(true);
    expect(all.filter((i) => i.commercial).every((i) => business.items.includes(i))).toBe(true);
  });
  it("keeps account pages out of the public site menu, which is otherwise the same list", () => {
    const pub = PUBLIC_NAV.flatMap((g) => g.items);
    expect(PUBLIC_NAV.map((g) => g.name)).toEqual(V2_NAV.map((g) => g.name));
    for (const to of ["/my-pages", "/create", "/connections", "/sponsor-dashboard", "/profile"]) {
      expect(
        all.some((i) => i.to === to),
        to,
      ).toBe(true);
      expect(
        pub.some((i) => i.to === to),
        to,
      ).toBe(false);
    }
    expect(pub.length).toBe(all.length - all.filter((i) => i.account).length - 1);
  });
  it("lists each page once per group, and each sub-heading as one block", () => {
    for (const g of V2_NAV) {
      const subs = navBlocks(g.items).map((b) => b.sub);
      expect(new Set(subs).size, g.name).toBe(subs.length);
      const targets = g.items.map((i) => `${i.to}|${i.category ?? i.metricId ?? i.section ?? ""}`);
      expect(new Set(targets).size, g.name).toBe(targets.length);
    }
  });
  it("has four footer columns of at most ten links, every one a page that is also in the menu", () => {
    expect(FOOTER_COLUMNS.map((c) => c.name)).toEqual([
      "Data",
      "Live & investigations",
      "For organisations",
      "About & trust",
    ]);
    const links = FOOTER_COLUMNS.flatMap((c) => c.links);
    expect(new Set(links.map((l) => l.to)).size).toBe(links.length);
    for (const c of FOOTER_COLUMNS) expect(c.links.length).toBeLessThanOrEqual(10);
    for (const l of links) {
      expect(
        all.some((i) => i.to === l.to),
        l.to,
      ).toBe(true);
      expect(all.find((i) => i.to === l.to)?.account, l.to).toBeUndefined();
    }
  });
  it("does not offer things the site does not have", () => {
    const text = all.map((i) => i.label.toLowerCase()).join("|");
    for (const w of ["predictions", "saved statistics", "favourite", "latest news", "methodology"])
      expect(text).not.toContain(w);
  });
});

describe("control centre search", () => {
  const metrics = [
    {
      id: "uk-cpi",
      title: "CPI inflation",
      source: "Office for National Statistics",
      category: "Cost of living" as const,
      subcategory: null,
    },
    {
      id: "uk-national-debt",
      title: "National debt",
      source: "Office for National Statistics",
      category: "Finance" as const,
      subcategory: null,
    },
  ];
  const groups = (q: string) =>
    Object.fromEntries(searchAll(q, metrics).map((r) => [r.group, r.hits.map((h) => h.label)]));
  it("returns nothing for one letter", () => expect(searchAll("i", metrics)).toEqual([]));
  it("finds a figure and opens its explainer", () => {
    const r = searchAll("inflation", metrics).find((x) => x.group === "Statistics")!;
    expect(r.hits[0]!.item).toMatchObject({ to: "/explained/$metricId", metricId: "uk-cpi" });
  });
  it("finds countries, regions, LIVE sections, games and commercial pages in their own groups", () => {
    expect(groups("france")["Countries"]).toContain("France");
    expect(groups("north east")["Places"]).toContain("North East");
    expect(groups("weather")["LIVE sections"]).toContain("Weather LIVE");
    expect(groups("flag")["Games"]).toContain("Guess the Flag");
    expect(groups("sponsor")["Business"]).toContain("Advertise & sponsor UKStats");
  });
  it("needs every word and ignores case", () => {
    expect(groups("NATIONAL debt")["Statistics"]).toEqual(["National debt"]);
    expect(searchAll("debt zebra", metrics)).toEqual([]);
  });
  it("only returns pages that exist", () => {
    for (const r of searchAll("a ", metrics, 500).concat(searchAll("e ", metrics, 500)))
      for (const h of r.hits) expect(tree.includes(`'${h.item.to}'`), h.item.to).toBe(true);
  });
  it("keeps recent searches short, newest first, without repeats", () => {
    expect(addRecent(["debt", "crime"], "Crime")).toEqual(["Crime", "debt"]);
    expect(addRecent(["a1", "b1", "c1", "d1", "e1"], "new")).toEqual([
      "new",
      "a1",
      "b1",
      "c1",
      "d1",
    ]);
    expect(addRecent(["debt"], "x")).toEqual(["debt"]);
  });
});

describe("Now / Next label", () => {
  const base = { metrics: [], warnings: [], reports: [], emergencyPlanes: null, gold: null };
  it("names the country on air in a world hour and hands back to the UK at the end", () => {
    // 02:00 London on 14 Dec 2026 is a world hour when hourIndex % 3 === 2; find one.
    let d = new Date("2026-12-14T00:05:00Z");
    let r = nowNext({ ...base, now: d });
    for (let i = 0; i < 3 && !r?.world; i++) {
      d = new Date(d.getTime() + 3_600_000);
      r = nowNext({ ...base, now: d });
    }
    expect(r?.world).toBe(true);
    expect(r!.now).not.toBe(r!.next);
    const end = nowNext({ ...base, now: new Date(d.getTime() + 52 * 60_000) });
    expect(end?.next).toBe("United Kingdom — top of the hour");
  });
  it("says when an About UKStats spot or the sponsor break is on instead of the section underneath", () => {
    expect(nowNext({ ...base, now: new Date("2026-12-14T09:31:00Z") })?.now).toBe("About UKStats");
    expect(nowNext({ ...base, now: new Date("2026-12-14T09:00:10Z") })?.now).toBe("About UKStats");
    expect(nowNext({ ...base, now: new Date("2026-12-14T09:16:00Z") })?.now).toBe(
      "Sponsor messages",
    );
  });
  it("names a UK section and the one after it in a UK hour", () => {
    let d = new Date("2026-12-14T00:05:00Z");
    let r = nowNext({ ...base, now: d });
    for (let i = 0; i < 3 && (!r || r.world); i++) {
      d = new Date(d.getTime() + 3_600_000);
      r = nowNext({ ...base, now: d });
    }
    expect(r && !r.world && r.now.length > 0 && r.next.length > 0).toBe(true);
  });
});
