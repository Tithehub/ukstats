import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client.server", () => {
  throw new Error("no database in tests");
});

describe("shared live cache", () => {
  it("keeps the last verified answer when the publisher fails, and leaves it alone for a while", async () => {
    const { cached } = await import("./live-cache.server");
    let calls = 0,
      up = true;
    const read = () =>
      cached<{ v: number }>({
        id: "live-test-source",
        ttlMs: 0,
        valid: () => true,
        collect: async () => {
          calls++;
          return up ? { v: calls } : null;
        },
      });

    const first = await read();
    expect(first).toMatchObject({ data: { v: 1 }, failed: false });

    up = false;
    const second = await read();
    expect(second.data).toEqual({ v: 1 });
    expect(second.fetchedAt).toBe(first.fetchedAt);
    expect(second.failed).toBe(true);

    const before = calls;
    await read();
    expect(calls).toBe(before);
  });

  it("shares one request between simultaneous viewers", async () => {
    const { cached } = await import("./live-cache.server");
    let calls = 0;
    const read = () =>
      cached<number>({
        id: "live-test-shared",
        ttlMs: 60_000,
        valid: () => true,
        collect: async () => {
          calls++;
          await new Promise((ok) => setTimeout(ok, 20));
          return 7;
        },
      });
    const all = await Promise.all([read(), read(), read()]);
    expect(all.map((r) => r.data)).toEqual([7, 7, 7]);
    expect(calls).toBe(1);
  });

  it("reports no reading, never a made-up one, when a source has never answered", async () => {
    const { cached } = await import("./live-cache.server");
    expect(
      await cached<number>({
        id: "live-test-never",
        ttlMs: 0,
        valid: () => true,
        collect: async () => null,
      }),
    ).toEqual({ data: null, fetchedAt: null, failed: true });
  });
});
