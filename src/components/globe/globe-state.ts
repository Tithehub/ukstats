import type { BroadcastKind } from "@/lib/broadcast-channels.data";
import type { FeedAge } from "@/lib/video-feed";

export type GlobeState = {
  ind: string;
  official: boolean;
  acled: boolean;
  c: string;
  riots?: boolean | undefined;
  protests?: boolean | undefined;
  mil?: boolean | undefined;
  m?: string | undefined;
  /** "us" / "uk" colour by that government's travel advice level instead of an indicator. */
  layer?: "us" | "uk" | undefined;
  /** Warning list filters. */
  gov?: "FCDO" | "US" | undefined;
  age?: 1 | 7 | undefined;
  /** iso3 of the first country picked for comparison. */
  cmp?: string | undefined;
  /** Side-panel tab ("live" = live video feed) and its filters. */
  feed?: "live" | undefined;
  fk?: BroadcastKind | undefined;
  fa?: FeedAge | undefined;
  /** Flights layer on, and the selected aircraft (hex id). */
  fl?: boolean | undefined;
  fp?: string | undefined;
  /** Migration layer: small boats in the Channel plus official irregular-migration and refugee arrows. */
  mg?: boolean | undefined;
  /** News & police reports layer: protests, riots and plane incidents (headlines verbatim, labelled as media). */
  nw?: boolean | undefined;
  /** Earthquakes (USGS) and satellites (CelesTrak) layers. */
  eq?: boolean | undefined;
  st?: boolean | undefined;
  cam?: boolean | undefined;
  dn?: false | undefined;
  /** City weather readings (Open-Meteo model). */
  wx?: boolean | undefined;
};

/** Shared search-param parsing for every page that hosts the globe. */
export function parseGlobeExtras(
  s: Record<string, unknown>,
): Pick<
  GlobeState,
  | "layer"
  | "gov"
  | "age"
  | "cmp"
  | "feed"
  | "fk"
  | "fa"
  | "fl"
  | "fp"
  | "mg"
  | "nw"
  | "eq"
  | "st"
  | "cam"
  | "dn"
  | "wx"
> {
  const age = Number(s["age"]),
    fa = Number(s["fa"]);
  return {
    layer: s["layer"] === "us" || s["layer"] === "uk" ? s["layer"] : undefined,
    gov: s["gov"] === "FCDO" || s["gov"] === "US" ? s["gov"] : undefined,
    age: age === 1 || age === 7 ? age : undefined,
    feed: s["feed"] === "live" ? "live" : undefined,
    fk: s["fk"] === "official" || s["fk"] === "msm" || s["fk"] === "alt" ? s["fk"] : undefined,
    fa: fa === 1 || fa === 6 ? fa : undefined,
    fl: s["fl"] === false || s["fl"] === "0" || s["fl"] === "false" ? false : true,
    mg: s["mg"] === false || s["mg"] === "0" || s["mg"] === "false" ? false : true,
    eq: s["eq"] === false || s["eq"] === "0" || s["eq"] === "false" ? false : true,
    st: s["st"] === false || s["st"] === "0" || s["st"] === "false" ? false : true,
    dn: s["dn"] === false || s["dn"] === "0" || s["dn"] === "false" ? false : undefined,
    cam: s["cam"] === false || s["cam"] === "0" || s["cam"] === "false" ? false : true,
    nw: s["nw"] === false || s["nw"] === "0" || s["nw"] === "false" ? false : true,
    wx: s["wx"] === false || s["wx"] === "0" || s["wx"] === "false" ? false : true,
    fp: typeof s["fp"] === "string" && /^[0-9a-z~]{4,8}$/i.test(s["fp"]) ? s["fp"] : undefined,
    cmp: typeof s["cmp"] === "string" && /^[A-Z]{3}$/.test(s["cmp"]) ? s["cmp"] : undefined,
  };
}
