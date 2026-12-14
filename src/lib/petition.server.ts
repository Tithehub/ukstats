import type { Json } from "@/integrations/supabase/types";
import { FEATURED_STORY } from "./featured-story.data";
import { parsePetition, petitionJsonUrl, type PetitionCount } from "./petition";

const UA = {
  "User-Agent": "Mozilla/5.0 (compatible; UKStats/1.0; +https://ukstats.co.uk)",
  Accept: "application/json",
};
const TTL = 10 * 60_000;
const mem = new Map<string, PetitionCount>();
const fresh = (p: PetitionCount | null | undefined): p is PetitionCount =>
  !!p && Date.now() - Date.parse(p.checkedAt) < TTL;

async function readStored(id: string): Promise<PetitionCount | null> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const read = supabaseAdmin.from("payload_cache")
      .select("data")
      .eq("id", id)
      .maybeSingle();
    const r = (await Promise.race([
      read,
      new Promise((ok) => setTimeout(() => ok(null), 2_000)),
    ])) as unknown as { data?: { data?: PetitionCount } } | null;
    const d = r?.data?.data;
    return d && typeof d.signatures === "number" && d.checkedAt ? d : null;
  } catch {
    return null;
  }
}
async function store(id: string, d: PetitionCount) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("payload_cache").upsert({
      id,
      data: d as unknown as NonNullable<Json>,
      updated_at: new Date().toISOString(),
    });
  } catch {
    /* the next read tries again */
  }
}

async function collect(source: string): Promise<PetitionCount | null> {
  const r = await fetch(petitionJsonUrl(source), {
    headers: UA,
    signal: AbortSignal.timeout(6_000),
  });
  if (!r.ok) {
    await r.body?.cancel();
    return null;
  }
  return parsePetition(await r.json(), new Date().toISOString());
}

/** Parliament's count for the main story's petition; the last saved count, with its own date, when Parliament does not answer. */
export async function loadPetitionCount(): Promise<PetitionCount | null> {
  const source = FEATURED_STORY?.petition?.source;
  if (!source) return null;
  const id = `petition-${source.split("/").pop()}`;
  const held = mem.get(id);
  if (fresh(held)) return held;
  const good = await readStored(id);
  if (fresh(good)) {
    mem.set(id, good);
    return good;
  }
  const next = await collect(source).catch(() => null);
  if (!next) return good ?? held ?? null;
  mem.set(id, next);
  await store(id, next);
  return next;
}
