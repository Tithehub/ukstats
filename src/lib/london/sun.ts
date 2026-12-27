import { ORIGIN } from "./geo";

export type DayPhase =
  | "night"
  | "dawn"
  | "sunrise"
  | "morning"
  | "midday"
  | "afternoon"
  | "golden hour"
  | "sunset"
  | "blue hour";

export const PHASES: readonly DayPhase[] = [
  "dawn",
  "sunrise",
  "morning",
  "midday",
  "afternoon",
  "golden hour",
  "sunset",
  "blue hour",
  "night",
];

const DEG = Math.PI / 180;

// Standard low-precision solar and lunar position formulas (Astronomical Almanac / Meeus), good to a fraction of a degree.
const RAD = Math.PI / 180;
const OBLIQ = RAD * 23.4397;
const days = (d: Date) => d.getTime() / 86_400_000 - 10957.5; // days since J2000
const ra = (l: number, b: number) =>
  Math.atan2(Math.sin(l) * Math.cos(OBLIQ) - Math.tan(b) * Math.sin(OBLIQ), Math.cos(l));
const dec = (l: number, b: number) =>
  Math.asin(Math.sin(b) * Math.cos(OBLIQ) + Math.cos(b) * Math.sin(OBLIQ) * Math.sin(l));
function sunCoords(d: number) {
  const M = RAD * (357.5291 + 0.98560028 * d);
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + RAD * 102.9372 + Math.PI;
  return { dec: dec(L, 0), ra: ra(L, 0), M };
}
function moonCoords(d: number) {
  const L = RAD * (218.316 + 13.176396 * d);
  const M = RAD * (134.963 + 13.064993 * d);
  const F = RAD * (93.272 + 13.22935 * d);
  const l = L + RAD * 6.289 * Math.sin(M);
  const b = RAD * 5.128 * Math.sin(F);
  return { ra: ra(l, b), dec: dec(l, b), dist: 385001 - 20905 * Math.cos(M) };
}
/** Altitude and compass bearing (radians) of a body with the given right ascension and declination. */
function horizontal(d: number, c: { ra: number; dec: number }) {
  const phi = RAD * ORIGIN.lat;
  const H = RAD * (280.16 + 360.9856235 * d) + RAD * ORIGIN.lon - c.ra;
  const altitude = Math.asin(
    Math.sin(phi) * Math.sin(c.dec) + Math.cos(phi) * Math.cos(c.dec) * Math.cos(H),
  );
  const azimuth = Math.atan2(
    Math.sin(H),
    Math.cos(H) * Math.sin(phi) - Math.tan(c.dec) * Math.cos(phi),
  ); // from south, westward
  return { altitude, bearing: azimuth + Math.PI, H };
}

/** Phase of the London day from the sun's height (degrees), whether it is still rising, and hours from solar noon. */
export function phaseFor(altDeg: number, rising: boolean, hoursFromNoon: number): DayPhase {
  if (altDeg < -12) return "night";
  if (altDeg < -4) return rising ? "dawn" : "blue hour";
  if (altDeg < 1.5) return rising ? "sunrise" : "sunset";
  if (altDeg < 8) return rising ? "morning" : "golden hour";
  if (Math.abs(hoursFromNoon) < 1.5) return "midday";
  return rising ? "morning" : "afternoon";
}

/** Unit vector pointing at a body `altitude` radians high on compass `bearing` radians, in scene axes. */
export function skyVector(altitude: number, bearing: number): [number, number, number] {
  const c = Math.cos(altitude);
  return [Math.sin(bearing) * c, Math.sin(altitude), -Math.cos(bearing) * c];
}

export interface SunState {
  altDeg: number;
  /** Compass bearing in degrees, 0 = north, 90 = east. */
  bearingDeg: number;
  dir: [number, number, number];
  phase: DayPhase;
  moonDir: [number, number, number];
  moonAltDeg: number;
  /** 0 = new moon, 1 = full. */
  moonLit: number;
}

export function sunAt(date: Date): SunState {
  const d = days(date);
  const sc = sunCoords(d);
  const p = horizontal(d, sc);
  // hour angle is zero at solar noon: 15 degrees an hour
  const hours = (((((p.H / RAD + 180) % 360) + 360) % 360) - 180) / 15;
  const mc = moonCoords(d);
  const m = horizontal(d, mc);
  const phi = Math.acos(
    Math.sin(sc.dec) * Math.sin(mc.dec) +
      Math.cos(sc.dec) * Math.cos(mc.dec) * Math.cos(sc.ra - mc.ra),
  );
  const altDeg = p.altitude / DEG;
  return {
    altDeg,
    bearingDeg: (((p.bearing / DEG) % 360) + 360) % 360,
    dir: skyVector(p.altitude, p.bearing),
    phase: phaseFor(altDeg, hours < 0, hours),
    moonDir: skyVector(m.altitude, m.bearing),
    moonAltDeg: m.altitude / DEG,
    moonLit: (1 - Math.cos(phi)) / 2,
  };
}

/** A real instant on today's London date at which the sun is in the wanted phase — used only by the labelled preview. */
export function instantForPhase(phase: DayPhase, today: Date): Date {
  const start = new Date(today);
  start.setUTCHours(0, 0, 0, 0);
  let best = start;
  for (let m = 0; m < 24 * 60; m += 5) {
    const d = new Date(start.getTime() + m * 60_000);
    if (sunAt(d).phase === phase) {
      best = d;
      // sit a little way into the phase rather than on its first minute
      const later = new Date(d.getTime() + 15 * 60_000);
      return sunAt(later).phase === phase ? later : d;
    }
  }
  return best;
}

const TIME = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const PARTS = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
  hour12: false,
  timeZoneName: "short",
});

/** London wall-clock time (GMT or BST decided by the zone database, never by the visitor's device zone). */
export function londonClock(date: Date): {
  text: string;
  h: number;
  m: number;
  s: number;
  zone: string;
} {
  const parts = PARTS.formatToParts(date);
  const n = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const zone = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  return { text: TIME.format(date), h: n("hour") % 24, m: n("minute"), s: n("second"), zone };
}
