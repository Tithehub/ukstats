import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

/** A request for a quote. Nothing is charged; it lands with the other business enquiries for the owner to answer. */
export function QuoteForm({
  kind,
  options,
  form,
  submit = "Request a quote",
}: {
  /** Shown to the owner at the top of the enquiry, e.g. "Institutional licence". */
  kind: string;
  options: string[];
  /** Short name used when counting sent forms. */
  form: string;
  submit?: string;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    setState("sending");
    const message = [
      `[${kind}]`,
      `Interested in: ${v("option")}`,
      v("message") && `Notes: ${v("message")}`,
    ]
      .filter(Boolean)
      .join("\n");
    const { error } = await supabase.from("sponsor_enquiries").insert({
      name: v("name").slice(0, 120),
      email: v("email").slice(0, 200),
      company: v("company").slice(0, 160),
      website: v("website").slice(0, 300) || null,
      message: message.slice(0, 4000),
      status: "new",
    });
    if (!error) window.__lovableEvents?.track?.("project.enquiry_sent", { form });
    setState(error ? "error" : "sent");
  }

  const field =
    "mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm";
  if (state === "sent")
    return (
      <p role="status" className="rounded-md bg-muted p-4 text-sm">
        Thank you — your request has been received and we will reply by email. Nothing has been
        charged.
      </p>
    );
  return (
    <form onSubmit={send} className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">
        Your name
        <input name="name" required maxLength={120} autoComplete="name" className={field} />
      </label>
      <label className="text-sm">
        Work email
        <input
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          className={field}
        />
      </label>
      <label className="text-sm">
        Organisation
        <input
          name="company"
          required
          maxLength={160}
          autoComplete="organization"
          className={field}
        />
      </label>
      <label className="text-sm">
        Website (optional)
        <input name="website" maxLength={300} autoComplete="url" className={field} />
      </label>
      <label className="text-sm sm:col-span-2">
        What are you interested in?
        <select name="option" className={field} defaultValue={options[0]}>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
      <label className="text-sm sm:col-span-2">
        What do you need? (optional)
        <textarea name="message" rows={4} maxLength={2000} className={field} />
      </label>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={state === "sending"} className="min-h-11">
          {state === "sending" ? "Sending…" : submit}
        </Button>
        {state === "error" ? (
          <p role="alert" className="mt-2 text-sm text-destructive">
            Couldn't send — please try again.
          </p>
        ) : null}
        <p className="mt-2 text-xs text-muted-foreground">
          This request does not take payment. Every customer is approved by us; political parties,
          campaign groups, gambling and payday lenders are not accepted.
        </p>
      </div>
    </form>
  );
}

/** Three priced tiers side by side. */
export function TierGrid({
  tiers,
}: {
  tiers: { id: string; name: string; price: string; for: string; points: string[] }[];
}) {
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {tiers.map((t) => (
        <li key={t.id} className="flex flex-col rounded-xl border border-border bg-card p-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {t.name}
          </p>
          <p className="mt-2 text-xl font-semibold">{t.price}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t.for}</p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm">
            {t.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
