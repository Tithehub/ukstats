import { describe, expect, it } from "vitest";
import { chooseLayout, fitFrame, layoutFor, parseView, PRE_FIT_SCRIPT } from "./v2-layout";

const MATRIX: [number, number, "landscape" | "portrait"][] = [
  [320, 568, "portrait"],
  [360, 800, "portrait"],
  [375, 667, "portrait"],
  [390, 844, "portrait"],
  [393, 852, "portrait"],
  [414, 896, "portrait"],
  [430, 932, "portrait"],
  [480, 854, "portrait"],
  [667, 375, "landscape"],
  [844, 390, "landscape"],
  [932, 430, "landscape"],
  [768, 1024, "landscape"],
  [820, 1180, "landscape"],
  [1024, 1366, "landscape"], // tablets held upright stay wide: upright is for phones only
  [1024, 768, "landscape"],
  [1180, 820, "landscape"],
  [1366, 1024, "landscape"],
  [1280, 720, "landscape"],
  [1366, 768, "landscape"],
  [1440, 900, "landscape"],
  [1920, 1080, "landscape"],
  [2560, 1440, "landscape"],
  [3840, 2160, "landscape"],
  [7680, 4320, "landscape"],
  [2560, 1080, "landscape"],
  [3440, 1440, "landscape"],
  [5120, 1440, "landscape"],
  [1080, 1920, "landscape"],
  [2160, 3840, "landscape"], // upright monitors and signage are not phones
  // Split screen and folding: the window decides, not the device.
  [507, 1024, "portrait"],
  [767, 1024, "portrait"],
  [1768, 2208, "landscape"],
  [2208, 1768, "landscape"],
];

describe("home page picks the frame from the window", () => {
  it.each(MATRIX)("%i × %i shows the %s frame", (w, h, want) => {
    expect(chooseLayout(w, h)).toBe(want);
  });
  it("a square or nearly square window keeps the landscape broadcast", () => {
    expect(chooseLayout(900, 900)).toBe("landscape");
    expect(chooseLayout(743, 771)).toBe("landscape");
    expect(chooseLayout(1000, 1150)).toBe("landscape");
  });
  it("the whole frame always fits, as large as the window allows: never stretched, never cropped", () => {
    for (const [w, h, l] of MATRIX) {
      const f = fitFrame(w, h, l);
      expect(f.width).toBeLessThanOrEqual(w + 1e-6);
      expect(f.height).toBeLessThanOrEqual(h + 1e-6);
      expect(f.width / f.height).toBeCloseTo(l === "landscape" ? 16 / 9 : 9 / 16, 6);
      expect(Math.max(f.width / w, f.height / h)).toBeCloseTo(1, 6);
    }
  });
  it("upright phones get a full-height frame instead of a small strip", () => {
    expect(fitFrame(390, 844, "portrait").cover).toBeGreaterThan(0.8);
    expect(fitFrame(390, 844, "landscape").cover).toBeLessThan(0.3);
  });
});

describe("a screen can choose its own frame with ?view=", () => {
  it("upright signage and tablets on a stand can ask for the upright frame; a phone can ask for the wide one", () => {
    expect(layoutFor(1080, 1920, "upright")).toBe("portrait");
    expect(layoutFor(768, 1024, "upright")).toBe("portrait");
    expect(layoutFor(390, 844, "wide")).toBe("landscape");
  });
  it("with no choice the window decides, and anything else in the address is ignored", () => {
    expect(layoutFor(390, 844)).toBe("portrait");
    expect(layoutFor(1080, 1920)).toBe("landscape");
    expect(parseView("upright")).toBe("upright");
    expect(parseView("wide")).toBe("wide");
    for (const v of ["portrait", "", null, 1, undefined]) expect(parseView(v)).toBeUndefined();
  });
  it("the arrival-time fit uses the same phone rule and frame size as the page", () => {
    expect(PRE_FIT_SCRIPT).toContain("innerWidth<768&&innerHeight>innerWidth*1.2");
    expect(PRE_FIT_SCRIPT).toContain("innerWidth/1920,innerHeight/1080");
    expect(() => new Function(PRE_FIT_SCRIPT)).not.toThrow();
  });
});
