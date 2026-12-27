export type Quality = "ultra" | "high" | "balanced" | "lite";
export const QUALITIES: readonly Quality[] = ["ultra", "high", "balanced", "lite"];
export const QUALITY_LABEL: Record<Quality, string> = {
  ultra: "Ultra",
  high: "High",
  balanced: "Balanced",
  lite: "Lite",
};

export interface QualitySpec {
  /** Upper limit on device pixels per CSS pixel. */
  dpr: number;
  shadow: 0 | 1024 | 2048 | 4096;
  /** Mirror-rendered river reflections. */
  reflect: boolean;
  bloom: boolean;
  /** Buildings beyond this many metres from the bridge are left out. */
  reach: number;
  /** Share of the moving extras (vehicles, birds, boats) that is drawn. */
  life: number;
  rainDrops: number;
}

export const QUALITY_SPEC: Record<Exclude<Quality, "lite">, QualitySpec> = {
  ultra: {
    dpr: 2,
    shadow: 4096,
    reflect: true,
    bloom: true,
    reach: 6000,
    life: 1,
    rainDrops: 9000,
  },
  high: {
    dpr: 1.5,
    shadow: 2048,
    reflect: true,
    bloom: true,
    reach: 6000,
    life: 0.8,
    rainDrops: 6000,
  },
  balanced: {
    dpr: 1,
    shadow: 1024,
    reflect: false,
    bloom: false,
    reach: 2200,
    life: 0.5,
    rainDrops: 2500,
  },
};

export interface Device {
  webgl2: boolean;
  /** GPU is emulated on the processor (SwiftShader, llvmpipe). */
  software: boolean;
  cores: number;
  /** Gigabytes, when the browser says. */
  memory: number | null;
  mobile: boolean;
  saveData: boolean;
}

export function pickQuality(d: Device): Quality {
  if (!d.webgl2 || d.software || d.saveData) return "lite";
  if (d.memory !== null && d.memory <= 2) return "lite";
  if (d.mobile) return d.cores >= 6 && (d.memory === null || d.memory >= 4) ? "balanced" : "lite";
  if (d.cores >= 8 && (d.memory === null || d.memory >= 8)) return "ultra";
  if (d.cores >= 4) return "high";
  return "balanced";
}

export function stepDown(q: Quality): Quality {
  return QUALITIES[Math.min(QUALITIES.indexOf(q) + 1, QUALITIES.length - 1)] ?? "lite";
}

/** Frame times (ms) over the last few seconds: step down when the scene cannot hold about 24 frames a second. */
export function tooSlow(frameMs: readonly number[]): boolean {
  if (frameMs.length < 60) return false;
  const avg = frameMs.reduce((a, b) => a + b, 0) / frameMs.length;
  return avg > 42;
}
