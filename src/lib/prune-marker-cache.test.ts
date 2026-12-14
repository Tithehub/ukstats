import { expect, it } from "vitest";
import { pruneMarkerCache } from "./prune-marker-cache";

it("retains active marker identities and evicts obsolete markers across repeated updates", () => {
  const persistent = { name: "persistent" };
  const cache = new Map<string, object>([["persistent", persistent]]);
  for (let i = 0; i < 1000; i++) {
    const id = `moving-${i}`;
    const marker = { name: id };
    cache.set(id, marker);
    pruneMarkerCache(cache, [{ id: "persistent" }, { id }]);
    expect(cache.size).toBe(2);
    expect(cache.get("persistent")).toBe(persistent);
    expect(cache.get(id)).toBe(marker);
  }
  pruneMarkerCache(cache, []);
  expect(cache.size).toBe(0);
});
