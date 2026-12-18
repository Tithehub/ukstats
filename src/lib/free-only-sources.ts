// What may appear in the things UKStats sells (PDF reports, rented broadcasts, the data feed).
// Driven by the licence registry: a source whose terms are "no" or "unclear" stays on the free pages only.
import { HELD_FROM_PAID_IDS, LICENCE_REGISTRY } from "@/lib/licence-registry.data";

export const FREE_ONLY_HOSTS: readonly string[] = LICENCE_REGISTRY.filter((x) => !x.paid).flatMap(
  (x) => x.hosts,
);
/** Headlines, the gold table and the migration layer come from sources not cleared for paid products. */
export const PAID_HEADLINES = false;
export const PAID_GOLD = LICENCE_REGISTRY.find((x) => x.id === "imf")!.paid;

export function isFreeOnly(m: { id?: string; sourceUrl?: string | null }): boolean {
  if (m.id && HELD_FROM_PAID_IDS.includes(m.id)) return true;
  if (!m.sourceUrl) return true;
  let host: string;
  try {
    const url = new URL(m.sourceUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return true;
    host = url.hostname.toLowerCase();
  } catch {
    return true;
  }
  if (FREE_ONLY_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) return true;
  return !LICENCE_REGISTRY.some(
    (record) => record.paid && record.hosts.some((h) => host === h || host.endsWith(`.${h}`)),
  );
}

/** The figures that may appear in a paid product. */
export const paidSafe = <T extends { id?: string; sourceUrl?: string | null }>(
  metrics: readonly T[],
): T[] => metrics.filter((m) => !isFreeOnly(m));
