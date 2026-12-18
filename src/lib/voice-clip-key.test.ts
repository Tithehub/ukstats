import { describe, it, expect } from "vitest";
import { audioType, clipKey, clipKeyFor, clipText, isClipKey } from "./voice-clip-key";
import {
  _setVoiceFactory,
  nextTurn,
  playVoice,
  setVoiceGate,
  voiceGateOpen,
  type VoiceEl,
} from "./voice-channel";

describe("saved presenter clips", () => {
  it("the same line always maps to the same clip, and a different line to a different one", async () => {
    const a = await clipKeyFor("Inflation was 3.2 per cent."),
      b = await clipKeyFor("Inflation was 3.2 per cent."),
      c = await clipKeyFor("Inflation was 3.3 per cent.");
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(isClipKey(a)).toBe(true);
  });
  it("the visitor's clip name matches the one the server saves under (server names the cleaned text)", async () => {
    const raw = "Published 2026-12-01, next release 2027-01-15.";
    expect(await clipKeyFor(raw)).toBe(await clipKey(clipText(raw)));
  });
  it("only real clip names are accepted", () => {
    expect(isClipKey("../secret")).toBe(false);
    expect(isClipKey("abc")).toBe(false);
    expect(isClipKey("A".repeat(64))).toBe(false);
  });
  it("recognises the audio type from the file itself", () => {
    expect(audioType(new TextEncoder().encode("RIFF....WAVE"))).toBe("audio/wav");
    expect(audioType(new Uint8Array([0xff, 0xfb, 0x90, 0]))).toBe("audio/mpeg");
  });
});

describe("page-wide sound switch", () => {
  const el = (): VoiceEl => ({
    src: "",
    muted: false,
    onended: null,
    onerror: null,
    pause() {},
    async play() {},
  });
  it("sound off plays silently, sound on is heard, and switching affects the clip already playing", async () => {
    const e = el();
    _setVoiceFactory(() => e);
    expect(voiceGateOpen()).toBe(true);
    setVoiceGate(false);
    expect(await playVoice(nextTurn(), "a", () => {})).toBe(true);
    expect(e.muted).toBe(true);
    setVoiceGate(true);
    expect(e.muted).toBe(false);
    setVoiceGate(false);
    expect(e.muted).toBe(true);
    _setVoiceFactory(() => el());
    expect(voiceGateOpen()).toBe(true);
  });
});
