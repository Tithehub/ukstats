import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { STREAM_DESCRIPTION, STREAM_TITLE, STUDIO_CHECKLIST } from "@/lib/stream-copy";
import { getStreamVoiceLink } from "@/lib/speech.functions";

export const Route = createFileRoute("/globe_/studio")({
  head: () => ({
    meta: [
      { title: "UKStats stream studio — preview the live broadcast" },
      {
        name: "description",
        content: "Preview exactly what the UKStats YouTube live stream shows before going live.",
      },
      { property: "og:title", content: "UKStats stream studio" },
      {
        property: "og:description",
        content: "Preview the UKStats live globe broadcast at 1920×1080.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StudioPage,
});

const KEY = "ukstats-studio-checklist";

function CopyBox({ label, text }: { label: string; text: string }) {
  const [msg, setMsg] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMsg("Copied");
    } catch {
      setMsg("Copy failed — select the text instead");
    }
    setTimeout(() => setMsg(""), 2500);
  };
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm font-semibold">
        {label}
        <button
          onClick={copy}
          className="rounded border border-border px-2 py-0.5 text-xs hover:bg-muted"
        >
          {msg || "Copy"}
        </button>
      </div>
      <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded bg-muted p-2 font-mono text-xs">
        {text}
      </pre>
    </div>
  );
}

function StudioPage() {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  const [guides, setGuides] = useState(true);
  const [portrait, setPortrait] = useState(false);
  const FW = portrait ? 1080 : 1920,
    FH = portrait ? 1920 : 1080;
  const [fits, setFits] = useState(true);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data?.type === "ukstats-stream-fit")
        setFits(!!e.data.ok);
    };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, []);
  const [voiceOk, setVoiceOk] = useState(true);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data?.type === "ukstats-voice") setVoiceOk(!!e.data.ok);
    };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, []);
  const [done, setDone] = useState<boolean[]>(() => STUDIO_CHECKLIST.map(() => false));

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (Array.isArray(v)) setDone(STUDIO_CHECKLIST.map((_, i) => !!v[i]));
    } catch {
      /* ignore */
    }
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      setScale(el.clientWidth / (el.dataset["portrait"] === "1" ? 1080 : 1920)),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const toggle = (i: number) =>
    setDone((d) => {
      const n = d.map((x, j) => (j === i ? !x : x));
      localStorage.setItem(KEY, JSON.stringify(n));
      return n;
    });

  return (
    <div className="min-h-dvh bg-background p-4 text-foreground">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">Stream studio</h1>
          <p className="text-sm text-muted-foreground">
            Live preview at 1920×1080 (or 1080×1920 portrait) — exactly what YouTube viewers will
            see.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setPortrait((v) => !v);
              requestAnimationFrame(() => {
                const el = wrap.current;
                if (el) setScale(el.clientWidth / (el.dataset["portrait"] === "1" ? 1080 : 1920));
              });
            }}
            className="rounded border border-border px-3 py-1.5 text-sm hover:bg-muted"
          >
            {portrait ? "Show landscape 16:9" : "Show portrait 9:16"}
          </button>
          <button
            onClick={() => setGuides((g) => !g)}
            className="rounded border border-border px-3 py-1.5 text-sm hover:bg-muted"
          >
            {guides ? "Hide" : "Show"} YouTube safe areas
          </button>
          <a
            href={portrait ? "/globe/broadcast?layout=portrait" : "/globe/broadcast"}
            target="_blank"
            rel="noopener"
            className="rounded bg-primary px-3 py-1.5 text-sm text-primary-foreground"
          >
            Open full-size stream page
          </a>
          <Link
            to="/rent/dashboard"
            className="rounded border border-border px-3 py-1.5 text-sm hover:bg-muted"
          >
            Run your own branded stream
          </Link>
        </div>
      </header>
      {!voiceOk && (
        <p
          role="alert"
          className="mb-3 rounded border border-destructive bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive"
        >
          Voice off — not authorised. Use your private OBS link below, or sign in as admin.
        </p>
      )}
      <ObsVoiceLink portrait={portrait} />
      {!fits && (
        <p
          role="alert"
          className="mb-3 rounded border border-destructive bg-destructive/10 px-3 py-2 text-sm"
        >
          Something is cut off in the stream's right panel — tell us which segment and we'll shorten
          it.
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div
          ref={wrap}
          data-portrait={portrait ? "1" : "0"}
          className={`relative overflow-hidden rounded border border-border bg-muted ${portrait ? "mx-auto w-full max-w-[420px]" : "w-full"}`}
          style={{ aspectRatio: portrait ? "9 / 16" : "16 / 9" }}
        >
          <iframe
            key={portrait ? "p" : "l"}
            title="Live stream preview"
            src={portrait ? "/globe/broadcast?layout=portrait" : "/globe/broadcast"}
            className="absolute left-0 top-0 origin-top-left border-0"
            style={{ width: FW, height: FH, transform: `scale(${scale})` }}
          />
          {guides && (
            <div className="pointer-events-none absolute inset-0">
              <div
                className={`absolute inset-x-0 top-0 ${portrait ? "h-[6.25%]" : "h-[9%]"} border-b-2 border-dashed border-destructive/70 bg-destructive/10`}
              >
                <span className="m-1 inline-block rounded bg-background/80 px-1 text-[10px]">
                  YouTube title bar
                </span>
              </div>
              <div
                className={`absolute inset-x-0 bottom-0 ${portrait ? "h-[6.25%]" : "h-[11%]"} border-t-2 border-dashed border-destructive/70 bg-destructive/10`}
              >
                <span className="m-1 inline-block rounded bg-background/80 px-1 text-[10px]">
                  YouTube player controls
                </span>
              </div>
            </div>
          )}
        </div>
        <aside className="space-y-4">
          <section className="rounded border border-border p-3">
            <h2 className="mb-2 font-semibold">Go-live checklist</h2>
            <ol className="space-y-1.5 text-sm">
              {STUDIO_CHECKLIST.map((t, i) => (
                <li key={t}>
                  <label className="flex cursor-pointer gap-2">
                    <input type="checkbox" checked={done[i]} onChange={() => toggle(i)} />
                    <span className={done[i] ? "line-through text-muted-foreground" : ""}>
                      {i + 1}. {t}
                    </span>
                  </label>
                </li>
              ))}
            </ol>
            <p className="mt-2 text-xs text-muted-foreground">
              Ticks are saved on this device only. The site never holds your stream key.
            </p>
          </section>
          <section className="space-y-3 rounded border border-border p-3">
            <CopyBox label="YouTube title" text={STREAM_TITLE} />
            <CopyBox label="YouTube description" text={STREAM_DESCRIPTION} />
          </section>
        </aside>
      </div>
    </div>
  );
}

