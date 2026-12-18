// Shapes and checks for the two things an administrator enters by hand: which UKStats promotion cards are on, and dated YouTube Studio figures. Pure.

export interface YoutubeFigures {
  /** Period the figures cover, as shown in YouTube Studio. */
  from: string;
  to: string;
  views: number | null;
  watchHours: number | null;
  averageViewSeconds: number | null;
  peakConcurrent: number | null;
  subscribers: number | null;
  /** When an administrator typed them in. */
  enteredAt: string;
}
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const num = (v: unknown, max: number): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max
    ? Math.round(v * 10) / 10
    : null;
/** Accepts only a real period with at least one figure; a blank box stays "not entered" rather than becoming zero. */
export function parseYoutubeFigures(d: unknown, now: string): YoutubeFigures | null {
  if (!d || typeof d !== "object") return null;
  const o = d as Record<string, unknown>;
  const from = o["from"],
    to = o["to"];
  if (
    typeof from !== "string" ||
    typeof to !== "string" ||
    !DAY.test(from) ||
    !DAY.test(to) ||
    from > to ||
    to > now.slice(0, 10)
  )
    return null;
  const f = {
    views: num(o["views"], 1e10),
    watchHours: num(o["watchHours"], 1e8),
    averageViewSeconds: num(o["averageViewSeconds"], 86_400),
    peakConcurrent: num(o["peakConcurrent"], 1e7),
    subscribers: num(o["subscribers"], 1e9),
  };
  if (Object.values(f).every((v) => v === null)) return null;
  return { from, to, ...f, enteredAt: now };
}
