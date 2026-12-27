// Saves one quote request with the other business enquiries and emails the owner. Server-only; shared by the page form and the address software uses.
import { notifyOwner } from "@lovable.dev/email-js";
import { CONTACT_EMAIL } from "./brand";
import { processQuote, type QuoteInbox, type QuoteRequest, type QuoteSaved } from "./quote";

export async function saveQuoteRequest(data: QuoteRequest, via?: string): Promise<QuoteSaved> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const inbox: QuoteInbox = {
    async lastHour(email, message) {
      const since = new Date(Date.now() - 60 * 60_000).toISOString();
      const recent = () =>
        supabaseAdmin
          .from("sponsor_enquiries")
          .select("id", { count: "exact", head: true })
          .gte("created_at", since);
      // The sender's own recent requests are read and compared here, so long notes never travel in a web address.
      const [sender, all] = await Promise.all([
        supabaseAdmin
          .from("sponsor_enquiries")
          .select("message")
          .eq("email", email)
          .gte("created_at", since)
          .limit(50),
        recent(),
      ]);
      // If the inbox cannot be counted, take nothing rather than risk a flood.
      if (sender.error || all.error || all.count === null)
        throw new Error("quote inbox unavailable");
      return {
        fromSender: sender.data.length,
        sameRequest: sender.data.filter((r) => r.message === message).length,
        all: all.count,
      };
    },
    async save(id, q, message) {
      const { error } = await supabaseAdmin.from("sponsor_enquiries").insert({
        id,
        name: q.name,
        email: q.email,
        company: q.company,
        website: q.website,
        message,
        status: "new",
      });
      if (error) console.error("quote request failed", error.message);
      return !error;
    },
    async notify(id, q, message) {
      await notifyOwner(
        {
          subject: `New UKStats quote request — ${q.kind}`,
          text: `Name: ${q.name}\nOrganisation: ${q.company}\nEmail: ${q.email}\nWebsite: ${q.website ?? "not given"}\n\n${message}`,
          replyTo: q.email,
        },
        { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `quote-${id}` },
      );
    },
  };
  try {
    return await processQuote(data, inbox, {
      ...(via && { via }),
      contact: CONTACT_EMAIL,
      newId: () => crypto.randomUUID(),
    });
  } catch (e) {
    console.error("quote request failed", e instanceof Error ? e.message : "unknown");
    return { ok: false, error: "We couldn't send that just now. Please try again." };
  }
}
