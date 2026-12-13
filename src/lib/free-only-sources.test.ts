import { describe, expect, it } from "vitest";
import { isFreeOnly, paidSafe } from "./free-only-sources";

describe("weather stays on the free pages only", () => {
  const temp = { id: "uk-temp-today", sourceUrl: "https://open-meteo.com/" };
  const archive = { id: "de-temp-30d", sourceUrl: "https://archive-api.open-meteo.com/v1/archive" };
  const cpi = { id: "uk-cpi", sourceUrl: "https://www.ons.gov.uk/economy/inflationandpriceindices" };
  const metOffice = { id: "uk-metoffice-warnings", sourceUrl: "https://www.metoffice.gov.uk/weather/warnings-and-advice" };

  it("leaves the weather-model figures out of paid products", () => {
    expect(paidSafe([temp, archive, cpi, metOffice]).map((m) => m.id)).toEqual(["uk-cpi", "uk-metoffice-warnings"]);
  });
  it("does not catch look-alike or missing addresses", () => {
    expect(isFreeOnly({ sourceUrl: "https://not-open-meteo.com.example.org/" })).toBe(false);
    expect(isFreeOnly({ sourceUrl: null })).toBe(false);
    expect(isFreeOnly({ sourceUrl: "not a link" })).toBe(false);
  });
});
