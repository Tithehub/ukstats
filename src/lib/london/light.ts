import type { SceneWeather } from "./weather";

const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
type RGB = [number, number, number];
const mix3 = (a: RGB, b: RGB, t: number): RGB => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

export interface Lighting {
  /** 0 = full day, 1 = full night: drives windows, lamps and headlights. */
  night: number;
  sun: number;
  sunColor: RGB;
  moon: number;
  zenith: RGB;
  horizon: RGB;
  /** Fill light from the sky. */
  sky: number;
  fogColor: RGB;
  /** Fog density per metre. */
  fogDensity: number;
  exposure: number;
}

const DAY_Z: RGB = [0.16, 0.36, 0.72];
const DAY_H: RGB = [0.62, 0.76, 0.9];
const DUSK_Z: RGB = [0.1, 0.16, 0.36];
const DUSK_H: RGB = [0.98, 0.52, 0.26];
const NIGHT_Z: RGB = [0.008, 0.014, 0.036];
const NIGHT_H: RGB = [0.05, 0.055, 0.085];
const GREY: RGB = [0.56, 0.59, 0.63];

/** Light for a sun height (degrees) under the given weather. Linear colour values. */
export function lightingFor(altDeg: number, w: SceneWeather, moonLit = 0.5): Lighting {
  const day = sm(-5, 9, altDeg);
  const dusk = sm(-9, -1, altDeg) * (1 - sm(3, 14, altDeg));
  const night = 1 - sm(-7, 2, altDeg);
  let zenith = mix3(mix3(NIGHT_Z, DUSK_Z, sm(-12, -3, altDeg)), DAY_Z, day);
  let horizon = mix3(mix3(NIGHT_H, DUSK_H, dusk), DAY_H, sm(1, 12, altDeg));
  const cover = w.cloud * w.cloud;
  const lum = mix(0.05, 1, sm(-8, 6, altDeg));
  const grey: RGB = [GREY[0] * lum, GREY[1] * lum, GREY[2] * lum];
  zenith = mix3(zenith, grey, cover * 0.85);
  horizon = mix3(horizon, [grey[0] * 1.1, grey[1] * 1.1, grey[2] * 1.1], cover * 0.8);
  const warm = 1 - sm(2, 22, altDeg);
  const sunColor: RGB = [1, mix(0.95, 0.58, warm), mix(0.88, 0.3, warm)];
  const direct = sm(-1.5, 8, altDeg) * (1 - cover * 0.88);
  const fogDensity =
    mix(0.00006, 0.0032, Math.pow(w.fog, 1.3)) + w.rain * 0.00025 + w.snow * 0.0004;
  return {
    night,
    sun: direct * mix(3.0, 3.6, sm(8, 40, altDeg)),
    sunColor,
    moon: night * (0.08 + 0.22 * moonLit) * (1 - cover * 0.7),
    zenith,
    horizon,
    sky: mix(0.1, 1, sm(-8, 8, altDeg)) * mix(1, 0.72, cover),
    fogColor: mix3(horizon, zenith, 0.25),
    fogDensity,
    exposure: mix(0.95, 1.0, day) * mix(1, 0.94, cover),
  };
}
