import { describe, expect, it } from "vitest";
import { broadcastValue, sectionSlot } from "@/lib/live/section-broadcast";
import type { Metric } from "@/lib/uk-stats";
import { LIVE_SECTIONS } from "@/lib/live/sections";
import { V2_NAV } from "@/lib/v2-nav";

describe("section broadcasts", () => {
  it("keeps the exact published value, including zero", () => {
    expect(broadcastValue({ status: "ok", value: "0" } as Metric)).toBe("0");
    expect(broadcastValue({ status: "ok", value: "£2,345.67" } as Metric)).toBe("£2,345.67");
  });
  it("never shows a retained value from an unavailable feed", () => {
    expect(broadcastValue({ status: "no-feed", value: "123" } as Metric)).toBe("No live feed");
    expect(broadcastValue({ status: "unavailable", value: "123" } as Metric)).toBe("Not published");
    expect(
      broadcastValue({ status: "ok", value: null, emptyLabel: "Not collected" } as Metric),
    ).toBe("Not collected");
  });
  it("advances every twelve seconds, wraps and handles an empty feed", () => {
    expect(sectionSlot(11_999, 3)).toBe(0);
    expect(sectionSlot(12_000, 3)).toBe(1);
    expect(sectionSlot(36_000, 3)).toBe(0);
    expect(sectionSlot(12_000, 0)).toBe(0);
  });
  it("lists each of the nine section pages, where its full-screen broadcast is opened", () => {
    const entries = V2_NAV.flatMap((g) => g.items).filter((i) => i.to === "/live/$section");
    expect(entries.map((e) => e.section)).toEqual(LIVE_SECTIONS.map((s) => s.id));
  });
});

import { sectionTicker, stepHeld, viewIndex } from "@/lib/live/section-broadcast";
import { LIVE_CHANNELS, isWatchPath } from "@/lib/live/channels";
import { cardLineup, sponsorTag, UKSTATS_PROMOS } from "@/lib/live/broadcast-promos";
import { PRODUCTS } from "@/lib/products";

describe("personal viewing on section broadcasts", () => {
  it("follows the shared clock while live and ignores it once held", () => {
    expect(viewIndex({ mode: "live" }, 24_000, 5)).toBe(2);
    expect(viewIndex({ mode: "held", index: 4 }, 24_000, 5)).toBe(4);
    expect(viewIndex({ mode: "held", index: 4 }, 999_000, 5)).toBe(4);
    expect(viewIndex({ mode: "held", index: 3 }, 0, 0)).toBe(0);
  });
  it("steps from the figure on screen, wraps both ways, and pausing holds the current one", () => {
    expect(stepHeld({ mode: "live" }, 24_000, 5, 1)).toEqual({ mode: "held", index: 3 });
    expect(stepHeld({ mode: "live" }, 24_000, 5, 0)).toEqual({ mode: "held", index: 2 });
    expect(stepHeld({ mode: "held", index: 0 }, 0, 5, -1)).toEqual({ mode: "held", index: 4 });
    expect(stepHeld({ mode: "held", index: 4 }, 0, 5, 1)).toEqual({ mode: "held", index: 0 });
  });
  it("returning to LIVE rejoins the clock position", () => {
    expect(viewIndex({ mode: "live" }, 60_000, 4)).toBe(sectionSlot(60_000, 4));
  });
  it("writes ticker lines from the published value and never from a retained one", () => {
    const lines = sectionTicker([
      {
        title: "Inflation",
        status: "ok",
        value: "3.8%",
        period: "Oct 2026",
        source: "ONS",
      } as Metric,
      {
        title: "Waiting list",
        status: "no-feed",
        value: "7m",
        period: "Sep 2026",
        source: "NHS England",
      } as Metric,
    ]);
    expect(lines).toEqual([
      "Inflation: 3.8% (Oct 2026) · ONS",
      "Waiting list: No live feed · NHS England",
    ]);
  });
});

describe("LIVE channel selector", () => {
  it("lists the main broadcast, Energy and all nine sections as working destinations", () => {
    const open = LIVE_CHANNELS.filter((c) => c.to).map((c) => c.id);
    expect(open).toEqual(["main", "energy", ...LIVE_SECTIONS.map((s) => s.id), "world"]);
    for (const c of LIVE_CHANNELS.filter((c) => c.to === "/live/$section/watch"))
      expect(LIVE_SECTIONS.some((s) => s.id === c.section)).toBe(true);
  });
  it("marks Europe as not yet available rather than linking it", () => {
    const europe = LIVE_CHANNELS.find((c) => c.id === "europe");
    expect(europe?.to).toBeUndefined();
    expect(europe?.note).toBe("Not yet available");
  });
  it("treats viewing pages as full-screen surfaces", () => {
    expect(isWatchPath("/live/economy/watch")).toBe(true);
    expect(isWatchPath("/live/energy/watch")).toBe(true);
    expect(isWatchPath("/live/economy")).toBe(false);
  });
});

describe("sponsor card on section broadcasts", () => {
  it("calls only a business with a payment record a sponsor", () => {
    expect(sponsorTag({ kind: "paying" })).toBe("Sponsored by");
    expect(sponsorTag({ kind: "founder" })).toBe("Founder's venture");
    expect(sponsorTag({ kind: "connected" })).toBe("Connected company");
    expect(sponsorTag({ kind: "listed" })).toBe("Listed by UKStats");
  });
  it("lets founder ventures and promotions fill only unsold places", () => {
    const pay = Array.from({ length: 6 }, (_, i) => ({ id: `p${i}`, kind: "paying" }));
    const full = cardLineup([{ id: "f", kind: "founder" }, ...pay]);
    expect(full.sponsors.map((r) => r.id)).toEqual(pay.map((r) => r.id));
    expect(full.promos.map((p) => p.id)).toEqual(["promo-sponsor"]);
    const some = cardLineup([
      { id: "f", kind: "founder" },
      { id: "p", kind: "paying" },
    ]);
    expect(some.sponsors.map((r) => r.id)).toEqual(["p", "f"]);
    expect(some.promos).toHaveLength(3);
  });
  it("always offers the sponsorship page when nothing is sold", () => {
    const none = cardLineup([]);
    expect(none.sponsors).toEqual([]);
    expect(none.promos[0]?.qr).toContain("https://ukstats.co.uk/advertise");
  });
  it("keeps sponsors off the Government broadcast, which covers parties and voting intention", () => {
    expect(LIVE_SECTIONS.filter((x) => x.noSponsors).map((x) => x.id)).toEqual(["government"]);
  });
  it("reads promotion prices from the product list", () => {
    expect(UKSTATS_PROMOS[1]?.label).toContain(PRODUCTS.find((p) => p.id === "stream")!.price);
  });
});
