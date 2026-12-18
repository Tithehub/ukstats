import { describe, expect, it } from "vitest";
import { energySegment, ENERGY_SEGMENT_PROPOSAL } from "./broadcast-segment";
import { energySources } from "./sources";
import type { EnergySnapshot } from "./energy.server";
import { readingList } from "@/lib/stream-script";

const sources = energySources(2026);
const base = {
  generatedAt: "2026-12-13T18:31:00Z",
  today: "2026-12-13",
  mix: null,
  solar: null,
  demand: null,
  demandToday: null,
  generatedToday: null,
  frequency: null,
  price: null,
  carbon: null,
  health: {},
} as unknown as EnergySnapshot;

describe("Energy LIVE segment for the main broadcast", () => {
  it("is not switched on: it is a proposal until the owner approves it", () => {
    expect(ENERGY_SEGMENT_PROPOSAL.enabled).toBe(false);
  });
  it("shows only readings the publisher has given, each with its publisher and measured time", () => {
    const seg = energySegment(
      {
        ...base,
        demand: { mw: 34_200, at: "2026-12-13T18:30:00Z", period: 37 },
        frequency: { hz: 49.98, at: "2026-12-13T18:30:45Z" },
      } as unknown as EnergySnapshot,
      sources,
    )!;
    expect(seg.cards.map((c) => c.title)).toEqual([
      "Electricity demand, Great Britain",
      "Grid frequency, Great Britain",
    ]);
    expect(seg.cards[0]!.value).toBe("34.20 GW");
    expect(seg.cards[0]!.source).toBe("Elexon");
    expect(seg.cards[0]!.sub).toContain("Measured 18:30");
    expect(seg.cards.every((c) => c.live === true && c.asOf)).toBe(true);
  });
  it("never shows a missing reading as zero, and gives no segment when nothing has been measured", () => {
    expect(energySegment(base, sources)).toBeNull();
    expect(energySegment(null, sources)).toBeNull();
    const seg = energySegment(
      {
        ...base,
        frequency: { hz: 50.01, at: "2026-12-13T18:30:45Z" },
      } as unknown as EnergySnapshot,
      sources,
    )!;
    expect(seg.cards).toHaveLength(1);
    expect(JSON.stringify(seg)).not.toMatch(/"value":"0/);
  });
  it("the spoken extras carry no figures", () => {
    const seg = energySegment(
      {
        ...base,
        frequency: { hz: 50.01, at: "2026-12-13T18:30:45Z" },
      } as unknown as EnergySnapshot,
      sources,
    )!;
    for (const l of seg.script ?? []) expect(l).not.toMatch(/\d/);
    expect(readingList(seg, false).length).toBe(3);
  });
});
