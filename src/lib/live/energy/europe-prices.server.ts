import { cached, fetchJson } from "../live-cache.server";
import { EUROPE_DEFS, europeUrl, parseEurope, type EuropeTable } from "./europe-prices";

const DAY = 86_400_000;
const isTable = (d: unknown): boolean =>
  typeof d === "object" &&
  d !== null &&
  Array.isArray((d as { rows?: unknown }).rows) &&
  typeof (d as { period?: unknown }).period === "string";

export interface EuropePrices {
  tables: (EuropeTable | null)[];
  fetchedAt: (string | null)[];
  failed: boolean[];
}

/** Eurostat issues these twice a year, so one saved copy a day per table is plenty. A table that fails keeps its last saved copy. */
export async function loadEuropePrices(): Promise<EuropePrices> {
  const r = await Promise.all(
    EUROPE_DEFS.map((d) =>
      cached<EuropeTable>({
        id: `live-energy-europe-${d.id}`,
        ttlMs: DAY,
        valid: isTable,
        collect: async () => parseEurope(d.id, await fetchJson(europeUrl(d))),
      }),
    ),
  );
  return {
    tables: r.map((x) => x.data),
    fetchedAt: r.map((x) => x.fetchedAt),
    failed: r.map((x) => x.failed),
  };
}
