import { describe, expect, it } from "vitest";
import { scoreSharePath, scoreShareText, xScoreShareText } from "./lowes-share";

const run = { score: 692, won: false, stage: "Birmingham", festive: true };

describe("Aim High score sharing", () => {
  it("X post asks fans to tag a mate and beat the score", () => {
    const t = xScoreShareText(run);
    expect(t).toContain("I scored 692");
    expect(t).toContain("Tag a mate");
    expect(t).toContain("#BeatMyScore");
  });
  it("offers the shout-out and sponsor-slot prize only in the Christmas edition", () => {
    expect(xScoreShareText(run)).toContain("shout-out from @ukstatsglobal");
    expect(xScoreShareText(run)).toContain("UKStats Christmas sponsor slot");
    const normal = xScoreShareText({ ...run, festive: false });
    expect(normal).not.toContain("shout-out");
    expect(normal).not.toContain("sponsor");
    expect(normal).not.toContain("Christmas");
    expect(normal).toContain("Tag a mate");
  });
  it("fits in one X post alongside the link (23 characters)", () => {
    const longest = xScoreShareText({ score: 99999, won: true, stage: "Manchester", festive: true });
    expect([...longest].length + 1 + 23).toBeLessThanOrEqual(280);
  });
  it("Christmas shares use their own link so X shows the Christmas thumbnail", () => {
    expect(scoreSharePath(true)).toBe("/games/aim-high-vote-lowe?edition=christmas");
    expect(scoreSharePath(false)).toBe("/games/aim-high-vote-lowe");
  });
  it("other networks keep the plain wording", () => expect(scoreShareText(run)).toBe("I scored 692 in Aim High, Vote Lowe on UKStats — reached Birmingham. Can you beat me?"));
});
