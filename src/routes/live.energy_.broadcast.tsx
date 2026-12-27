import { createFileRoute } from "@tanstack/react-router";
import { EnergyBroadcast } from "@/components/live/EnergyBroadcast";
import { energyNowQuery } from "@/lib/live/energy/energy.functions";

/** Full-screen 16:9 view for televisions and an OBS browser source. No menu, popups or sign-in. */
export const Route = createFileRoute("/live/energy_/broadcast")({
  loader: ({ context }) =>
    context.queryClient
      .ensureQueryData(energyNowQuery())
      .then(() => null)
      .catch(() => null),
  head: () => ({
    meta: [
      { title: "UKStats LIVE Energy — broadcast view" },
      {
        name: "description",
        content:
          "Full-screen live view of Great Britain's electricity demand, generation mix, grid frequency and interconnector flows for televisions and streaming.",
      },
      { property: "og:title", content: "UKStats LIVE Energy — broadcast view" },
      {
        property: "og:description",
        content: "Great Britain's electricity, live, in a full-screen broadcast layout.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, follow" },
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/live/energy" }],
  }),
  component: EnergyBroadcast,
});
