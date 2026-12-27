import { useEffect, useLayoutEffect, useState } from "react";
import { BroadcastView } from "@/components/stream/BroadcastView";
import { layoutFor, PRE_FIT_ID, PRE_FIT_SCRIPT, type ViewChoice } from "@/lib/v2-layout";
import { V2Controls } from "@/components/v2/V2Controls";
import { SiteLinks } from "@/components/v2/V2Links";
import { SponsorMeter } from "@/components/sponsor/SponsorMeter";

/** Visitor-broadcast wrapper only: the current (Orbit) broadcast shown whole at the largest size the window allows — landscape everywhere, its upright arrangement on phones — with the page in the broadcast's navy. The older upright layout is never used here. */
export function BroadcastHome({ view }: { view?: ViewChoice | undefined }) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  // A layout effect, so the choice is applied at once: as an ordinary effect during page start-up it was treated as low priority and the broadcast's own clock kept pushing it back.
  useLayoutEffect(() => {
    // Follow the window itself (resize, rotation, split screen, address bar).
    const fit = () =>
      setBox((b) =>
        b && b.w === innerWidth && b.h === innerHeight ? b : { w: innerWidth, h: innerHeight },
      );
    fit();
    addEventListener("resize", fit);
    addEventListener("orientationchange", fit);
    window.visualViewport?.addEventListener("resize", fit);
    // No white around or behind the frame: page and overscroll take the broadcast's own colour while this page is open.
    const html = document.documentElement.style,
      body = document.body.style;
    const was = { hb: html.backgroundColor, ho: html.overscrollBehavior, bb: body.backgroundColor };
    html.backgroundColor = "var(--night)";
    html.overscrollBehavior = "none";
    body.backgroundColor = "var(--night)";
    return () => {
      removeEventListener("resize", fit);
      removeEventListener("orientationchange", fit);
      window.visualViewport?.removeEventListener("resize", fit);
      html.backgroundColor = was.hb;
      html.overscrollBehavior = was.ho;
      body.backgroundColor = was.bb;
    };
  }, []);
  // The arrival-time fit (below) is dropped two frames after start-up, by when the broadcast has sized itself.
  useEffect(() => {
    let b = 0;
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => document.getElementById(PRE_FIT_ID)?.remove());
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, []);
  return (
    <>
      <BroadcastView layout={box ? layoutFor(box.w, box.h, view) : "landscape"} variant="orbit" />
      <script dangerouslySetInnerHTML={{ __html: PRE_FIT_SCRIPT }} />
      <V2Controls view={view} />
      <SponsorMeter placement="home-broadcast" />
      <SiteLinks />
    </>
  );
}
