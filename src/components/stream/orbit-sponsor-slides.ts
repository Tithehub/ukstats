import sp_gopharma from "@/assets/stream-pictures/gopharma.jpg.asset.json";
import sp_rareitup from "@/assets/stream-pictures/rareitup.jpg.asset.json";
import sp_goldlive from "@/assets/stream-pictures/goldlive.jpg.asset.json";
import sp_xpre from "@/assets/stream-pictures/xpre.jpg.asset.json";
import sp_yachtfino from "@/assets/stream-pictures/yachtfino.jpg.asset.json";
import sp_ssglobal from "@/assets/stream-pictures/ssglobal.jpg.asset.json";
import type { SponsorBannerRow } from "@/lib/sponsor-visibility";

/** 1200x900 stream pictures made from each sponsor's own banner, keyed by website domain (Orbit box only). */
const STREAM_PICTURES: Record<string, string> = {
  "gopharma.ai": sp_gopharma.url,
  "rareitup.com": sp_rareitup.url,
  "gold.live": sp_goldlive.url,
  "xpre.ai": sp_xpre.url,
  "yachtfino.com": sp_yachtfino.url,
  "ssgloballegalservices.com": sp_ssglobal.url,
};

export type CornerSlide = {
  id: string;
  name: string;
  img: string | null;
  streamImg?: string | null;
  label: string;
  qr: string;
  tag: string;
};

const SPONSOR_QR_URL =
  "https://ukstats.co.uk/sponsors?utm_source=youtube&utm_medium=stream_sponsor";

/** QR target: the sponsor's own http(s) site, else the public sponsors page. */
function sponsorSite(url: string | null | undefined): { qr: string; label: string } {
  try {
    const u = new URL(url ?? "");
    if (u.protocol !== "https:" && u.protocol !== "http:") throw 0;
    u.searchParams.set("ref", "ukstats_stream");
    return { qr: u.toString(), label: u.hostname };
  } catch {
    return { qr: SPONSOR_QR_URL, label: "ukstats.co.uk/sponsors" };
  }
}

/** One sponsor line as a card, worded as on the home broadcast. */
export function sponsorSlide(r: SponsorBannerRow): CornerSlide {
  return taggedSlide(r, "Supported by");
}
/** The same card with the wording above the name chosen by the caller (section broadcasts label each kind of entry). */
export function taggedSlide(r: SponsorBannerRow, tag: string): CornerSlide {
  const site = sponsorSite(r.url);
  const qr = r.qr_url ? sponsorSite(r.qr_url).qr : site.qr;
  return {
    id: r.id,
    name: r.name,
    streamImg: r.stream_link ?? STREAM_PICTURES[site.label.replace(/^www\./, "")] ?? null,
    img: r.banner_link ?? (r.banner_path ? null : r.banner_url),
    label: site.label,
    qr,
    tag,
  };
}
