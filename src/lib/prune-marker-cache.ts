/** Retain only the marker objects that still belong to the current dataset. */
export function pruneMarkerCache<T>(cache: Map<string, T>, active: readonly { id: string }[]) {
  const ids = new Set(active.map((marker) => marker.id));
  for (const id of cache.keys()) {
    if (!ids.has(id)) cache.delete(id);
  }
}
