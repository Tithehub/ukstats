// The Energy LIVE segment for the main broadcast, as a pure function of one saved snapshot.
// It is NOT in the hourly running order: it shows only with ?segment=energy, for preview, until the owner approves it.
import type { Segment, StreamCard } from "@/lib/stream-rundown";
import { fmtMeasured, type LiveSourceInfo } from "../source";
import { broadcastReadings, type BroadcastReading } from "./broadcast-rotation";
import type { EnergySnapshot } from "./energy.server";
import type { EnergySourceId } from "./sources";

export const ENERGY_SEGMENT_ID = "energy-live";
/** Proposal only — nothing reads `enabled` yet, and switching it on needs the owner's approval and a place in the hour. */
export const ENERGY_SEGMENT_PROPOSAL = { enabled: false, minutesPerHour: 6 } as const;

const TITLE: Record<BroadcastReading["key"], string> = {
  demand: "Electricity demand, Great Britain",
  frequency: "Grid frequency, Great Britain",
  renewable: "Renewable share of electricity, Great Britain",
  carbon: "Carbon intensity of electricity, Great Britain",
  price: "Wholesale electricity price, Great Britain",
};
const valueOf = (r: BroadcastReading) =>
  r.unit.startsWith("/") || r.unit === "%" ? `${r.value}${r.unit}` : `${r.value} ${r.unit}`;

/**
 * One card per reading the publisher has actually given; a missing reading is left out, never shown as zero.
 * The whole segment is built from one snapshot taken when it starts, so every line names one measured moment
 * and a line is not re-voiced each time a meter ticks.
 */
export function energySegment(
  s: EnergySnapshot | null | undefined,
  sources: Record<EnergySourceId, LiveSourceInfo>,
): Segment | null {
  if (!s) return null;
  const cards: StreamCard[] = broadcastReadings(s)
    .filter((r) => r.value !== null)
    .map((r) => ({
      kicker: "Energy · Great Britain",
      title: TITLE[r.key],
      value: valueOf(r),
      sub: `${r.note}. Measured ${fmtMeasured(r.at, s.today)}.`,
      source: sources[r.source].publisher,
      period: `Measured ${fmtMeasured(r.at)}`,
      asOf: r.at,
      nextDue: null,
      metric: null,
      live: true,
    }));
  if (!cards.length) return null;
  return {
    id: ENERGY_SEGMENT_ID,
    title: "Energy LIVE",
    country: "united kingdom",
    topic: "energy",
    layers: { fl: false, mg: false, nw: false },
    cards,
    headlines: [],
    script: [
      "These electricity readings cover Great Britain only, and change through the day.",
      "Live charts, sources and price history are on ukstats.co.uk, under Energy.",
    ],
  };
}
