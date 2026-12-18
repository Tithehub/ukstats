/** Home-page wrapper only: which frame of the current design suits the window. Decided from the window itself, never from the device name. */
export type FrameLayout = "landscape" | "portrait";
export const FRAME: Record<FrameLayout, { w: number; h: number }> = {
  landscape: { w: 1920, h: 1080 },
  portrait: { w: 1080, h: 1920 },
};

/** Size of a frame shown whole (never stretched or cropped) in a window, and the share of the window it covers. */
export function fitFrame(
  w: number,
  h: number,
  layout: FrameLayout,
): { width: number; height: number; cover: number } {
  const f = FRAME[layout],
    scale = Math.min(w / f.w, h / f.h);
  const width = f.w * scale,
    height = f.h * scale;
  return { width, height, cover: w > 0 && h > 0 ? (width * height) / (w * h) : 0 };
}

/** Upright frame for phones only: a clearly tall window narrower than a tablet. Tablets (even held upright), laptops, monitors and televisions keep the landscape broadcast — the owner wants the upright version on mobile only. */
export const TALL_RATIO = 1.2;
export const PHONE_MAX_WIDTH = 768;
export const chooseLayout = (w: number, h: number): FrameLayout =>
  w < PHONE_MAX_WIDTH && h > w * TALL_RATIO ? "portrait" : "landscape";

/** A visitor's (or a signage screen's) own choice of frame on the home page, carried as ?view=; absent means decide from the window. */
export type ViewChoice = "upright" | "wide";
export const parseView = (v: unknown): ViewChoice | undefined =>
  v === "upright" || v === "wide" ? v : undefined;
export const layoutFor = (w: number, h: number, view?: ViewChoice): FrameLayout =>
  view === "upright" ? "portrait" : view === "wide" ? "landscape" : chooseLayout(w, h);

export const PRE_FIT_ID = "v2-prefit";
/** Runs as the page arrives, before the app starts: the server sends the wide frame at full size, so until the broadcast sizes itself this fits it to the window (or holds it back where the upright frame is about to replace it). The wrapper removes it once the broadcast has sized itself; if the app never starts, the wide frame stays fitted. */
export const PRE_FIT_SCRIPT = `(function(){try{var d=document;if(!d.querySelector('[data-frame]'))return;var v=new URLSearchParams(location.search).get('view');var up=v==='upright'||(v!=='wide'&&innerWidth<${PHONE_MAX_WIDTH}&&innerHeight>innerWidth*${TALL_RATIO});var bg='html,body{background-color:var(--night)!important}';function wide(){var k=Math.min(innerWidth/${FRAME.landscape.w},innerHeight/${FRAME.landscape.h});return bg+'[data-frame]{transform:scale('+k+')!important;left:'+(innerWidth-${FRAME.landscape.w}*k)/2+'px!important;top:'+(innerHeight-${FRAME.landscape.h}*k)/2+'px!important}'}var s=d.createElement('style');s.id='${PRE_FIT_ID}';s.textContent=up?bg+'[data-frame]{opacity:0!important}':wide();d.head.appendChild(s);setTimeout(function(){if(!s.isConnected)return;var a=function(){s.textContent=wide()};a();addEventListener('resize',a)},6000)}catch(e){}})()`;
