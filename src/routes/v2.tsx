import { createFileRoute } from "@tanstack/react-router";
import { BroadcastView, statsQuery } from "@/components/stream/BroadcastView";
import { worldQuery } from "@/lib/world.functions";
import { unrestQuery } from "@/lib/unrest.functions";
import { useEffect } from "react";
import { V2Controls } from "@/components/v2/V2Controls";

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

/** Wrapper only: the current (Orbit) broadcast on every screen, shown whole at the largest size the window allows, with the page painted in the broadcast's navy. The older upright layout is never used here. */
function V2Preview() {
  useEffect(() => {
    // No white around or behind the frame: page and overscroll take the broadcast's own colour while this page is open.
    const html = document.documentElement.style, body = document.body.style;
    const was = { hb: html.backgroundColor, ho: html.overscrollBehavior, bb: body.backgroundColor };
    html.backgroundColor = "var(--night)"; html.overscrollBehavior = "none"; body.backgroundColor = "var(--night)";
    return () => { html.backgroundColor = was.hb; html.overscrollBehavior = was.ho; body.backgroundColor = was.bb; };
  }, []);
  return (
    <>
      <BroadcastView layout="landscape" variant="orbit" />
      <V2Controls />
    </>
  );
}
