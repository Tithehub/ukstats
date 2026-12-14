import { createFileRoute, Link } from "@tanstack/react-router";
import { BusinessPrompt } from "@/components/business/ProductGrid";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Button } from "@/components/ui/button";
import { embedCode, EXAMPLE_WIDGETS } from "@/lib/embed-widgets";

const TITLE = "Free UK stats widgets for your website";
const DESC =
  "Add a live UK inflation, unemployment or average house price figure to your website. Free to use, with a link back to UKStats — copy the code and paste it in.";

export const Route = createFileRoute("/embed/")({
  head: () => ({
    meta: [
      { title: `${TITLE} | UKStats` },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ukstats.co.uk/embed" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/embed" }],
  }),
  component: EmbedPage,
});

function WidgetCard({ id, name, blurb }: { id: string; name: string; blurb: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const code = embedCode(id, name);
  return (
    <article className="flex flex-col rounded-lg border border-night-line/70 bg-night-panel p-5">
      <h2 className="text-lg font-semibold">{name}</h2>
      <p className="mt-1 text-[13px] text-night-muted">{blurb}</p>
      <div className="mt-4 overflow-hidden rounded-md border border-night-line/70 bg-white">
        <iframe
          src={`/embed/${id}`}
          title={`${name} widget preview`}
          loading="lazy"
          className="block h-[270px] w-full border-0"
        />
      </div>
      <p className="mt-3 text-[13px] font-medium">Free to use, with a link back to UKStats</p>
      <label
        htmlFor={`code-${id}`}
        className="mt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-night-muted"
      >
        Embed code
      </label>
      <textarea
        id={`code-${id}`}
        readOnly
        rows={4}
        value={code}
        onFocus={(e) => e.currentTarget.select()}
        className="mt-1 w-full resize-none rounded-md border border-night-line/70 bg-night p-2 font-mono text-[11px] leading-relaxed text-night-muted"
      />
      <Button
        className="mt-3 w-full"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setState("copied");
          } catch {
            setState("failed");
          }
          setTimeout(() => setState("idle"), 2500);
        }}
      >
        {state === "copied" ? (
          <Check className="size-4" aria-hidden />
        ) : (
          <Copy className="size-4" aria-hidden />
        )}
        {state === "copied" ? "Copied" : "Copy embed code"}
      </Button>
      <p role="status" className="mt-2 min-h-5 text-[12px] text-night-muted">
        {state === "failed" ? "Couldn't copy — select the code above and copy it." : ""}
      </p>
    </article>
  );
}

function EmbedPage() {
  return (
    <div className="min-h-dvh bg-night text-night-fg">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
        <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-night-muted">
          Widgets
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{TITLE}</h1>
        <p className="mt-3 max-w-2xl text-night-muted">
          Each widget shows the latest official figure with its source, date and next release, and
          updates itself when a new figure is published. Copy the code and paste it into your page.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {EXAMPLE_WIDGETS.map((w) => (
            <WidgetCard key={w.id} id={w.id} name={w.name} blurb={w.blurb} />
          ))}
        </div>
        <p className="mt-8 text-sm text-night-muted">
          Want a different figure, a dark theme or several figures together?{" "}
          <Link to="/widget" className="text-electric-soft underline">
            Use the widget builder
          </Link>
          .
        </p>
        <BusinessPrompt
          text="These widgets are free. Widgets in your own branding are £29 a month."
          label="See branded widgets"
          to="/rent"
          product="widgets"
          from="/embed"
        />
      </main>
      <SiteFooter />
    </div>
  );
}
