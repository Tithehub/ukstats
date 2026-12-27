import { gw, hz, money, pct, whole } from "@/components/live/energy-view";
import { fmtMeasured, type LiveSourceInfo } from "../source";
import type { EnergySnapshot } from "./energy.server";
import type { EnergySourceId } from "./sources";

/** One reading as the broadcast shows it. `value` is null when the publisher has no verified reading. */
export interface BroadcastReading {
  key: "demand" | "frequency" | "renewable" | "carbon" | "price";
  label: string;
  value: string | null;
  unit: string;
  at: string | null;
  source: EnergySourceId;
  /** Overrides the source default, e.g. a share that includes the solar estimate. */
  estimated?: boolean;
  note: string;
}

/** The five broadcast readings, always in the same order, taken only from the snapshot. */
export function broadcastReadings(s: EnergySnapshot | null | undefined): BroadcastReading[] {
  const m = s?.mix ?? null;
  const hasSolar = !!m && m.solarMw !== null;
  return [
    {
      key: "demand",
      label: "Demand",
      value: s?.demand ? gw(s.demand.mw) : null,
      unit: "GW",
      at: s?.demand?.at ?? null,
      source: "demand",
      note: "Half-hour average",
    },
    {
      key: "frequency",
      label: "Grid frequency",
      value: s?.frequency ? hz(s.frequency.hz) : null,
      unit: "Hz",
      at: s?.frequency?.at ?? null,
      source: "frequency",
      note: "Target 50 Hz",
    },
    {
      key: "renewable",
      label: "Renewable share",
      value: m?.shares ? pct(m.shares.renewable) : null,
      unit: "%",
      at: m?.at ?? null,
      source: "fuel",
      estimated: hasSolar,
      note: hasSolar ? "Includes estimated solar" : "No solar estimate",
    },
    {
      key: "carbon",
      label: "Carbon intensity",
      value: s?.carbon ? whole(s.carbon.gPerKWh) : null,
      unit: "gCO₂/kWh",
      at: s?.carbon?.from ?? null,
      source: "carbon",
      note: s?.carbon
        ? s.carbon.kind === "actual"
          ? "Publisher's estimate"
          : "Publisher's forecast"
        : "Modelled figure",
    },
    {
      key: "price",
      label: "Wholesale price",
      value: s?.price ? `£${money(s.price.price)}` : null,
      unit: "/MWh",
      at: s?.price?.at ?? null,
      source: "price",
      note: "APX market index, not a household tariff",
    },
  ];
}

/** Which reading is featured: a function of the clock only, so a reload lands on the same one. */
export function featuredIndex(nowMs: number, count: number, everyMs = 15_000): number {
  if (count <= 0 || !Number.isFinite(nowMs) || everyMs <= 0) return 0;
  return ((Math.floor(nowMs / everyMs) % count) + count) % count;
}

/** Ticker lines: readings that exist, then the credits the licences ask for. A missing reading is skipped, never shown as zero. */
export function tickerItems(
  readings: readonly BroadcastReading[],
  sources: Record<EnergySourceId, LiveSourceInfo>,
  today: string,
  state: { trouble: boolean; lastOk: string | null },
): string[] {
  const out = readings
    .filter((r) => r.value !== null)
    .map((r) => {
      const unit = r.unit.startsWith("/") || r.unit === "%" ? r.unit : ` ${r.unit}`;
      return `${r.label} ${r.value}${unit} · ${fmtMeasured(r.at, today)} · ${sources[r.source].publisher}`;
    });
  if (state.trouble) out.unshift("A source did not answer · last verified readings shown");
  const credits = [
    ...new Set([sources.fuel.attribution, sources.carbon.attribution, sources.solar.attribution]),
  ];
  out.push(
    "Great Britain only",
    ...credits,
    `Last update ${state.lastOk ? fmtMeasured(state.lastOk, today, true) : "pending"}`,
    "ukstats.co.uk/live/energy",
  );
  return out;
}
