import { describe, expect, it } from "vitest";
import { parseScotCrime } from "./scot-crime";

const HEAD =
  "GeographyCode,GeographyName,GeographyType,DateCode,Measurement,Units,Value,Crime Or Offence";
const csv = [
  HEAD,
  "S12000005,Clackmannanshire,Council Areas,2024/2025,Count,Crimes Or Offences Recorded,2000,All Crimes",
  "S12000005,Clackmannanshire,Council Areas,2025/2026,Count,Crimes Or Offences Recorded,2852,All Crimes",
  "S12000005,Clackmannanshire,Council Areas,2025/2026,Ratio,Crimes Or Offences Recorded,587,All Crimes",
  "S12000005,Clackmannanshire,Council Areas,2025/2026,Count,Crimes Or Offences Recorded,581,All Group 1: Non-sexual crimes of violence",
  "S12000005,Clackmannanshire,Council Areas,2025/2026,Count,Crimes Or Offences Recorded,9,Crimes: Group 3: Fraud",
  "S92000003,Scotland,Country,2025/2026,Count,Crimes Or Offences Recorded,300000,All Crimes",
  "S12000006,Dumfries and Galloway,Council Areas,2025/2026,Count,Crimes Or Offences Recorded,,All Crimes",
].join("\n");

describe("parseScotCrime", () => {
  it("keeps only the newest year's council counts for the requested groups", () => {
    const out = parseScotCrime(csv, ["All Crimes", "All Group 1: Non-sexual crimes of violence"]);
    expect(out?.period).toBe("2025/2026");
    expect(out?.rows).toEqual([
      { area: "S12000005", name: "Clackmannanshire", label: "All Crimes", count: 2852 },
      {
        area: "S12000005",
        name: "Clackmannanshire",
        label: "All Group 1: Non-sexual crimes of violence",
        count: 581,
      },
    ]);
  });
  it("never treats a blank cell as zero, the national total as a council, or a rate as a count", () => {
    const out = parseScotCrime(csv, ["All Crimes"]);
    expect(out?.rows.map((r) => r.count)).toEqual([2852]);
  });
  it("returns nothing when the publisher changes the table layout", () => {
    expect(parseScotCrime("Area,Year,Value\nS12000005,2025,1", ["All Crimes"])).toBeNull();
  });
});
