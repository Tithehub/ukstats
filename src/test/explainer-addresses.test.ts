import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXPLAINER_MOVED } from "@/lib/explainer-redirects";
import { explainerById } from "@/lib/explained";

describe("explainer addresses never break", () => {
  it("a moved figure goes to another figure's explainer, never to itself, a chain or the home page", () => {
    for (const [from, to] of Object.entries(EXPLAINER_MOVED)) {
      expect(to).not.toBe(from);
      expect(to).toMatch(/^uk-[a-z0-9-]+$/);
      expect(EXPLAINER_MOVED[to], `${from} → ${to} must not redirect again`).toBeUndefined();
      // Stays within the same subject.
      expect(to.split("-").slice(0, 3).join("-")).toBe(from.split("-").slice(0, 3).join("-"));
    }
  });
  it("every explainer address typed into the sitemap has a written explainer, so it opens even when figures are unavailable", () => {
    const ids = [
      ...readFileSync("src/routes/sitemap[.]xml.ts", "utf8").matchAll(
        /path: "\/explained\/([a-z0-9-]+)"/g,
      ),
    ].map((m) => m[1]!);
    expect(ids.length).toBeGreaterThan(5);
    for (const id of ids) expect(explainerById(id), id).not.toBeNull();
  });
  it("the explainer page falls back to the last recorded figure before giving up", () => {
    const src = readFileSync("src/routes/explained.$metricId.tsx", "utf8");
    expect(src.indexOf("getArchivedFigure")).toBeGreaterThan(-1);
    expect(src.indexOf("getArchivedFigure({")).toBeLessThan(
      src.indexOf("if (!old) throw notFound()"),
    );
  });
});
