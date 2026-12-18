import { describe, expect, it } from "vitest";
import { embedCode, EXAMPLE_WIDGETS } from "./embed-widgets";

describe("free widgets", () => {
  it("offers inflation, unemployment and average house price", () => {
    expect(EXAMPLE_WIDGETS.map((w) => w.name)).toEqual([
      "Inflation",
      "Unemployment",
      "Average house price",
    ]);
  });
  it("every embed code carries the live widget and a link back to UKStats", () => {
    for (const w of EXAMPLE_WIDGETS) {
      const code = embedCode(w.id, w.name);
      expect(code).toContain(`src="https://ukstats.co.uk/embed/${w.id}"`);
      expect(code).toContain(`<a href="https://ukstats.co.uk/explained/${w.id}">UKStats</a>`);
    }
  });
});
