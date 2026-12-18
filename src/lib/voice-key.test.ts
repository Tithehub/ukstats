import { afterEach, describe, expect, it, vi } from "vitest";
import { readVoiceKey, voiceKeyMatches } from "./voice-key";

const secret = "a".repeat(48);
describe("voiceKeyMatches", () => {
  it("allows the right key", () => expect(voiceKeyMatches(secret, secret)).toBe(true));
  it("refuses a wrong key", () =>
    expect(voiceKeyMatches("a".repeat(47) + "b", secret)).toBe(false));
  it("refuses a missing key or missing secret", () => {
    expect(voiceKeyMatches(undefined, secret)).toBe(false);
    expect(voiceKeyMatches(secret, undefined)).toBe(false);
  });
});

describe("readVoiceKey", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("removes a supplied key and preserves other URL parts when storage is blocked", () => {
    const replaceState = vi.fn();
    vi.stubGlobal("window", {
      location: { href: "https://example.test/live?voicekey=test-key&view=live#section" },
    });
    vi.stubGlobal("history", { state: null, replaceState });
    vi.stubGlobal("sessionStorage", {
      setItem: () => {
        throw new Error("Storage is blocked");
      },
    });

    expect(readVoiceKey()).toBe("test-key");
    expect(replaceState).toHaveBeenCalledWith(null, "", "/live?view=live#section");
  });

  it("stores a supplied key and restores it on subsequent reads without a URL key", () => {
    const location = { href: "https://example.test/live?voicekey=test-key" };
    const stored = new Map<string, string>();
    vi.stubGlobal("window", { location });
    vi.stubGlobal("history", {
      state: null,
      replaceState: (_state: unknown, _title: string, path: string) => {
        location.href = new URL(path, location.href).href;
      },
    });
    vi.stubGlobal("sessionStorage", {
      setItem: (key: string, value: string) => stored.set(key, value),
      getItem: (key: string) => stored.get(key) ?? null,
    });

    expect(readVoiceKey()).toBe("test-key");
    expect(location.href).toBe("https://example.test/live");
    expect(readVoiceKey()).toBe("test-key");
  });
});
