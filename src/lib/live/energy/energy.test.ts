import { describe, expect, it } from "vitest";
import { demandToday, integrateGWh, mixAt } from "./calc";
import {
  parseCarbon,
  parseDemand,
  parseFrequency,
  parseFuelSummary,
  parsePrice,
  parseSolar,
} from "./parse";
import { londonDay, statusOf } from "../source";

const reading = (t: string, d: Record<string, number>) => ({
  startTime: t,
  settlementPeriod: 1,
  data: Object.entries(d).map(([fuelType, generation]) => ({ fuelType, generation })),
});

describe("generation mix", () => {
  const series = parseFuelSummary([
    reading("2026-12-13T14:45:00Z", {
      WIND: 14000,
      NUCLEAR: 4000,
      CCGT: 8000,
      OCGT: 0,
      BIOMASS: 2000,
      NPSHYD: 1000,
      PS: -135,
      INTFR: 1500,
      INTGRNL: -500,
      INTNSL: 0,
    }),
  ])!;

  it("counts imports once and never as generation", () => {
    const m = mixAt(series, 0, 1000)!;
    expect(m.transmissionMw).toBe(29000);
    expect(m.importsMw).toBe(1500);
    expect(m.exportsMw).toBe(500);
    expect(m.netImportsMw).toBe(1000);
    expect(m.supplyMw).toBe(29000 + 1000 + 1500);
    expect(m.items.reduce((a, b) => a + b.share, 0)).toBeCloseTo(1, 9);
  });
  it("treats pumping as demand, not negative generation", () => {
    const m = mixAt(series, 0, null)!;
    expect(m.pumpingMw).toBe(135);
    expect(m.items.find((x) => x.key === "pumped")!.mw).toBe(0);
  });
  it("splits renewable, low-carbon and fossil shares of supply", () => {
    const m = mixAt(series, 0, 1000)!;
    expect(m.shares!.renewable).toBeCloseTo(18000 / 31500, 9);
    expect(m.shares!.lowCarbon).toBeCloseTo(22000 / 31500, 9);
    expect(m.shares!.fossil).toBeCloseTo(8000 / 31500, 9);
  });
  it("leaves solar out rather than guessing when there is no estimate", () => {
    expect(mixAt(series, 0, null)!.items.some((x) => x.key === "solar")).toBe(false);
  });
  it("rejects an answer in the wrong shape", () => {
    expect(parseFuelSummary({ data: [] })).toBeNull();
    expect(parseFuelSummary([{ startTime: "nope", data: [] }])).toBeNull();
  });
});

describe("energy from power", () => {
  it("integrates over real time, not by adding readings", () => {
    // 1000 MW held for one hour is 1 GWh, however many readings describe it.
    const pts: [string, number][] = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60].map((m) => [
      new Date(Date.UTC(2026, 11, 13, 10, m)).toISOString(),
      1000,
    ]);
    expect(integrateGWh(pts, 15 * 60_000)!.gwh).toBeCloseTo(1, 9);
  });
  it("leaves a short missing stretch out and reports it", () => {
    const pts: [string, number][] = [];
    for (let m = 0; m <= 300; m += 5)
      if (m <= 100 || m >= 120)
        pts.push([new Date(Date.UTC(2026, 11, 13, 10, m)).toISOString(), 1000]);
    const r = integrateGWh(pts, 15 * 60_000)!;
    expect(r.gapMin).toBe(20);
    expect(r.gwh).toBeCloseTo((1000 * (280 / 60)) / 1000, 9);
  });
  it("gives no total when too much of the window is missing", () => {
    expect(
      integrateGWh(
        [
          ["2026-12-13T10:00:00Z", 1000],
          ["2026-12-13T10:05:00Z", 1000],
          ["2026-12-13T11:05:00Z", 1000],
        ],
        15 * 60_000,
      ),
    ).toBeNull();
  });
  it("sums half-hour demand as MW × 0.5 h for the publisher's settlement day", () => {
    const rows = parseDemand({
      data: [
        {
          startTime: "2026-12-12T23:30:00Z",
          settlementDate: "2026-12-12",
          settlementPeriod: 48,
          initialDemandOutturn: 99999,
        },
        {
          startTime: "2026-12-13T00:00:00Z",
          settlementDate: "2026-12-13",
          settlementPeriod: 1,
          initialDemandOutturn: 25000,
        },
        {
          startTime: "2026-12-13T00:30:00Z",
          settlementDate: "2026-12-13",
          settlementPeriod: 2,
          initialDemandOutturn: 35000,
        },
      ],
    })!;
    const t = demandToday(rows, "2026-12-13")!;
    expect(t.gwh).toBeCloseTo(30, 9);
    expect(t.peak.mw).toBe(35000);
    expect(t.min.mw).toBe(25000);
    expect(t.periods).toBe(2);
    expect(demandToday(rows, "2026-12-14")).toBeNull();
  });
});

