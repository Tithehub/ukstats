// Sources whose terms allow only non-commercial use of their free service. Their figures stay on the free pages
// and are left out of everything UKStats sells: PDF reports, rented broadcasts and the data feed.
// Open-Meteo: "You may only use the free API services for non-commercial purposes" (terms read 13 Dec 2026).
export const FREE_ONLY_HOSTS = ["open-meteo.com"] as const;

export function isFreeOnly(m: { sourceUrl?: string | null }): boolean {
  if (!m.sourceUrl) return false;
  let host: string;
  try { host = new URL(m.sourceUrl).hostname.toLowerCase(); } catch { return false; }
  return FREE_ONLY_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
}

/** The figures that may appear in a paid product. */
export const paidSafe = <T extends { sourceUrl?: string | null }>(metrics: readonly T[]): T[] => metrics.filter((m) => !isFreeOnly(m));
