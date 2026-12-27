/** Geometry for the 360° photograph: where the visitor is looking and where a real place lands on screen. Angles in degrees. */
export interface View {
  yaw: number;
  pitch: number;
  /** Vertical field of view. */ fov: number;
}

export const FOV_MIN = 28;
export const FOV_MAX = 95;
export const PITCH_MIN = -40;
export const PITCH_MAX = 70;

const rad = (d: number) => (d * Math.PI) / 180;

/** Opening view: Parliament and Big Ben across the Thames. Matches the still picture shown before the scene is ready. */
export function startView(portrait: boolean): View {
  return portrait ? { yaw: 80, pitch: 10, fov: 80 } : { yaw: 62, pitch: 6, fov: 62 };
}

export function clampView(v: View): View {
  return {
    yaw: ((((v.yaw + 180) % 360) + 360) % 360) - 180,
    pitch: Math.min(PITCH_MAX, Math.max(PITCH_MIN, v.pitch)),
    fov: Math.min(FOV_MAX, Math.max(FOV_MIN, v.fov)),
  };
}

/** Signed shortest turn from one bearing to another, so the view never spins the long way round. */
export function shortestTurn(from: number, to: number): number {
  return ((((to - from + 180) % 360) + 360) % 360) - 180;
}

/** Wheel or pinch zoom: proportional, so one notch never jumps the whole range. */
export function zoomFov(fov: number, deltaY: number): number {
  const step = Math.max(-120, Math.min(120, deltaY));
  return Math.min(FOV_MAX, Math.max(FOV_MIN, fov * Math.exp(step * 0.0012)));
}

/** Where a direction (bearing and elevation) appears in the box, as fractions; null when it is behind the visitor. */
export interface ScreenRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Small screen-space boxes let the renderer keep markers out of the briefing and viewing controls. */
export function rectsOverlap(a: ScreenRect, b: ScreenRect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function projectDir(
  yaw: number,
  pitch: number,
  view: View,
  aspect: number,
): [number, number] | null {
  const cp = Math.cos(rad(pitch));
  const wx = Math.sin(rad(yaw)) * cp;
  const wy = Math.sin(rad(pitch));
  const wz = -Math.cos(rad(yaw)) * cp;
  const ct = Math.cos(rad(view.yaw));
  const st = Math.sin(rad(view.yaw));
  const x1 = wx * ct + wz * st;
  const z1 = -wx * st + wz * ct;
  const cP = Math.cos(rad(view.pitch));
  const sP = Math.sin(rad(view.pitch));
  const y = wy * cP + z1 * sP;
  const z = -wy * sP + z1 * cP;
  if (z > -0.05) return null;
  const t = Math.tan(rad(view.fov) / 2);
  return [0.5 + x1 / -z / (aspect * t) / 2, 0.5 - y / -z / t / 2];
}
