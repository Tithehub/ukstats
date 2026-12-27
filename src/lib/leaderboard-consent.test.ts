import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { consentUpdate } from "./profile";
import { isBoard } from "./arcade.functions";

describe("leaderboard opt-in", () => {
  const now = new Date("2026-11-30T02:00:00Z");
  it("records the date when a player agrees to appear", () => {
    expect(consentUpdate(true, now)).toEqual({
      show_on_leaderboards: true,
      leaderboard_consent_at: "2026-11-30T02:00:00.000Z",
    });
  });
  it("hides the player and clears the date when they opt out", () => {
    expect(consentUpdate(false, now)).toEqual({
      show_on_leaderboards: false,
      leaderboard_consent_at: null,
    });
  });
  it("shows the current board and the earlier saved ones, nothing else", () => {
    expect(["journey", "easy", "normal", "hard"].every(isBoard)).toBe(true);
    expect(isBoard("anything")).toBe(false);
  });
  it("no browser code reads the boards directly", () => {
    const walk = (d: string): string[] =>
      readdirSync(d, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`],
      );
    const direct = [...walk("src/components"), ...walk("src/routes")].filter(
      (f) =>
        /\.tsx?$/.test(f) && /rpc\(\s*"(game|arcade)_leaderboard"/.test(readFileSync(f, "utf8")),
    );
    expect(direct).toEqual([]);
  });
});
