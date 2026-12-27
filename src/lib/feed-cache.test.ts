import { afterEach, expect, it, vi } from "vitest";
import { feedCache } from "./feed-cache";
afterEach(() => vi.useRealTimers());
it("shares a refresh and preserves the original date when a publisher fails", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(1000);
  const load = vi.fn().mockResolvedValueOnce([12]).mockRejectedValue(new Error("429"));
  const read = feedCache<number[]>(load, 100, 500);
  const first = await Promise.all([read(), read()]);
  expect(load).toHaveBeenCalledTimes(1);
  expect(first[0]).toEqual({ at: 1000, items: [12] });
  vi.setSystemTime(1200);
  expect(await read()).toEqual({ at: 1000, items: [12] });
  await read();
  expect(load).toHaveBeenCalledTimes(2);
  vi.setSystemTime(1800);
  await read();
  expect(load).toHaveBeenCalledTimes(3);
});

it("recovers from a synchronous loader failure and shares the retry", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(1000);
  const load = vi
    .fn<() => Promise<number[]>>()
    .mockImplementationOnce(() => {
      throw new Error("synchronous failure");
    })
    .mockResolvedValue([12]);
  const read = feedCache(load, 100, 500);
  expect(await read()).toBeNull();
  vi.setSystemTime(1200);
  expect(await read()).toBeNull();
  expect(load).toHaveBeenCalledTimes(1);
  vi.setSystemTime(1600);
  const first = read();
  expect(read()).toBe(first);
  expect(await first).toEqual({ at: 1600, items: [12] });
  expect(load).toHaveBeenCalledTimes(2);
  vi.setSystemTime(1650);
  expect(await read()).toEqual({ at: 1600, items: [12] });
  expect(load).toHaveBeenCalledTimes(2);
});
