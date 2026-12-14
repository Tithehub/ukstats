import { describe, expect, it } from "vitest";
import { playlist, tuneSixteenths, JINGLE_BELLS, RULE_BRITANNIA } from "./game-music";

describe("game theme tunes", () => {
  it("Christmas edition rotates Rule, Britannia! then Jingle Bells; the normal game keeps Rule, Britannia! only", () => {
    expect(playlist(true).map((t) => t.name)).toEqual(["Rule, Britannia!", "Jingle Bells"]);
    expect(playlist(false).map((t) => t.name)).toEqual(["Rule, Britannia!"]);
  });
  it("melody and bass of each tune are the same length, so they stay in step", () => {
    for (const t of [RULE_BRITANNIA, JINGLE_BELLS])
      expect(tuneSixteenths(t.lead)).toBe(tuneSixteenths(t.bass));
    expect(tuneSixteenths(JINGLE_BELLS.lead)).toBe(32 * 16);
  });
});
