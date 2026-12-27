import { describe, expect, it, vi } from "vitest";
import { createDisposer } from "./dispose-once";

describe("shared renderer resource disposal", () => {
  it("disposes each shared texture and geometry only once per cleanup", () => {
    const dispose = createDisposer();
    const geometry = { dispose: vi.fn() };
    const bloom = { dispose: vi.fn() };
    const head = { dispose: vi.fn() };
    for (let i = 0; i < 3; i++) dispose(geometry);
    for (let i = 0; i < 43; i++) dispose(bloom);
    for (let i = 0; i < 5; i++) dispose(head);
    expect(geometry.dispose).toHaveBeenCalledTimes(1);
    expect(bloom.dispose).toHaveBeenCalledTimes(1);
    expect(head.dispose).toHaveBeenCalledTimes(1);
  });

  it("ignores absent resources and keeps separate cleanup lifetimes independent", () => {
    const resource = { dispose: vi.fn() };
    const first = createDisposer();
    first(null);
    first(undefined);
    first(resource);
    first(resource);
    const second = createDisposer();
    second(resource);
    expect(resource.dispose).toHaveBeenCalledTimes(2);
  });
});
