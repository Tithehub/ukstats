import { describe, expect, it } from "vitest";
import { readCommercialPages } from "./commercial-pagination";

describe("commercial pagination", () => {
  it("reads all pages even when the server returns short pages", async () => {
    const rows = [{ id: "a" }, { id: "b" }];
    const result = await readCommercialPages(async (after) => ({
      data: after === undefined ? rows.slice(0, 1) : after === "a" ? rows.slice(1) : [],
      error: null,
    }));
    expect(result).toEqual(rows);
  });

  it("rejects failed later pages instead of returning partial revenue", async () => {
    await expect(
      readCommercialPages(async (after) => ({
        data: after ? null : [{ id: "a" }],
        error: after ? new Error("unavailable") : null,
      })),
    ).rejects.toThrow("Commercial records unavailable");
  });

  it("rejects repeated records", async () => {
    await expect(
      readCommercialPages(async () => ({ data: [{ id: "a" }], error: null })),
    ).rejects.toThrow("Invalid commercial pagination");
  });
});
