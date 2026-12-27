import { describe, expect, it } from "vitest";
import { toLocal } from "./geo";
import { instantForPhase, londonClock, phaseFor, sunAt } from "./sun";
import { HELD_MAX_MS, kindFor, parseMet, replyFor, sceneFor, type LondonWeather } from "./weather";
import { pickQuality, stepDown, tooSlow } from "./quality";
import { clampOrbit, LIMITS, verticalFov, VIEWS } from "./views";
import { LANDMARKS, statLines, STRIP_CHOICES } from "./markers";
import { cleanSettings, DEFAULT_SETTINGS } from "./settings";
import { lightingFor } from "./light";
import { NEUTRAL_WEATHER } from "./weather";
import type { Metric } from "@/lib/uk-stats";

describe("London sun and clock", () => {
  it("names the phase from the sun's height and direction of travel", () => {
    expect(phaseFor(-20, true, -6)).toBe("night");
    expect(phaseFor(-8, true, -5)).toBe("dawn");
    expect(phaseFor(-8, false, 5)).toBe("blue hour");
    expect(phaseFor(0, true, -4)).toBe("sunrise");
    expect(phaseFor(0, false, 4)).toBe("sunset");
    expect(phaseFor(5, false, 3)).toBe("golden hour");
    expect(phaseFor(30, true, -3)).toBe("morning");
    expect(phaseFor(55, true, -0.5)).toBe("midday");
    expect(phaseFor(30, false, 3)).toBe("afternoon");
  });
  it("puts the midsummer noon sun high in the south and midwinter midnight in darkness", () => {
    const noon = sunAt(new Date("2026-06-21T12:00:00Z"));
    expect(noon.altDeg).toBeGreaterThan(58);
    expect(noon.bearingDeg).toBeGreaterThan(160);
    expect(noon.bearingDeg).toBeLessThan(200);
    expect(noon.dir[2]).toBeGreaterThan(0); // south is +z
    expect(sunAt(new Date("2026-12-21T00:00:00Z")).phase).toBe("night");
  });
  it("uses GMT in winter and BST in summer whatever zone the device is in", () => {
    expect(londonClock(new Date("2026-12-17T22:13:00Z"))).toMatchObject({
      text: "22:13",
      h: 22,
      m: 13,
      zone: "GMT",
    });
    expect(londonClock(new Date("2026-07-01T22:13:00Z"))).toMatchObject({
      text: "23:13",
      h: 23,
      zone: "BST",
    });
  });
  it("finds a real instant for each preview phase", () => {
    const d = instantForPhase("sunset", new Date("2026-12-17T12:00:00Z"));
    expect(sunAt(d).phase).toBe("sunset");
  });
});

describe("London weather", () => {
  const reply = (symbol: string, extra: Record<string, number> = {}) => ({
    properties: {
      timeseries: [
        {
          time: "2026-12-17T21:00:00Z",
          data: {
            instant: {
              details: {
                air_temperature: 8.5,
                wind_speed: 5.9,
                wind_from_direction: 166,
                cloud_area_fraction: 68,
                fog_area_fraction: 0,
                ...extra,
              },
            },
            next_1_hours: {
              summary: { symbol_code: symbol },
              details: { precipitation_amount: 0.4 },
            },
          },
        },
      ],
    },
  });
  const now = new Date("2026-12-17T21:40:00Z");
  it("reads the step covering now, as published", () => {
    const w = parseMet(reply("lightrain"), now);
    expect(w).toMatchObject({
      tempC: 8.5,
      windMs: 5.9,
      cloud: 0.68,
      kind: "light-rain",
      precipMm: 0.4,
      at: "2026-12-17T21:00:00Z",
    });
  });
  it("gives nothing rather than a guess for an empty, temperature-less or out-of-date reply", () => {
    expect(parseMet({}, now)).toBeNull();
    expect(
      parseMet(
        {
          properties: {
            timeseries: [{ time: "2026-12-17T21:00:00Z", data: { instant: { details: {} } } }],
          },
        },
        now,
      ),
    ).toBeNull();
    expect(parseMet(reply("cloudy"), new Date("2026-12-18T09:00:00Z"))).toBeNull();
  });
  it("maps the provider's symbols to scene conditions", () => {
    expect(kindFor("clearsky_night", 0, 0)).toBe("clear");
    expect(kindFor("partlycloudy_day", 0.5, 0)).toBe("partly");
    expect(kindFor("cloudy", 1, 0)).toBe("overcast");
    expect(kindFor("heavyrainshowers_day", 1, 0)).toBe("heavy-rain");
    expect(kindFor("lightsnow", 1, 0)).toBe("snow");
    expect(kindFor("fog", 1, 1)).toBe("fog");
    const heavy = sceneFor({
      kind: "heavy-rain",
      cloud: 0.6,
      fog: 0,
      windMs: 30,
      windFromDeg: 200,
    });
    expect(heavy).toMatchObject({ rain: 1, wet: 1, wind: 1 });
    expect(heavy.cloud).toBeGreaterThanOrEqual(0.9);
    expect(sceneFor({ kind: "clear", cloud: 0, fog: 0, windMs: 0, windFromDeg: 0 })).toMatchObject({
      rain: 0,
      snow: 0,
      wet: 0,
      fog: 0,
    });
  });
  it("keeps the last reading for a while when the provider fails, then shows none", () => {
    const last = { fetchedAt: "2026-12-17T21:00:00Z" } as LondonWeather;
    expect(replyFor(null, last, new Date("2026-12-17T22:00:00Z")).state).toBe("held");
    expect(replyFor(null, last, new Date(Date.parse(last.fetchedAt) + HELD_MAX_MS + 1)).state).toBe(
      "unavailable",
    );
    expect(replyFor(null, null, now)).toEqual({ state: "unavailable", weather: null });
  });
});

