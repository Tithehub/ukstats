import { toLocal } from "./geo";

export interface View {
  id: string;
  label: string;
  /** Camera position and look-at point in local metres. */
  pos: [number, number, number];
  target: [number, number, number];
  /** Horizontal field of view the composition needs, in degrees. */
  hfov: number;
  /** How far round the visitor may swing from this view, radians. */
  yaw: number;
}

const at = (lat: number, lon: number, y: number): [number, number, number] => {
  const [x, z] = toLocal(lat, lon);
  return [x, y, z];
};

// Positions are real places: the default hangs above the Palace's south end beside the river, looking north-east,
// so Parliament and Elizabeth Tower fall on the left, the bridge crosses the middle and the Eye opens up on the right.
export const VIEWS: readonly View[] = [
  {
    id: "westminster",
    label: "Westminster and London Eye",
    pos: at(51.49664, -0.1273, 150),
    target: at(51.5014, -0.12168, 20),
    hfov: 60,
    yaw: 0.45,
  },
  {
    id: "parliament",
    label: "Big Ben and Parliament",
    pos: at(51.4996, -0.1203, 42),
    target: at(51.50035, -0.1247, 44),
    hfov: 62,
    yaw: 0.26,
  },
  {
    id: "bridge",
    label: "Westminster Bridge",
    pos: at(51.50165, -0.1193, 30),
    target: at(51.50075, -0.1242, 26),
    hfov: 60,
    yaw: 0.28,
  },
  {
    id: "southbank",
    label: "South Bank and the Thames",
    pos: at(51.5032, -0.1232, 55),
    target: at(51.5038, -0.1185, 45),
    hfov: 70,
    yaw: 0.3,
  },
  {
    id: "skyline",
    label: "Wider central London skyline",
    pos: at(51.4985, -0.131, 330),
    target: at(51.5065, -0.105, 40),
    hfov: 70,
    yaw: 0.5,
  },
];

export const DEFAULT_VIEW = "westminster";

export function viewById(id: string): View {
  return VIEWS.find((v) => v.id === id) ?? (VIEWS[0] as View);
}

/** Vertical field of view (degrees) that keeps the view's width on screens of any shape, within sane limits. */
export function verticalFov(hfov: number, aspect: number): number {
  const v =
    (2 * Math.atan(Math.tan((hfov * Math.PI) / 360) / Math.max(aspect, 0.3)) * 180) / Math.PI;
  return Math.min(78, Math.max(28, v));
}

/** How far the visitor may move the camera away from a view. */
export const LIMITS = {
  yaw: 0.5,
  pitchUp: 0.16,
  pitchDown: 0.2,
  zoomIn: 0.62,
  zoomOut: 1.25,
  minHeight: 9,
} as const;

export function clampOrbit(yaw: number, pitch: number, zoom: number): [number, number, number] {
  return [
    Math.min(LIMITS.yaw, Math.max(-LIMITS.yaw, yaw)),
    Math.min(LIMITS.pitchUp, Math.max(-LIMITS.pitchDown, pitch)),
    Math.min(LIMITS.zoomOut, Math.max(LIMITS.zoomIn, zoom)),
  ];
}
