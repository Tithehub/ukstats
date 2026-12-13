import { createFileRoute } from "@tanstack/react-router";
import { BroadcastView, statsQuery } from "@/components/stream/BroadcastView";
import { worldQuery } from "@/lib/world.functions";
import { unrestQuery } from "@/lib/unrest.functions";
import { useCallback, useEffect, useState } from "react";
import { V2Controls } from "@/components/v2/V2Controls";
import { chooseLayout, LAYOUT_PREF_KEY, parsePref, type LayoutPref } from "@/lib/v2-layout";

const TITLE = "UKStats — broadcast-first home page (preview)";
const DESC = "Preview of the proposed UKStats home page: the existing live broadcast with a menu to every page. Not the live home page.";

/** Proposed home page: the unchanged broadcast (same loader and renderer as /globe/broadcast) plus a menu kept outside it. */
export const Route = createFileRoute("/v2")({
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(worldQuery()),
    context.queryClient.ensureQueryData(unrestQuery()),
    context.queryClient.ensureQueryData(statsQuery).catch(() => null),
  ]),
  head: () => ({
    meta: [
      { title: TITLE }, { name: "description", content: DESC }, { name: "robots", content: "noindex, nofollow" }, { name: "theme-color", content: "#051D3F" },
      { property: "og:title", content: TITLE }, { property: "og:description", content: DESC }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  component: V2Preview,
});

/** Wrapper only: picks which approved frame to show for this window and paints the page in the broadcast's navy. The broadcast itself is the same component, untouched, as on the broadcast addresses. */
function V2Preview() {
  const [pref, setPref] = useState<LayoutPref>("auto");
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    try { setPref(parsePref(localStorage.getItem(LAYOUT_PREF_KEY))); } catch { /* storage unavailable */ }
    // Follow the window itself (resize, rotation, split screen, folding, address bar), not the device name.
    const fit = () => setBox((b) => (b && b.w === innerWidth && b.h === innerHeight ? b : { w: innerWidth, h: innerHeight }));
    fit();
    addEventListener("resize", fit); addEventListener("orientationchange", fit); window.visualViewport?.addEventListener("resize", fit);
    // No white around or behind the frame: page, overscroll and browser bar take the broadcast's own colour while this page is open.
    const html = document.documentElement.style, body = document.body.style;
    const was = { hb: html.backgroundColor, ho: html.overscrollBehavior, bb: body.backgroundColor };
    html.backgroundColor = "var(--night)"; html.overscrollBehavior = "none"; body.backgroundColor = "var(--night)";
    return () => {
      removeEventListener("resize", fit); removeEventListener("orientationchange", fit); window.visualViewport?.removeEventListener("resize", fit);
      html.backgroundColor = was.hb; html.overscrollBehavior = was.ho; body.backgroundColor = was.bb;
    };
  }, []);
  const onPref = useCallback((p: LayoutPref) => { setPref(p); try { localStorage.setItem(LAYOUT_PREF_KEY, p); } catch { /* storage unavailable */ } }, []);
  const layout = box ? chooseLayout(box.w, box.h, pref) : "landscape";
  return (
    <>
      {layout === "portrait" ? <BroadcastView layout="portrait" /> : <BroadcastView layout="landscape" variant="orbit" />}
      <V2Controls pref={pref} onPref={onPref} />
    </>
  );
}
