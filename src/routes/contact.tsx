import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CONTACT_TOPICS, MESSAGE_MAX, parseContactMessage } from "@/lib/contact";
import { sendContactMessage } from "@/lib/contact.functions";
import { SOCIAL_PROFILES } from "@/lib/social-profiles";
import { CONTACT_EMAIL } from "@/lib/brand";

const URL = "https://ukstats.co.uk/contact";
const TITLE = "Contact UKStats";
const DESC =
  "Send UKStats a message: report a figure that looks wrong, ask about your data, sponsorship, licensing or press.";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { property: "og:image", content: "https://ukstats.co.uk/og/ukstats-live.jpg" },
      { name: "twitter:image", content: "https://ukstats.co.uk/og/ukstats-live.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: ContactPage,
});

const input = "min-h-11 w-full rounded-lg border border-input bg-background px-3 text-base";

function ContactPage() {
  const send = useServerFn(sendContactMessage);
  const [form, setForm] = useState({
    name: "",
    email: "",
    topic: CONTACT_TOPICS[0] as string,
    message: "",
    website: "",
  });
  const [err, setErr] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: () => send({ data: form }),
    onSuccess: (r) => setErr(r.ok ? null : r.error),
    onError: () => setErr("We couldn't send that just now. Please try again."),
  });
  const sent = m.isSuccess && m.data.ok;
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [k]: e.target.value });
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-[720px] px-4 py-10 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-night-muted">
          Contact
        </p>
        <h1 className="mt-2 text-3xl font-bold text-balance sm:text-4xl">Contact UKStats</h1>
        <p className="mt-4 text-lg leading-relaxed">
          Tell us about a figure that looks wrong, ask about your data, or enquire about
          sponsorship, licensing or press. We read every message.
        </p>
        <p className="mt-3 leading-relaxed">
          You can also email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
        {sent ? (
          <p role="status" className="mt-8 rounded-xl border border-border p-5 text-lg">
            Thank you — your message has been sent. We will reply to {form.email}.
          </p>
        ) : (
          <form
            className="mt-8 grid gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const check = parseContactMessage(form);
              if (!check.ok) {
                setErr(check.error);
                return;
              }
              setErr(null);
              m.mutate();
            }}
          >
            <label className="grid gap-1 text-sm font-medium">
              Your name (optional)
              <input
                className={input}
                value={form.name}
                onChange={set("name")}
                autoComplete="name"
                maxLength={80}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Your email address
              <input
                className={input}
                type="email"
                required
                value={form.email}
                onChange={set("email")}
                autoComplete="email"
                maxLength={254}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              What is it about?
              <select className={input} value={form.topic} onChange={set("topic")}>
                {CONTACT_TOPICS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Your message
              <textarea
                className={`${input} min-h-40 py-2`}
                required
                value={form.message}
                onChange={set("message")}
                maxLength={MESSAGE_MAX}
              />
            </label>
            {/* Left empty by people; automated senders fill it. */}
            <div aria-hidden="true" className="hidden">
              <label>
                Website
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={set("website")}
                />
              </label>
            </div>
            {err ? (
              <p role="alert" className="text-sm text-destructive">
                {err}
              </p>
            ) : null}
            <div>
              <button
                type="submit"
                disabled={m.isPending}
                className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-medium text-primary-foreground disabled:opacity-60"
              >
                {m.isPending ? "Sending…" : "Send message"}
              </button>
            </div>
            <p className="text-sm text-muted-foreground">
              We use your details only to answer you. See the{" "}
              <Link to="/privacy" className="underline">
                privacy policy
              </Link>
              .
            </p>
          </form>
        )}
        <section className="mt-10 border-t border-border pt-6">
          <h2 className="text-lg font-semibold">Other ways to reach us</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {SOCIAL_PROFILES.map((p) => (
              <li key={p.key}>
                {p.label}:{" "}
                <a className="underline" href={p.url} target="_blank" rel="noopener noreferrer">
                  {p.handle}
                </a>
              </li>
            ))}
            <li>
              Sponsors can manage their listing on the{" "}
              <Link to="/sponsor-dashboard" className="underline">
                sponsor dashboard
              </Link>
              .
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
