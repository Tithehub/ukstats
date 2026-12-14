// Every LIVE broadcast a visitor can switch to. Pure. Only existing pages are selectable; anything else is listed as not yet available.
import { LIVE_SECTIONS } from "@/lib/live/sections";

export type ChannelIcon =
  | "main"
  | "energy"
  | "economy"
  | "population"
  | "property"
  | "weather"
  | "transport"
  | "employment"
  | "healthcare"
  | "environment"
  | "government"
  | "europe"
  | "world";
export interface LiveChannel {
  id: string;
  name: string;
  icon: ChannelIcon;
  /** Existing page; absent while the channel does not exist. */
  to?: "/" | "/live/energy/watch" | "/live/$section/watch" | "/globe";
  section?: string;
  note?: string;
}

export const LIVE_CHANNELS: LiveChannel[] = [
  { id: "main", name: "Main UKStats LIVE", icon: "main", to: "/" },
  { id: "energy", name: "Energy LIVE", icon: "energy", to: "/live/energy/watch" },
  ...LIVE_SECTIONS.map((s): LiveChannel => ({
    id: s.id,
    name: `${s.name} LIVE`,
    icon: s.id as ChannelIcon,
    to: "/live/$section/watch",
    section: s.id,
  })),
  { id: "europe", name: "Europe LIVE", icon: "europe", note: "Not yet available" },
  {
    id: "world",
    name: "World LIVE",
    icon: "world",
    to: "/globe",
    note: "Opens the interactive globe",
  },
];

/** Interactive full-screen viewing pages (/live/<section>/watch): popups and site bars stay off them, as on broadcast addresses. */
export const isWatchPath = (pathname: string): boolean =>
  /^\/live\/[^/]+\/watch\/?$/.test(pathname);
