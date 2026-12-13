/** Home-page wrapper only: which of the two approved broadcast frames suits the window. Decided from the window itself, never from the device name. */
export type FrameLayout = "landscape" | "portrait";
export type LayoutPref = "auto" | FrameLayout;
export const LAYOUT_PREF_KEY = "ukstats_v2_layout";
export const FRAME: Record<FrameLayout, { w: number; h: number }> = { landscape: { w: 1920, h: 1080 }, portrait: { w: 1080, h: 1920 } };

export const parsePref = (v: unknown): LayoutPref => (v === "landscape" || v === "portrait" ? v : "auto");

/** Size of a frame shown whole (never stretched or cropped) in a window, and the share of the window it covers. */
export function fitFrame(w: number, h: number, layout: FrameLayout): { scale: number; width: number; height: number; cover: number } {
  const f = FRAME[layout], scale = Math.min(w / f.w, h / f.h);
  const width = f.w * scale, height = f.h * scale;
  return { scale, width, height, cover: w > 0 && h > 0 ? (width * height) / (w * h) : 0 };
}

/** Automatic choice: the frame that shows larger in this window; a square window keeps the landscape broadcast. */
export function chooseLayout(w: number, h: number, pref: LayoutPref = "auto"): FrameLayout {
  if (pref !== "auto") return pref;
  return fitFrame(w, h, "portrait").cover > fitFrame(w, h, "landscape").cover ? "portrait" : "landscape";
}
