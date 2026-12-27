import { describe, expect, it } from "vitest";
import { broadcastReadings, featuredIndex, tickerItems } from "./broadcast-rotation";
import { energySources } from "./sources";
import type { EnergySnapshot } from "./energy.server";

const health = { fetchedAt: "2026-12-13T15:00:00Z", failed: false };
const snap: EnergySnapshot = {
  generatedAt: "2026-12-13T15:00:00Z",
  today: "2026-12-13",
  mix: null,
  solar: null,
  demand: { mw: 32410, at: "2026-12-13T14:30:00Z", period: 30 },
  demandToday: null,
  generatedToday: null,
  frequency: { hz: 50.012, at: "2026-12-13T14:58:00Z" },
  price: null,
  carbon: null,
  health: {
    fuel: health,
    demand: health,
    frequency: health,
    price: health,
    carbon: health,
    solar: health,
  },
};
const src = energySources(2026);

describe("energy broadcast rotation", () => {
  it("changes the featured reading every 15 seconds and wraps", () => {
    expect(featuredIndex(0, 5)).toBe(0);
    expect(featuredIndex(14_999, 5)).toBe(0);
    expect(featuredIndex(15_000, 5)).toBe(1);
    expect(featuredIndex(75_000, 5)).toBe(0);
    expect(featuredIndex(1, 0)).toBe(0);
  });

  it("always lists five readings and leaves a missing one empty, never zero", () => {
    const r = broadcastReadings(snap);
    expect(r.map((x) => x.key)).toEqual(["demand", "frequency", "renewable", "carbon", "price"]);
    expect(r[0]!.value).toBe("32.41");
    expect(r[1]!.value).toBe("50.012");
    expect(r.slice(2).map((x) => x.value)).toEqual([null, null, null]);
    expect(broadcastReadings(null).every((x) => x.value === null)).toBe(true);
  });

  it("skips missing readings in the ticker but always carries the credits", () => {
    const t = tickerItems(broadcastReadings(snap), src, snap.today, {
      trouble: false,
      lastOk: health.fetchedAt,
    });
    expect(t[0]).toBe("Demand 32.41 GW · 14:30 GMT · Elexon");
    expect(t.some((x) => x.startsWith("Carbon intensity"))).toBe(false);
    expect(t.some((x) => x.startsWith("Wholesale price"))).toBe(false);
    for (const a of [
      src.fuel.attribution,
      src.carbon.attribution,
      src.solar.attribution,
      "Great Britain only",
    ])
      expect(t).toContain(a);
    const none = tickerItems(broadcastReadings(null), src, "2026-12-13", {
      trouble: true,
      lastOk: null,
    });
    expect(none[0]).toBe("A source did not answer · last verified readings shown");
    expect(none).toContain(src.fuel.attribution);
    expect(none).toContain("Last update pending");
  });
});