describe("feed parsers", () => {
  it("takes the newest plausible frequency", () => {
    expect(
      parseFrequency({
        data: [
          { measurementTime: "2026-12-13T14:48:15Z", frequency: 49.918 },
          { measurementTime: "2026-12-13T14:49:00Z", frequency: 49.924 },
          { measurementTime: "2026-12-13T14:50:00Z", frequency: 0 },
        ],
      }),
    ).toEqual({ hz: 49.924, at: "2026-12-13T14:49:00.000Z" });
  });
  it("ignores market index rows with no trades", () => {
    const p = parsePrice({
      data: [
        {
          startTime: "2026-12-13T14:30:00Z",
          dataProvider: "N2EXMIDP",
          settlementDate: "2026-12-13",
          settlementPeriod: 30,
          price: 0,
          volume: 0,
        },
        {
          startTime: "2026-12-13T14:30:00Z",
          dataProvider: "APXMIDP",
          settlementDate: "2026-12-13",
          settlementPeriod: 30,
          price: 147.97,
          volume: 3092,
        },
      ],
    })!;
    expect(p.price).toBe(147.97);
    expect(p.period).toBe(30);
  });
  it("labels a carbon figure as forecast until an actual is posted", () => {
    expect(
      parseCarbon({
        data: [
          {
            from: "2026-12-13T14:00Z",
            to: "2026-12-13T14:30Z",
            intensity: { forecast: 137, actual: null, index: "moderate" },
          },
        ],
      })!.kind,
    ).toBe("forecast");
    expect(
      parseCarbon({
        data: [
          {
            from: "2026-12-13T14:00Z",
            to: "2026-12-13T14:30Z",
            intensity: { forecast: 137, actual: 120, index: "moderate" },
          },
        ],
      }),
    ).toMatchObject({ gPerKWh: 120, kind: "actual" });
  });
  it("reads the solar estimate by column name", () => {
    expect(
      parseSolar({
        meta: ["gsp_id", "datetime_gmt", "generation_mw"],
        data: [[0, "2026-12-13T14:30:00Z", 1017.2]],
      }),
    ).toEqual({ mw: 1017.2, at: "2026-12-13T14:30:00.000Z" });
    expect(parseSolar({ meta: ["x"], data: [] })).toBeNull();
  });
});

describe("reading status", () => {
  const now = Date.parse("2026-12-13T15:00:00Z");
  it("goes by the age of the measurement", () => {
    expect(statusOf("2026-12-13T14:55:00Z", 5 * 60_000, now)).toBe("live");
    expect(statusOf("2026-12-13T14:30:00Z", 5 * 60_000, now)).toBe("delayed");
    expect(statusOf("2026-12-13T14:30:00Z", 30 * 60_000, now, true)).toBe("estimated");
    expect(statusOf("2026-12-11T14:30:00Z", 30 * 60_000, now)).toBe("historical");
    expect(statusOf(null, 30 * 60_000, now)).toBe("unavailable");
  });
  it("uses the London calendar day across the clock change", () => {
    expect(londonDay("2026-06-30T23:30:00Z")).toBe("2026-07-01");
    expect(londonDay("2026-12-13T23:30:00Z")).toBe("2026-12-13");
  });
});

describe("publisher release delay", () => {
  it("keeps a reading Live while the publisher's next release is not yet due", async () => {
    const { sourceStatus } = await import("../source");
    const { energySources } = await import("./sources");
    const fuel = energySources(2026).fuel;
    const now = Date.parse("2026-12-13T15:15:00Z");
    expect(sourceStatus(fuel, "2026-12-13T14:55:00Z", now)).toBe("live");
    expect(sourceStatus(fuel, "2026-12-13T14:40:00Z", now)).toBe("delayed");
  });
});
