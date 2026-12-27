/** The Racing API client (server only). Free plan: racecards for today and tomorrow. Last good copy kept in payload_cache. */
import type { MeetingRow } from "./racing.functions";
import type { Json } from "@/integrations/supabase/types";
import { mapRacecards, type TraRace } from "./theracingapi";

const ID = "racing-cards-v1";
const TTL = 30 * 60_000;
export interface LiveCards {
  fetchedAt: string;
  meetings: MeetingRow[];
  error: string | null;
}
let mem: LiveCards | null = null;
let inflight: Promise<LiveCards> | null = null;

export const racingApiConfigured = () =>
  !!(process.env["RACING_API_USERNAME"] && process.env["RACING_API_PASSWORD"]);

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
async function fetchDay(day: "today" | "tomorrow", tries = 3): Promise<TraRace[]> {
  const auth = btoa(`${process.env["RACING_API_USERNAME"]}:${process.env["RACING_API_PASSWORD"]}`);
  const res = await fetch(
    `https://api.theracingapi.com/v1/racecards/free?day=${day}&region_codes=gb&region_codes=ire`,
    { headers: { Authorization: `Basic ${auth}` }, signal: AbortSignal.timeout(15_000) },
  );
  if (res.status === 429 && tries > 1) {
    await res.body?.cancel();
    await wait(2_000);
    return fetchDay(day, tries - 1);
  }
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`Racing API ${res.status}`);
  }
  return ((await res.json()) as { racecards?: TraRace[] }).racecards ?? [];
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function readStored(): Promise<LiveCards | null> {
  try {
    const db = await admin();
    const { data } = await db.from("payload_cache").select("data").eq("id", ID).maybeSingle();
    const payload = data?.data as unknown as LiveCards | null | undefined;
    return payload?.fetchedAt ? payload : null;
  } catch {
    return null;
  }
}

function refresh(prev: LiveCards | null): Promise<LiveCards> {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const today = await fetchDay("today");
      await wait(1_200);
      const tomorrow = await fetchDay("tomorrow"); // sequential: the free plan rate-limits parallel calls
      const d: LiveCards = {
        fetchedAt: new Date().toISOString(),
        meetings: mapRacecards([...today, ...tomorrow]),
        error: null,
      };
      mem = d;
      try {
        const db = await admin();
        await db
          .from("payload_cache")
          .upsert({ id: ID, data: d as unknown as NonNullable<Json>, updated_at: d.fetchedAt });
      } catch {
        /* memory only */
      }
      return d;
    } catch {
      if (prev)
        return (mem = {
          ...prev,
          error: "The Racing API did not answer; showing the last racecards received",
        });
      // Remember the failure briefly (TTL minus 5 min) so visitors don't hammer the API.
      return (mem = {
        fetchedAt: new Date(Date.now() - TTL + 5 * 60_000).toISOString(),
        meetings: [],
        error: "The Racing API did not answer",
      });
    }
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

export async function loadLiveCards(): Promise<LiveCards> {
  if (!mem) mem = await readStored();
  if (mem && Date.now() - Date.parse(mem.fetchedAt) < TTL) return mem;
  return refresh(mem);
}
