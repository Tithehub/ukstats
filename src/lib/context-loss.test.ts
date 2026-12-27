import { expect, it, vi } from "vitest";
import { listenForContextLoss } from "./context-loss";

it("ignores context loss on a retired canvas and recovers once on the active canvas", () => {
  const retired = new EventTarget();
  const active = new EventTarget();
  const recover = vi.fn();
  const detach = listenForContextLoss(retired, recover);
  detach();
  retired.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
  expect(recover).not.toHaveBeenCalled();

  listenForContextLoss(active, recover);
  const lost = new Event("webglcontextlost", { cancelable: true });
  active.dispatchEvent(lost);
  active.dispatchEvent(new Event("webglcontextlost"));
  expect(lost.defaultPrevented).toBe(true);
  expect(recover).toHaveBeenCalledOnce();
});
