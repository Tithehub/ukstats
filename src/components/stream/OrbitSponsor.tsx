import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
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

/** 4:3 pictures (1200x900 recommended) fill the box; any other shape is shown whole, right-aligned over navy, never cropped. */
function SponsorPicture({ src }: { src: string }) {
  const [fits, setFits] = useState(true);
  return (
    <span className="orbit-sponsor-fallback absolute inset-0 block">
      <img
        src={src}
        alt=""
        onLoad={(e) => {
          const i = e.currentTarget;
          setFits(Math.abs(i.naturalWidth / i.naturalHeight - 4 / 3) < 0.08);
        }}
        className={`absolute inset-0 h-full w-full ${fits ? "object-cover" : "object-contain object-right"}`}
      />
    </span>
  );
}

/** Orbit sponsor card (left column, like the reference): one at a time, big QR. With `onGo` (website viewing only) the whole card is a link to the address its QR code holds. */
export function OrbitSponsor({
  rows,
  ms,
  onGo,
}: {
  rows: CornerSlide[];
  ms: number;
  onGo?: (r: CornerSlide) => void;
}) {
  const r = rows[Math.floor(ms / 10_000) % rows.length]!;
  const pct = ((ms % 10_000) / 10_000) * 100;
  return (
    <section
      data-fit
      data-sponsor-id={r.id}
      data-sponsor-name={r.name}
      data-sponsor-tag={r.tag}
      key={r.id}
      className="orbit-sponsor-card orbit-glass relative flex h-full flex-col overflow-hidden rounded-lg motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-left-6 motion-safe:duration-500"
    >
      <span aria-hidden className="orbit-accent absolute inset-x-0 top-0 h-[3px]" />
      <div className="flex min-h-0 flex-1">
        <div className="relative z-10 flex w-[48%] flex-col p-4 pb-3">
          <span className="font-mono text-[12px] font-black uppercase tracking-widest text-sponsor-tag [text-shadow:0_1px_3px_rgb(0_0_0_/0.65)]">
            {r.tag}
          </span>
          <p className="mt-1 line-clamp-2 text-[23px] font-black uppercase leading-[1.08] drop-shadow">
            {r.name}
          </p>
        </div>
        <div aria-hidden className="orbit-sponsor-img absolute inset-0 overflow-hidden">
          {(r.streamImg ?? r.img) ? (
            <SponsorPicture src={(r.streamImg ?? r.img)!} />
          ) : (
            <span className="orbit-sponsor-fallback block h-full w-full" />
          )}
        </div>
      </div>
      <div className="relative z-10 mx-4 flex items-center gap-4 border-t border-night-fg/20 py-2">
        <div className="orbit-qr-flat shrink-0 rounded bg-[#ffffff]">
          <QRCodeSVG
            value={r.qr}
            size={132}
            level="M"
            marginSize={4}
            bgColor="#ffffff"
            fgColor="#000000"
            aria-label={`QR code to ${r.label}`}
          />
        </div>
        <div className="min-w-0">
          <p className="text-[17px] font-black uppercase leading-tight">
            Scan to
            <br />
            discover more
          </p>
          <p className="mt-1 break-all font-mono text-[13px] text-electric-soft">{r.label}</p>
        </div>
      </div>
      <div
        className="absolute bottom-0 left-0 h-[4px] bg-destructive"
        style={{ width: `${pct}%` }}
      />
      {onGo ? (
        <a
          href={r.qr}
          target="_blank"
          rel="sponsored noopener noreferrer"
          onClick={() => onGo(r)}
          aria-label={`${r.tag}: ${r.name} — opens ${r.label} in a new tab`}
          className="absolute inset-0 z-20 rounded-lg focus-visible:outline-4 focus-visible:outline-electric"
        />
      ) : null}
    </section>
  );
}
