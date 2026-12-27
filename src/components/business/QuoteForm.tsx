import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { sendQuoteRequest } from "@/lib/quote.functions";
import type { QuoteKind } from "@/lib/quote";
import { Button } from "@/components/ui/button";

/** A request for a quote. Nothing is charged; it lands with the other business enquiries for the owner to answer. */
export function QuoteForm({
  kind,
  options,
  form,
  submit = "Request a quote",
}: {
  /** Shown to the owner at the top of the enquiry, e.g. "Institutional licence". */
  kind: QuoteKind;
  options: string[];
  /** Short name used when counting sent forms. */
  form: string;
  submit?: string;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [problem, setProblem] = useState("");
  const sendQuote = useServerFn(sendQuoteRequest);

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "");
    setState("sending");
    try {
      const r = await sendQuote({
        data: {
          kind,
          name: v("name"),
          email: v("email"),
          company: v("company"),
          website: v("website"),
          option: v("option"),
          message: v("message"),
          fax: v("fax"),
        },
      });
      if (r.ok) window.__lovableEvents?.track?.("project.enquiry_sent", { form });
      setProblem(r.ok ? "" : r.error);
      setState(r.ok ? "sent" : "error");
    } catch {
      setProblem("");
      setState("error");
    }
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
    <form onSubmit={send} className="relative grid gap-3 sm:grid-cols-2">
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
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Leave this empty
          <input name="fax" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={state === "sending"} className="min-h-11">
          {state === "sending" ? "Sending…" : submit}
        </Button>
        {state === "error" ? (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {problem || "Couldn't send — please try again."}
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

/** Priced tiers side by side. */
export function TierGrid({
  tiers,
}: {
  tiers: {
    id: string;
    name: string;
    price: string;
    for: string;
    points: string[];
    flag?: string;
  }[];
}) {
  return (
    <ul
      className={`grid gap-4 sm:grid-cols-2 ${tiers.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}
    >
      {tiers.map((t) => (
        <li key={t.id} className="flex flex-col rounded-xl border border-border bg-card p-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {t.name}
          </p>
          <p className="mt-2 text-xl font-semibold">{t.price}</p>
          {t.flag ? (
            <p className="mt-1 w-fit rounded bg-muted px-2 py-0.5 text-xs font-semibold">
              {t.flag}
            </p>
          ) : null}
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
