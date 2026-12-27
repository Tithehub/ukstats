import { describe, expect, it } from "vitest";
import { scoreSharePath, scoreShareText, xScoreShareText } from "./lowes-share";

const run = { score: 692, won: false, stage: "Birmingham", festive: true };

describe("Aim High score sharing", () => {
  it("X post uses the owner's wording in the Christmas edition", () => {
    expect(
      xScoreShareText({ score: 2836, won: false, stage: "Milton Keynes", festive: true }),
    ).toBe(
      "I scored 2836 in Aim High, Vote Lowe on Christmas Edition on UKStats — reached Milton Keynes. Can you beat me? Tag a friend who should try 👇",
    );
  });
  it("X post drops the Christmas wording in the normal game", () => {
    expect(xScoreShareText({ ...run, festive: false })).toBe(
      "I scored 692 in Aim High, Vote Lowe on UKStats — reached Birmingham. Can you beat me? Tag a friend who should try 👇",
    );
  });
  it("Christmas shares use their own link so X shows the Christmas thumbnail", () => {
    expect(scoreSharePath(true)).toBe("/games/aim-high-vote-lowe?edition=christmas");
    expect(scoreSharePath(false)).toBe("/games/aim-high-vote-lowe");
  });
  it("other networks keep the plain wording", () =>
    expect(scoreShareText(run)).toBe(
      "I scored 692 in Aim High, Vote Lowe on UKStats — reached Birmingham. Can you beat me?",
    ));
});
