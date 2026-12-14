import type { Json } from "@/integrations/supabase/types";
/**
 * Shared cache for LIVE sources: one saved copy per source for every viewer.
 * Order: this server's memory, the saved snapshot, then the publisher. A publisher
 * that fails keeps its last verified answer and is left alone for a short while.
 */
export interface Held<T> {
  data: T;
  fetchedAt: string;
}
export interface SourceResult<T> {
  data: T | null;
  fetchedAt: string | null;
  failed: boolean;
}

const mem = new Map<string, Held<unknown>>();
const inflight = new Map<string, Promise<SourceResult<unknown>>>();
const failedAt = new Map<string, number>();
const COOLDOWN_MS = 30_000;
const DEADLINE_MS = 9_000;
const BACKOFF_MS = [0, 300, 900];
const UA = {
  "User-Agent": "Mozilla/5.0 (compatible; UKStats/1.0; +https://ukstats.co.uk)",
  Accept: "application/json",
};

const fresh = (h: Held<unknown> | null | undefined, ttl: number) =>
  !!h && Date.now() - Date.parse(h.fetchedAt) < ttl;

async function readStored(id: string): Promise<Held<unknown> | null> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const read = supabaseAdmin.from("payload_cache")
      .select("data")
      .eq("id", id)
      .maybeSingle();
    const r = (await Promise.race([
      read,
      new Promise((ok) => setTimeout(() => ok(null), 2_000)),
    ])) as unknown as { data?: { data?: Held<unknown> } } | null;
    const d = r?.data?.data;
    return d && typeof d.fetchedAt === "string" && "data" in d ? d : null;
  } catch {
    return null;
  }
}

async function store(id: string, h: Held<unknown>) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("payload_cache").upsert({
      id,
      data: h as unknown as NonNullable<Json>,
      updated_at: new Date().toISOString(),
    });
  } catch {
    /* the next refresh saves again */
  }
}

/** Fetch JSON with a timeout and up to two retries, all inside one overall deadline. Null when the publisher never answers properly. */
export async function fetchJson(url: string): Promise<unknown | null> {
  const stopAt = Date.now() + DEADLINE_MS;
  for (const wait of BACKOFF_MS) {
    if (wait) await new Promise((ok) => setTimeout(ok, wait));
    const left = stopAt - Date.now();
    if (left < 500) break;
    try {
      const r = await fetch(url, {
        headers: UA,
        signal: AbortSignal.timeout(Math.min(5_000, left)),
      });
      if (r.ok) return await r.json();
      await r.body?.cancel();
      if (r.status >= 400 && r.status < 500 && r.status !== 429) return null;
    } catch {
      /* try again */
    }
  }
  return null;
}

export async function cached<T>(o: {
  /** payload_cache id, e.g. live-energy-fuel */
  id: string;
  ttlMs: number;
  /** Fetch and parse; null when the answer is missing or not in the expected shape. */
  collect: () => Promise<T | null>;
  /** Guards a saved copy written by older code. */
  valid: (d: unknown) => boolean;
}): Promise<SourceResult<T>> {
  const out = (h: Held<unknown> | null | undefined, failed: boolean): SourceResult<T> =>
    h
      ? { data: h.data as T, fetchedAt: h.fetchedAt, failed }
      : { data: null, fetchedAt: null, failed };

  const held = mem.get(o.id);
  if (fresh(held, o.ttlMs)) return out(held, false);
  const running = inflight.get(o.id);
  if (running) return running as Promise<SourceResult<T>>;

  const run = (async (): Promise<SourceResult<T>> => {
    const saved = await readStored(o.id);
    const good = saved && o.valid(saved.data) ? saved : null;
    if (fresh(good, o.ttlMs)) {
      mem.set(o.id, good!);
      return out(good, false);
    }
    const last = good ?? held ?? null;
    const lastFail = failedAt.get(o.id);
    if (lastFail && Date.now() - lastFail < COOLDOWN_MS) return out(last, true);
    const next = await o.collect().catch(() => null);
    if (next === null) {
      failedAt.set(o.id, Date.now());
      return out(last, true);
    }
    failedAt.delete(o.id);
    const h: Held<unknown> = { data: next, fetchedAt: new Date().toISOString() };
    mem.set(o.id, h);
    await store(o.id, h);
    return out(h, false);
  })().finally(() => inflight.delete(o.id));
  inflight.set(o.id, run as Promise<SourceResult<unknown>>);
  return run;
}
