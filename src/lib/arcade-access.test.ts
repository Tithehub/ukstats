import { describe, expect, it } from "vitest";
import { canSubmitArcadeRun, guestArcadeRun } from "./arcade-access";

describe("account-optional Aim High play", () => {
  it("provides a playable guest run without an account, preserving the edition", () => {
    expect(guestArcadeRun(123, true)).toEqual({
      runId: "guest-123",
      seed: 123,
      festive: true,
      guest: true,
    });
  });
  it("never submits a guest run even if the player later signs in", () => {
    expect(canSubmitArcadeRun(true, guestArcadeRun(123, false))).toBe(false);
  });
  it("keeps verified leaderboard submission signed-in and server-issued only", () => {
    const run = { runId: "server-issued", seed: 123, festive: false };
    expect(canSubmitArcadeRun(false, run)).toBe(false);
    expect(canSubmitArcadeRun(true, null)).toBe(false);
    expect(canSubmitArcadeRun(true, run)).toBe(true);
  });
});
