import { describe, expect, it } from "vitest";
import { groupFresh, mergeLayerGroups, type SavedLayers } from "./map-layers-cache";

type L = { id: string };
const saved: SavedLayers<L> = {
  groups: {
    crime: { savedAt: "2026-11-28T10:00:00.000Z", layers: [{ id: "crime-old" }] },
    scotland: { savedAt: "2026-11-28T10:00:00.000Z", layers: [{ id: "scot-old" }] },
    houses: { savedAt: "2026-11-28T10:00:00.000Z", layers: [{ id: "houses-old" }] },
  },
};
const now = "2026-11-30T03:00:00.000Z";

describe("regional map layers saved copy", () => {
  it("uses the publisher's answer and saves it with today's date", () => {
    const r = mergeLayerGroups(
      {
        crime: [{ id: "crime-new" }],
        scotland: [{ id: "scot-new" }],
        houses: [{ id: "houses-new" }],
      },
      saved,
      now,
    );
    expect(r.layers).toEqual([{ id: "crime-new" }, { id: "scot-new" }, { id: "houses-new" }]);
    expect(r.store.groups.crime).toEqual({ savedAt: now, layers: [{ id: "crime-new" }] });
  });
  it("shows the last saved figures with their date when a source fails", () => {
    const r = mergeLayerGroups(
      { crime: [], scotland: [{ id: "scot-new" }], houses: [] },
      saved,
      now,
    );
    expect(r.layers).toEqual([
      { id: "crime-old", savedAt: "2026-11-28T10:00:00.000Z" },
      { id: "scot-new" },
      { id: "houses-old", savedAt: "2026-11-28T10:00:00.000Z" },
    ]);
    expect(r.store.groups.crime?.savedAt).toBe("2026-11-28T10:00:00.000Z");
  });
  it("shows nothing for a failed source that was never saved", () => {
    const r = mergeLayerGroups<L>(
      { crime: [], scotland: [], houses: [{ id: "houses-new" }] },
      null,
      now,
    );
    expect(r.layers).toEqual([{ id: "houses-new" }]);
    expect(r.store.groups.crime).toBeUndefined();
  });
  it("serves a group's saved copy without asking its publisher only while it is under six hours old", () => {
    expect(groupFresh(saved, "crime", Date.parse("2026-11-28T15:59:00Z"))).toBe(true);
    expect(groupFresh(saved, "crime", Date.parse("2026-11-28T16:01:00Z"))).toBe(false);
    expect(groupFresh({ groups: {} }, "scotland", Date.parse("2026-11-28T11:00:00Z"))).toBe(false);
    expect(groupFresh(null, "houses", 0)).toBe(false);
  });
  it("does not mark a group that was recent enough to skip", () => {
    const r = mergeLayerGroups({ crime: [], scotland: [], houses: [] }, saved, now, ["crime"]);
    expect(r.layers[0]).toEqual({ id: "crime-old" });
    expect(r.layers[1]).toEqual({ id: "scot-old", savedAt: "2026-11-28T10:00:00.000Z" });
  });
});
