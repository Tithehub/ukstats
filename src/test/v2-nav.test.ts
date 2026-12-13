import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { V2_NAV } from "@/lib/v2-nav";
import { CATEGORIES } from "@/lib/uk-stats";

const tree = readFileSync("src/routeTree.gen.ts", "utf8");

describe("V2 menu", () => {
  it("only links pages that exist", () => {
    for (const g of V2_NAV) for (const i of g.items) expect(tree.includes(`'${i.to}'`), `${g.name} → ${i.label} (${i.to})`).toBe(true);
  });
  it("has no empty section and only real register categories", () => {
    for (const g of V2_NAV) {
      expect(g.items.length).toBeGreaterThan(0);
      for (const i of g.items) if (i.category) expect(CATEGORIES).toContain(i.category);
    }
  });
});
