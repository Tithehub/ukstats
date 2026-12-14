import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { CornerSlide } from "./orbit-sponsor-slides";

export type { CornerSlide } from "./orbit-sponsor-slides";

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
