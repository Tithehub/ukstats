import { describe, expect, it } from "vitest";
import { PRIZE_END, prizeClosed, prizeDaysLeft, prizeLeader, prizeOpen, londonDay } from "./christmas-prize";

describe("Big Christmas Present Prize", () => {
  it("runs to the end of 25 December", () => {
    expect(PRIZE_END).toBe("2026-12-25");
    expect(prizeOpen("2026-12-25")).toBe(true);
    expect(prizeOpen("2026-12-26")).toBe(false);
    expect(prizeClosed("2026-12-26")).toBe(true);
    expect(prizeClosed("2026-12-25")).toBe(false);
  });
  it("uses the London date, so 25 December lasts until London midnight", () => {
    expect(londonDay(new Date("2026-12-25T23:59:00Z"))).toBe("2026-12-25");
    expect(londonDay(new Date("2026-12-26T00:00:30Z"))).toBe("2026-12-26");
  });
  it("counts the days left including today", () => {
    expect(prizeDaysLeft("2026-12-25")).toBe(1);
    expect(prizeDaysLeft("2026-12-01")).toBe(25);
    expect(prizeDaysLeft("2026-12-26")).toBe(0);
  });
  it("the top score wins", () => {
    expect(prizeLeader([{ user_id: "a", score: 900, day: "2026-12-01" }, { user_id: "b", score: 1200, day: "2026-12-10" }])?.user_id).toBe("b");
  });
  it("a tie goes to the score set on the earlier day", () => {
    expect(prizeLeader([{ user_id: "late", score: 1200, day: "2026-12-10" }, { user_id: "early", score: 1200, day: "2026-12-03" }])?.user_id).toBe("early");
  });
  it("ignores scores after 25 December and scores from the earlier levels", () => {
    const rows = [{ user_id: "after", score: 9000, day: "2026-12-26" }, { user_id: "old", score: 8000, day: "2026-12-01", difficulty: "hard" }, { user_id: "ok", score: 500, day: "2026-12-24", difficulty: "journey" }];
    expect(prizeLeader(rows)?.user_id).toBe("ok");
    expect(prizeLeader([])).toBeNull();
  });
});
