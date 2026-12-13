// The checks behind a sponsor saving their details and an administrator approving them. Kept out of the server-function file so tests can run them directly.
import type { SupabaseClient } from "@supabase/supabase-js";
import { BANNER_BUCKET, isOwnBannerPath } from "@/lib/banner-paths";
import { linkHostProblem } from "@/lib/banner-link";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ctx = { supabase: SupabaseClient<any>; userId: string };

export async function assertAdmin(supabase: Ctx["supabase"], userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!data) throw new Error("Forbidden");
}

export interface SponsorDetails { environment: string; name: string; url: string; tagline: string; region: string; regions: string[]; banner_url: string; banner_path: string; logo_path: string; stream_path: string; qr_url: string }

export async function saveSponsorDetailsImpl({ data, context }: { data: SponsorDetails; context: Ctx }) {
    const { data: row } = await context.supabase
      .from("sponsors")
      .select("id,plan,banner_path,logo_path,stream_path")
      .eq("user_id", context.userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!row) return { error: "No paid plan found yet — give it a few seconds after paying." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const isSponsor = row.plan === "sponsor";
    const previous = (row as { banner_path?: string | null }).banner_path ?? null;

    // A picture is only believed once we've read its real size from the bytes.
    let banner_path: string | null = null;
    if (isSponsor && data.banner_path) {
      if (!isOwnBannerPath(data.banner_path, context.userId)) return { error: "That picture isn't yours to use." };
      const { checkBannerUpload } = await import("@/lib/banner.server");
      const check = await checkBannerUpload(supabaseAdmin, data.banner_path);
      if (!check.ok) {
        await supabaseAdmin.storage.from(BANNER_BUCKET).remove([data.banner_path]);
        return { error: check.message };
      }
      banner_path = data.banner_path;
    }

    let banner_url: string | null = null;
    if (isSponsor && !banner_path && data.banner_url) {
      // Store for review only. A sponsor must never choose a server fetch;
      // the administrator checks the real bytes when approving this row.
      const problem = linkHostProblem(data.banner_url);
      if (problem) return { error: problem };
      banner_url = data.banner_url;
    }

    // Logo and stream picture: checked from their real bytes, like the banner.
    const prevRow = row as { logo_path?: string | null; stream_path?: string | null };
    const pics: { logo_path: string | null; stream_path: string | null } = { logo_path: null, stream_path: null };
    for (const [key, kind] of [["logo_path", "logo"], ["stream_path", "stream"]] as const) {
      const p = data[key];
      if (!p) continue;
      if (p === prevRow[key]) { pics[key] = p; continue; }
      if (!isOwnBannerPath(p, context.userId)) return { error: "That picture isn't yours to use." };
      const { checkPictureUpload } = await import("@/lib/banner.server");
      const check = await checkPictureUpload(supabaseAdmin, p, kind);
      if (!check.ok) { await supabaseAdmin.storage.from(BANNER_BUCKET).remove([p]); return { error: check.message }; }
      pics[key] = p;
    }

    const { error } = await supabaseAdmin
      .from("sponsors")
      .update({
        ...pics,
        qr_url: data.qr_url || null,
        name: data.name,
        url: data.url,
        tagline: isSponsor ? data.tagline || null : null,
        region: data.region,
        regions: data.regions,
        banner_url,
        banner_path,
        approved: false,
        active: false,
      })
      .eq("id", row.id);
    if (error) return { error: "Couldn't save" };
    const stale = [previous && previous !== banner_path ? previous : null, prevRow.logo_path && prevRow.logo_path !== pics.logo_path ? prevRow.logo_path : null, prevRow.stream_path && prevRow.stream_path !== pics.stream_path ? prevRow.stream_path : null].filter((x): x is string => Boolean(x));
    if (stale.length) await supabaseAdmin.storage.from(BANNER_BUCKET).remove(stale);
    return { ok: true as const };
  }

export async function setSponsorApprovalImpl({ data, context }: { data: { id: string; approved: boolean }; context: Ctx }) {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: reviewed, error: readError } = await supabaseAdmin.from("sponsors")
      .select("id,banner_url,banner_path").eq("id", data.id).maybeSingle();
    if (readError || !reviewed) return { error: "Couldn't find that sponsor. Please refresh and try again." };
    if (data.approved && !reviewed.banner_path && reviewed.banner_url) {
      const { checkBannerLink } = await import("@/lib/banner.server");
      const check = await checkBannerLink(reviewed.banner_url);
      if (!check.ok) return { error: check.message };
    }
    let update = supabaseAdmin.from("sponsors").update({ approved: data.approved, active: data.approved }).eq("id", data.id);
    if (data.approved) {
      // The sponsor cannot swap the artwork while the approved link is checked.
      update = reviewed.banner_url ? update.eq("banner_url", reviewed.banner_url) : update.is("banner_url", null);
      update = reviewed.banner_path ? update.eq("banner_path", reviewed.banner_path) : update.is("banner_path", null);
    }
    const { data: changed, error: updateError } = await update.select("id").maybeSingle();
    if (updateError || !changed) return { error: "The sponsor details changed. Please refresh and review them again." };
    if (!data.approved) {
      // Links already handed out are tied to the picture's address: moving the
      // pictures makes every earlier link stop working straight away.
      const { data: row } = await supabaseAdmin.from("sponsors").select("banner_path,logo_path,stream_path").eq("id", data.id).maybeSingle();
      const moved: { banner_path?: string; logo_path?: string; stream_path?: string } = {};
      for (const col of ["banner_path", "logo_path", "stream_path"] as const) {
        const from = row?.[col];
        if (!from) continue;
        const slash = from.lastIndexOf("/");
        const ext = from.slice(from.lastIndexOf(".") + 1);
        const to = `${from.slice(0, slash)}/${Date.now()}${Math.floor(Math.random() * 1e6)}.${ext}`;
        const { error } = await supabaseAdmin.storage.from(BANNER_BUCKET).move(from, to);
        if (!error) moved[col] = to;
      }
      if (Object.keys(moved).length) await supabaseAdmin.from("sponsors").update(moved).eq("id", data.id);
    }
    return { ok: true };
  }
