import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

export const getEnergyNow = createServerFn({ method: "POST" }).handler(async () => {
  const { loadEnergyNow } = await import("./energy.server");
  return loadEnergyNow();
});

export const getEnergyHistory = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ range: z.enum(["1h", "24h", "7d", "30d"]) }).parse(d))
  .handler(async ({ data }) => {
    const { loadEnergyHistory } = await import("./energy.server");
    return loadEnergyHistory(data.range);
  });

/** One minute matches the fastest feed we show (grid frequency); slower feeds are served from the shared saved copy. */
export const energyNowQuery = () =>
  queryOptions({
    queryKey: ["live", "energy", "now"],
    queryFn: () => getEnergyNow(),
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchIntervalInBackground: true,
    retry: 2,
  });

export const energyHistoryQuery = (range: "1h" | "24h" | "7d" | "30d") =>
  queryOptions({
    queryKey: ["live", "energy", "history", range],
    queryFn: () => getEnergyHistory({ data: { range } }),
    staleTime: 2 * 60_000,
    refetchInterval: 5 * 60_000,
    refetchIntervalInBackground: true,
  });

export const getEuropePrices = createServerFn({ method: "POST" }).handler(async () => {
  const { loadEuropePrices } = await import("./europe-prices.server");
  return loadEuropePrices();
});

/** Half-yearly figures: read once per visit, never polled. */
export const europePricesQuery = () =>
  queryOptions({
    queryKey: ["live", "energy", "europe-prices"],
    queryFn: () => getEuropePrices(),
    staleTime: 60 * 60_000,
    retry: 1,
  });
