import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchNoRedirect } from "./fetch-no-redirect";

afterEach(() => vi.unstubAllGlobals());
describe("credential-bearing requests", () => {
  it("uses manual redirects and never sends a second request to a redirect target", async () => {
    const cancel = vi.fn().mockResolvedValue(undefined);
    const request = vi.fn().mockResolvedValue({ status: 302, body: { cancel } });
    vi.stubGlobal("fetch", request);
    await expect(
      fetchNoRedirect("https://example.org", { headers: { authorization: "Bearer test" } }),
    ).rejects.toThrow("redirected");
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      "https://example.org",
      expect.objectContaining({ redirect: "manual", signal: expect.any(AbortSignal) }),
    );
    expect(cancel).toHaveBeenCalledOnce();
  });
  it("returns successful responses for body consumption", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("ok")));
    expect(await (await fetchNoRedirect("https://example.org")).text()).toBe("ok");
  });
});
