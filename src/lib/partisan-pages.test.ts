import { describe, expect, it } from "vitest";
import { isPartisanPage } from "./partisan-pages";

describe("sponsors stay off openly partisan pages", () => {
  it("the dedication page and the parody game carry no sponsors", () => {
    for (const p of ["/restore-britain", "/restore-britain/", "/games/aim-high-vote-lowe", "/games/lowes-mission"]) expect(isPartisanPage(p)).toBe(true);
  });
  it("political statistics and ordinary pages keep them", () => {
    for (const p of ["/", "/home", "/parties", "/polling", "/governments", "/games", "/games/daily", "/restore-britain-news", "/register"]) expect(isPartisanPage(p)).toBe(false);
  });
});