/** Admin only: shows the private OBS link that switches the presenter's voice on. Never rendered for anyone else. */
function ObsVoiceLink({ portrait }: { portrait: boolean }) {
  const [query, setQuery] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    getStreamVoiceLink()
      .then((r) => {
        setQuery(r.query);
        setFailed(false);
      })
      .catch(() => {
        setQuery(null);
        setFailed(true);
      });
  }, []);
  if (!query) {
    if (!failed) return null;
    return (
      <div className="mb-3 rounded border border-destructive bg-destructive/10 px-3 py-2 text-sm text-destructive">
        <p className="font-semibold">Private OBS voice link unavailable</p>
        <p>
          Sign in as an admin on this site to see the link that switches the presenter's voice on in
          OBS.
        </p>
      </div>
    );
  }
  const url = `${location.origin}/globe/broadcast?${portrait ? "layout=portrait&" : ""}${query}`;
  return (
    <div className="mb-3 rounded border border-border bg-muted/40 px-3 py-2 text-sm">
      <p className="font-semibold">Private OBS link (voice on) — keep this secret</p>
      <p className="text-muted-foreground">
        In OBS, open the Browser source's Properties, delete the whole URL and paste this link in
        its place. Keep "Control audio via OBS" ticked and make sure the Browser source isn't muted
        in the Audio Mixer.
      </p>
      <input
        readOnly
        value={url}
        aria-label="Private OBS link"
        onFocus={(e) => e.currentTarget.select()}
        onClick={(e) => e.currentTarget.select()}
        className="mt-2 w-full rounded border border-border bg-background px-2 py-1 font-mono text-xs"
      />
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          } catch {
            setCopied(false);
          }
        }}
        className="mt-2 rounded bg-primary px-3 py-1.5 text-primary-foreground"
      >
        {copied ? "Copied" : "Copy OBS link"}
      </button>
      <p className="mt-2 text-muted-foreground">
        <span className="font-semibold text-foreground">Check it's working:</span> her name strap
        should say "Speaking". "Reading on screen" means OBS is still using the old address.
        Right-click the source and choose "Refresh cache of current page".
      </p>
    </div>
  );
}
