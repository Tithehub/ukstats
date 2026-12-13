/** Home-page wrapper only: which frame of the current design suits the window. Decided from the window itself, never from the device name. */
export type FrameLayout = "landscape" | "portrait";
export const FRAME: Record<FrameLayout, { w: number; h: number }> = { landscape: { w: 1920, h: 1080 }, portrait: { w: 1080, h: 1920 } };

/** Size of a frame shown whole (never stretched or cropped) in a window, and the share of the window it covers. */
export function fitFrame(w: number, h: number, layout: FrameLayout): { width: number; height: number; cover: number } {
  const f = FRAME[layout], scale = Math.min(w / f.w, h / f.h);
  const width = f.w * scale, height = f.h * scale;
  return { width, height, cover: w > 0 && h > 0 ? (width * height) / (w * h) : 0 };
}

/** Upright frame for phones only: a clearly tall window narrower than a tablet. Tablets (even held upright), laptops, monitors and televisions keep the landscape broadcast — the owner wants the upright version on mobile only. */
export const TALL_RATIO = 1.2;
export const PHONE_MAX_WIDTH = 768;
export const chooseLayout = (w: number, h: number): FrameLayout => (w < PHONE_MAX_WIDTH && h > w * TALL_RATIO ? "portrait" : "landscape");
