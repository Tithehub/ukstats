// Saves one quote request with the other business enquiries and emails the owner. Server-only; shared by the page form and the address software uses.
import { notifyOwner } from "@lovable.dev/email-js";
import { QUOTE_HOURLY_LIMIT, quoteSummary, type QuoteRequest } from "./quote";

export type QuoteSaved = { ok: true } | { ok: false; error: string; busy?: true };

export async function saveQuoteRequest(data: QuoteRequest, via?: string): Promise<QuoteSaved> {
  // An automated sender is told it worked; nothing is saved or emailed.
  if (data.trap) return { ok: true };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const since = new Date(Date.now() - 60 * 60_000).toISOString();
  const { count } = await supabaseAdmin
    .from("sponsor_enquiries")
    .select("id", { count: "exact", head: true })
    .eq("email", data.email)
    .gte("created_at", since);
  if ((count ?? 0) >= QUOTE_HOURLY_LIMIT)
    return {
      ok: false,
      busy: true,
      error: "We already have your recent requests. Please wait a while before sending another.",
    };
  const id = crypto.randomUUID();
  const summary = [quoteSummary(data), via && `Sent by: ${via}`].filter(Boolean).join("\n");
  const { error } = await supabaseAdmin.from("sponsor_enquiries").insert({
    id,
    name: data.name,
    email: data.email,
    company: data.company,
    website: data.website,
    message: summary,
    status: "new",
  });
  if (error) {
    console.error("quote request failed", error.message);
    return { ok: false, error: "We couldn't send that just now. Please try again." };
  }
  await notifyOwner(
    {
      subject: `New UKStats quote request — ${data.kind}`,
      text: `Name: ${data.name}\nOrganisation: ${data.company}\nEmail: ${data.email}\nWebsite: ${data.website ?? "not given"}\n\n${summary}`,
      replyTo: data.email,
    },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `quote-${id}` },
  );
  return { ok: true };
}
