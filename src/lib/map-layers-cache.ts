/** Saved copies of the regional map layers, one per publisher group, so a publisher outage shows the last saved figures with their date instead of an error. Pure. */
export const LAYER_GROUPS = ["crime", "scotland", "houses"] as const;
export type LayerGroup = (typeof LAYER_GROUPS)[number];
export type SavedLayers<L> = {
  groups: Partial<Record<LayerGroup, { savedAt: string; layers: L[] }>>;
};

/** A group's saved copy is served without contacting its publisher while it is this recent. */
export const SNAPSHOT_FRESH_MS = 6 * 3_600_000;

/** A group's saved copy is recent enough to serve without asking its publisher again. */
export function groupFresh<L>(
  saved: SavedLayers<L> | null,
  g: LayerGroup,
  nowMs: number,
  maxAge = SNAPSHOT_FRESH_MS,
): boolean {
  const s = saved?.groups?.[g];
  return !!s && s.layers.length > 0 && nowMs - Date.parse(s.savedAt) < maxAge;
}

/**
 * A group the publisher answered replaces its saved copy. A group that came back empty keeps
 * the saved copy and is marked with the date it was saved; with no saved copy it stays absent.
 * Groups in `notAsked` were recent enough to skip their publisher, so they pass through unmarked.
 */
export function mergeLayerGroups<L extends object>(
  fresh: Record<LayerGroup, L[]>,
  saved: SavedLayers<L> | null,
  nowIso: string,
  notAsked: LayerGroup[] = [],
): { layers: (L & { savedAt?: string })[]; store: SavedLayers<L> } {
  const layers: (L & { savedAt?: string })[] = [];
  const store: SavedLayers<L> = { groups: {} };
  for (const g of LAYER_GROUPS) {
    const got = fresh[g];
    const old = saved?.groups?.[g];
    if (got.length) {
      store.groups[g] = { savedAt: nowIso, layers: got };
      layers.push(...got);
    } else if (old?.layers.length) {
      store.groups[g] = old;
      layers.push(
        ...(notAsked.includes(g)
          ? old.layers
          : old.layers.map((l) => ({ ...l, savedAt: old.savedAt }))),
      );
    }
  }
  return { layers, store };
}
