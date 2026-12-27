import { createFileRoute } from "@tanstack/react-router";
import { BroadcastNav } from "@/components/live/BroadcastNav";
import { SponsorMeter } from "@/components/sponsor/SponsorMeter";
import { EnergyBroadcast } from "@/components/live/EnergyBroadcast";
import { energyNowQuery } from "@/lib/live/energy/energy.functions";

/** The Energy broadcast for website visitors: the unchanged picture with the shared navigation over it. The clean output stays at /live/energy/broadcast. */
export const Route = createFileRoute("/live/energy_/watch")({
  loader: ({ context }) =>
    context.queryClient
      .ensureQueryData(energyNowQuery())
      .then(() => null)
      .catch(() => null),
  head: () => ({
    meta: [
      { title: "Watch Energy LIVE | UKStats" },
      {
        name: "description",
        content:
          "Watch Great Britain's electricity demand, generation mix, grid frequency and interconnector flows live, and switch to any other UKStats broadcast.",
      },
      { property: "og:title", content: "Watch Energy LIVE | UKStats" },
      {
        property: "og:description",
        content: "Great Britain's electricity, live, with every UKStats broadcast one step away.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, follow" },
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/live/energy" }],
  }),
  component: () => (
    <>
      <EnergyBroadcast />
      <BroadcastNav current="energy" explore="energy" />
      <SponsorMeter placement="energy-broadcast" />
    </>
  ),
});
