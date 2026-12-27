import { createServerFn } from "@tanstack/react-start";
import { notifyOwner } from "@lovable.dev/email-js";
import { parseQuoteRequest, QUOTE_HOURLY_LIMIT, quoteSummary } from "./quote";

/** Saves one quote request with the other business enquiries and tells the owner by email. Public: no account needed. */
export const sendQuoteRequest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    const parsed = parseQuoteRequest(d);
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.value;
  })
  .handler(async ({ data }) => {
    // An automated sender is told it worked; nothing is saved or emailed.
    if (data.trap) return { ok: true as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const since = new Date(Date.now() - 60 * 60_000).toISOString();
    const { count } = await supabaseAdmin
      .from("sponsor_enquiries")
      .select("id", { count: "exact", head: true })
      .eq("email", data.email)
      .gte("created_at", since);
    if ((count ?? 0) >= QUOTE_HOURLY_LIMIT)
      return {
        ok: false as const,
        error: "We already have your recent requests. Please wait a while before sending another.",
      };
    const id = crypto.randomUUID();
    const summary = quoteSummary(data);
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
      return { ok: false as const, error: "We couldn't send that just now. Please try again." };
    }
    await notifyOwner(
      {
        subject: `New UKStats quote request — ${data.kind}`,
        text: `Name: ${data.name}\nOrganisation: ${data.company}\nEmail: ${data.email}\nWebsite: ${data.website ?? "not given"}\n\n${summary}`,
        replyTo: data.email,
      },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `quote-${id}` },
    );
    return { ok: true as const };
  });
