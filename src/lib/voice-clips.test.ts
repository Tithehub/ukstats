import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("./speech.functions", () => ({ speakLine: vi.fn() }));
vi.mock("./voice-key", () => ({ readVoiceKey: vi.fn(() => "private-session") }));
import { speakLine } from "./speech.functions";
import { readVoiceKey } from "./voice-key";
import { fetchVoiceLine } from "./voice-clips";
import { setVoiceGate } from "./voice-channel";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  setVoiceGate(true);
});
describe("homepage saved-audio-only policy", () => {
  it("returns an existing saved clip without generation", async () => {
    const request = vi.fn(
      async (_url: RequestInfo | URL) => new Response(new Blob(["audio"]), { status: 200 }),
    );
    vi.stubGlobal("fetch", request);
    const clip = await fetchVoiceLine("Saved homepage line", true);
    expect(clip).toMatch(/^blob:/);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0]).toMatch(/^\/api\/voice\/[0-9a-f]{64}$/);
    expect(speakLine).not.toHaveBeenCalled();
    if (clip) URL.revokeObjectURL(clip);
  });
  it("never checks a signed-in session or private key when a saved clip is missing", async () => {
    const request = vi.fn(async (_url: RequestInfo | URL) => new Response(null, { status: 404 }));
    const key = vi.fn(() => "sb-example-auth-token");
    vi.stubGlobal("fetch", request);
    vi.stubGlobal("localStorage", { length: 1, key });
    expect(await fetchVoiceLine("Missing homepage administrator line", true)).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
    expect(key).not.toHaveBeenCalled();
    expect(readVoiceKey).not.toHaveBeenCalled();
    expect(speakLine).not.toHaveBeenCalled();
  });
  it("makes no clip requests while muted", async () => {
    const request = vi.fn();
    vi.stubGlobal("fetch", request);
    setVoiceGate(false);
    expect(await fetchVoiceLine("Muted homepage line", true)).toBeNull();
    expect(request).not.toHaveBeenCalled();
    expect(speakLine).not.toHaveBeenCalled();
  });
  it("deduplicates simultaneous requests for the same saved line", async () => {
    const request = vi.fn(async (_url: RequestInfo | URL) => new Response(new Blob(["audio"])));
    vi.stubGlobal("fetch", request);
    const results = await Promise.all([
      fetchVoiceLine("Shared homepage line", true),
      fetchVoiceLine("Shared homepage line", true),
    ]);
    expect(results[0]).toBe(results[1]);
    expect(request).toHaveBeenCalledTimes(1);
    expect(speakLine).not.toHaveBeenCalled();
    if (results[0]) URL.revokeObjectURL(results[0]);
  });
});
