import { createFileRoute } from "@tanstack/react-router";
import { BroadcastView, statsQuery } from "@/components/stream/BroadcastView";
import { worldQuery } from "@/lib/world.functions";
import { unrestQuery } from "@/lib/unrest.functions";
import { V2Menu } from "@/components/v2/V2Menu";
import { V2Sound } from "@/components/v2/V2Sound";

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
      { title: TITLE }, { name: "description", content: DESC }, { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: TITLE }, { property: "og:description", content: DESC }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  component: V2Preview,
});

function V2Preview() {
  return (
    <>
      <BroadcastView layout="landscape" variant="orbit" />
      <V2Menu />
      <V2Sound />
    </>
  );
}
