import { describe, expect, it } from "vitest";
import { parseRbaCashRate } from "./national";

const csv = [
  "\uFEFFF1 INTEREST RATES AND YIELDS – MONEY MARKET",
  "Title,Cash Rate Target,Change in the Cash Rate Target,Interbank Overnight Cash Rate",
  "Units,Per cent,Per cent,Per cent",
  "Series ID,FIRMMCRTD,FIRMMCCRT,FIRMMCRID",
  "02-Dec-2026,4.85,,4.85",
  "03-Dec-2026,4.85,,4.85",
  "04-Dec-2026,,,",
].join("\r\n");

describe("parseRbaCashRate", () => {
  it("reads the published target by date and skips days with no figure", () => {
    expect(parseRbaCashRate(csv)).toEqual([
      { time: "2026-12-02", value: 4.85 },
      { time: "2026-12-03", value: 4.85 },
    ]);
  });
  it("returns nothing if the target column is missing", () => {
    expect(parseRbaCashRate("Title,Interbank Overnight Cash Rate\n03-Dec-2026,4.85")).toEqual([]);
  });
});