describe("London quality, camera and settings", () => {
  const dev = {
    webgl2: true,
    software: false,
    cores: 8,
    memory: 8,
    mobile: false,
    saveData: false,
  };
  it("chooses the still picture whenever 3D is absent, emulated or the device is weak", () => {
    expect(pickQuality({ ...dev, webgl2: false })).toBe("lite");
    expect(pickQuality({ ...dev, software: true })).toBe("lite");
    expect(pickQuality({ ...dev, memory: 2 })).toBe("lite");
    expect(pickQuality(dev)).toBe("ultra");
    expect(pickQuality({ ...dev, cores: 4 })).toBe("high");
    expect(pickQuality({ ...dev, mobile: true, cores: 6, memory: 6 })).toBe("balanced");
    expect(pickQuality({ ...dev, mobile: true, cores: 4 })).toBe("lite");
  });
  it("steps down one level at a time and only for sustained slowness", () => {
    expect(stepDown("ultra")).toBe("high");
    expect(stepDown("lite")).toBe("lite");
    expect(tooSlow(Array(30).fill(100))).toBe(false);
    expect(tooSlow(Array(90).fill(60))).toBe(true);
    expect(tooSlow(Array(90).fill(17))).toBe(false);
  });
  it("fences the camera in and widens the view on upright screens", () => {
    expect(clampOrbit(9, 9, 9)).toEqual([LIMITS.yaw, LIMITS.pitchUp, LIMITS.zoomOut]);
    expect(clampOrbit(-9, -9, 0)).toEqual([-LIMITS.yaw, -LIMITS.pitchDown, LIMITS.zoomIn]);
    expect(verticalFov(74, 16 / 9)).toBeLessThan(verticalFov(74, 9 / 16));
    expect(verticalFov(74, 0.4)).toBeLessThanOrEqual(78);
    for (const v of VIEWS) expect(v.pos[1]).toBeGreaterThan(LIMITS.minHeight);
  });
  it("places Elizabeth Tower west of the bridge and the Eye to the north-east", () => {
    const [bx, bz] = toLocal(51.5007, -0.12457);
    expect(bx).toBeLessThan(-150);
    expect(Math.abs(bz)).toBeLessThan(40);
    const [ex, ez] = toLocal(51.50332, -0.1196);
    expect(ex).toBeGreaterThan(100);
    expect(ez).toBeLessThan(-200);
  });
  it("forces saved settings back inside known choices", () => {
    const s = cleanSettings({
      view: "moon",
      cameraSpeed: 99,
      quality: "max",
      weatherMinutes: 1,
      motion: -3,
      strip: ["uk-cpi", "made-up", "uk-cpi"],
      heroTitle: "<b>Hi</b>",
      effects: { birds: false },
      landmarks: { thames: false, nowhere: true },
    });
    expect(s).toMatchObject({
      view: DEFAULT_SETTINGS.view,
      cameraSpeed: 2,
      quality: "auto",
      weatherMinutes: 15,
      motion: 0,
      strip: ["uk-cpi"],
      heroTitle: "bHi/b",
    });
    expect(s.effects.birds).toBe(false);
    expect(s.effects.traffic).toBe(true);
    expect(s.landmarks).toMatchObject({ thames: false, westminster: true });
    expect(s.landmarks["nowhere"]).toBeUndefined();
    expect(cleanSettings(null)).toEqual(DEFAULT_SETTINGS);
  });
  it("shows only figures the register holds, with their own source and dates", () => {
    const m = {
      id: "uk-cpi",
      title: "CPI",
      value: "3.6%",
      status: "ok",
      period: "Oct 2026",
      source: "ONS",
      sourceUrl: "https://www.ons.gov.uk",
      asOf: "2026-11-18",
      nextDue: null,
      change: null,
    } as unknown as Metric;
    const none = { ...m, id: "uk-gdp", value: null } as Metric;
    expect(statLines(["uk-cpi", "uk-gdp", "uk-bank-rate"], [m, none])).toEqual([
      expect.objectContaining({ id: "uk-cpi", value: "3.6%", source: "ONS", nextDue: null }),
    ]);
    for (const l of LANDMARKS) expect(l.metricIds.length).toBeGreaterThan(0);
    expect(STRIP_CHOICES).not.toContain("uk-bank-rate");
  });
  it("darkens and lights up with the sun, and thickens the air in fog", () => {
    const noon = lightingFor(40, NEUTRAL_WEATHER);
    const night = lightingFor(-30, NEUTRAL_WEATHER);
    expect(noon.night).toBe(0);
    expect(night.night).toBe(1);
    expect(night.sun).toBe(0);
    expect(noon.sun).toBeGreaterThan(1);
    expect(lightingFor(40, { ...NEUTRAL_WEATHER, cloud: 1 }).sun).toBeLessThan(noon.sun / 3);
    expect(lightingFor(40, { ...NEUTRAL_WEATHER, fog: 0.9 }).fogDensity).toBeGreaterThan(
      noon.fogDensity * 10,
    );
  });
});
