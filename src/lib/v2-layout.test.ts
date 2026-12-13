import { describe, expect, it } from "vitest";
import { chooseLayout, fitFrame, parsePref } from "./v2-layout";

// The brief's device matrix: [width, height, expected frame].
const MATRIX: [number, number, "landscape" | "portrait"][] = [
  [320, 568, "portrait"], [360, 800, "portrait"], [375, 667, "portrait"], [390, 844, "portrait"], [393, 852, "portrait"], [414, 896, "portrait"], [430, 932, "portrait"], [480, 854, "portrait"],
  [667, 375, "landscape"], [844, 390, "landscape"], [932, 430, "landscape"],
  [768, 1024, "portrait"], [820, 1180, "portrait"], [1024, 1366, "portrait"],
  [1024, 768, "landscape"], [1180, 820, "landscape"], [1366, 1024, "landscape"],
  [1280, 720, "landscape"], [1366, 768, "landscape"], [1440, 900, "landscape"], [1920, 1080, "landscape"], [2560, 1440, "landscape"], [3840, 2160, "landscape"], [7680, 4320, "landscape"],
  [2560, 1080, "landscape"], [3440, 1440, "landscape"], [5120, 1440, "landscape"],
  [1080, 1920, "portrait"], [2160, 3840, "portrait"],
  // Split screen and folding: the window decides, not the device. A tablet split into a tall half gets portrait.
  [507, 1024, "portrait"], [683, 1024, "portrait"], [884, 1104, "portrait"], [1768, 2208, "portrait"], [2208, 1768, "landscape"],
];

describe("home page picks the approved frame from the window", () => {
  it.each(MATRIX)("%i × %i shows the %s broadcast", (w, h, want) => { expect(chooseLayout(w, h)).toBe(want); });
  it("a square window keeps the landscape broadcast", () => { expect(chooseLayout(900, 900)).toBe("landscape"); });
  it("the whole frame always fits: never stretched, never cropped", () => {
    for (const [w, h] of MATRIX) {
      const f = fitFrame(w, h, chooseLayout(w, h));
      expect(f.width).toBeLessThanOrEqual(w + 1e-6); expect(f.height).toBeLessThanOrEqual(h + 1e-6);
      expect(f.width / f.height).toBeCloseTo(chooseLayout(w, h) === "landscape" ? 16 / 9 : 9 / 16, 6);
      // As large as the window allows: it touches the window on at least one axis.
      expect(Math.max(f.width / w, f.height / h)).toBeCloseTo(1, 6);
    }
  });
  it("upright phones get a full-height frame instead of a small strip", () => {
    expect(fitFrame(390, 844, "portrait").cover).toBeGreaterThan(0.8);
    expect(fitFrame(390, 844, "landscape").cover).toBeLessThan(0.3);
  });
  it("a manual choice overrides automatic, and anything else means automatic", () => {
    expect(chooseLayout(390, 844, "landscape")).toBe("landscape");
    expect(chooseLayout(1920, 1080, "portrait")).toBe("portrait");
    expect(parsePref("portrait")).toBe("portrait"); expect(parsePref("sideways")).toBe("auto"); expect(parsePref(null)).toBe("auto");
  });
});
