import { describe, expect, it } from "vitest";
import {
  clampView,
  FOV_MAX,
  FOV_MIN,
  PITCH_MAX,
  projectDir,
  rectsOverlap,
  shortestTurn,
  startView,
  zoomFov,
} from "./panorama";

describe("360° photograph geometry", () => {
  const view = startView(false);
  it("puts the place being looked at in the middle of the screen", () => {
    const p = projectDir(view.yaw, view.pitch, view, 16 / 9);
    expect(p?.[0]).toBeCloseTo(0.5, 6);
    expect(p?.[1]).toBeCloseTo(0.5, 6);
  });
  it("places things to the right and above where they really are", () => {
    const p = projectDir(view.yaw + 20, view.pitch + 10, view, 16 / 9);
    expect(p?.[0]).toBeGreaterThan(0.5);
    expect(p?.[1]).toBeLessThan(0.5);
  });
  it("hides a place that is behind the visitor", () => {
    expect(projectDir(view.yaw + 180, 0, view, 16 / 9)).toBeNull();
  });
  it("turns the short way and keeps the view within its limits", () => {
    expect(shortestTurn(170, -170)).toBe(20);
    expect(shortestTurn(-170, 170)).toBe(-20);
    expect(clampView({ yaw: 190, pitch: 200, fov: 500 })).toEqual({
      yaw: -170,
      pitch: PITCH_MAX,
      fov: FOV_MAX,
    });
  });
  it("zooms a little per notch and never past the limits", () => {
    const one = zoomFov(60, 100);
    expect(one).toBeGreaterThan(60);
    expect(one).toBeLessThan(70);
    expect(zoomFov(60, 99999)).toBe(zoomFov(60, 120));
    expect(zoomFov(FOV_MIN, -120)).toBe(FOV_MIN);
  });
  it("detects marker collisions only when screen areas really overlap", () => {
    const marker = { left: 100, top: 100, right: 180, bottom: 144 };
    expect(rectsOverlap(marker, { left: 150, top: 120, right: 300, bottom: 200 })).toBe(true);
    expect(rectsOverlap(marker, { left: 180, top: 100, right: 300, bottom: 200 })).toBe(false);
    expect(rectsOverlap(marker, { left: 100, top: 144, right: 180, bottom: 200 })).toBe(false);
  });
});
