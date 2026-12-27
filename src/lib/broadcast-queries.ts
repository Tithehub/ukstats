import { queryOptions } from "@tanstack/react-query";
import { getUkStats } from "@/lib/uk-stats.functions";
import type { StatsPayload } from "@/lib/uk-stats";

export const statsQuery = {
  queryKey: ["uk-stats"],
  queryFn: () => getUkStats() as Promise<StatsPayload>,
  staleTime: 5 * 60_000,
  refetchInterval: 15 * 60_000,
};

export const sectionBroadcastQuery = queryOptions<StatsPayload>({
  queryKey: ["uk-stats"],
  queryFn: () => getUkStats(),
  staleTime: 5 * 60_000,
  refetchInterval: 5 * 60_000,
  refetchIntervalInBackground: true,
});
