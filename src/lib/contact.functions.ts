import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { HOURLY_LIMIT, parseContactMessage } from "./contact";

/** Saves one contact-form message. Public: no account needed. Visitors can never read messages back. */
export const sendContactMessage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    const parsed = parseContactMessage(d);
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.value;
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const since = new Date(Date.now() - 60 * 60_000).toISOString();
    const { count } = await supabaseAdmin
      .from("contact_messages")
      .select("id", { count: "exact", head: true })
      .eq("email", data.email)
      .gte("created_at", since);
    if ((count ?? 0) >= HOURLY_LIMIT)
      return {
        ok: false as const,
        error: "We already have your recent messages. Please wait a while before sending another.",
      };
    const { error } = await supabaseAdmin
      .from("contact_messages")
      .insert({ name: data.name, email: data.email, topic: data.topic, message: data.message });
    if (error) {
      console.error("contact message failed", error.message);
      return { ok: false as const, error: "We couldn't send that just now. Please try again." };
    }
    return { ok: true as const };
  });

export interface ContactRow {
  id: string;
  name: string | null;
  email: string;
  topic: string;
  message: string;
  handled_at: string | null;
  created_at: string;
}

/** Admin only: the latest contact-form messages. */
export const listContactMessages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ContactRow[] | null> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) return null;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("contact_messages")
      .select("id,name,email,topic,message,handled_at,created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    return data ?? [];
  });

/** Admin only: mark a message as dealt with, or open again. */
export const setContactHandled = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; handled: boolean }) => {
    if (typeof d?.id !== "string" || !/^[0-9a-f-]{36}$/i.test(d.id))
      throw new Error("Unknown message");
    return { id: d.id, handled: d.handled === true };
  })
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Admins only");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("contact_messages")
      .update({ handled_at: data.handled ? new Date().toISOString() : null })
      .eq("id", data.id);
    return { ok: !error };
  });

export const contactMessagesQuery = queryOptions({
  queryKey: ["admin", "contact-messages"],
  queryFn: () => listContactMessages(),
  staleTime: 30_000,
});
