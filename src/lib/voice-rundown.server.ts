import { withPncFigures } from "./pnc-nationality";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { clipKey } from "./voice-clip-key";
import { creditsFor, londonDay, wavSeconds } from "./voice-budget";
import { readClip, removeClips } from "./voice-clips.server";
import {
  cacheTable,
  EMPTY_STATE,
  readVoiceConfig,
  SETTINGS_ROW,
  STATE_ROW,
  voiceLine,
  writeVoiceSettings,
  writeVoiceState,
  type VoiceState,
} from "./voice-studio.server";
import { parseVoiceSettings } from "./voice-budget";
import {
  sponsorLabel,
  upcomingCountryCodes,
  upcomingLines,
  WORLD,
  type AirLine,
} from "./voice-rundown";
import { regionFromPath, sponsorsForRegion, visibleSponsors } from "./sponsor-visibility";
import type { StatsPayload } from "./uk-stats";
import type { UnrestPayload } from "./unrest";
import type { ReportsPayload } from "./news-reports";
import type { CountryPayload } from "./countries";
import type { GoldTable } from "./gold";

/** Kept small so one run stays well inside the edge limits on time and outgoing requests. */
const MAX_LINES = 6,
  RUN_MS = 40_000,
  KEEP_DAYS = 14;
export interface TickReport {
  at: string;
  dry: boolean;
  needed: number;
  ready: number;
  pending: number;
  voiced: number;
  stopped: string | null;
}

/** The lines due on air, built from the figures already saved by the site — the screen reads the same saved figures. */
async function plan(
  now: Date,
): Promise<{ lines: AirLine[]; cfg: Awaited<ReturnType<typeof readVoiceConfig>> }> {
  const codes = upcomingCountryCodes(now);
  const ids = [
    "uk-stats",
    "unrest-v1",
    "news-reports-v1",
    SETTINGS_ROW,
    STATE_ROW,
    ...codes.map((c) => `country-${c}`),
  ];
  const [{ data: rows }, { data: sp }, gold] = await Promise.all([
    cacheTable().select("id, data").in("id", ids) as Promise<{
      data: { id: string; data: unknown }[] | null;
    }>,
    supabaseAdmin
      .from("sponsors")
      .select(
        "id,name,url,tagline,approved,active,paid,environment,starts_at,ends_at,kind,region,regions",
      )
      .limit(200),
    // Gold has no saved copy: use the table only if it answers quickly, otherwise leave those lines for a later run.
    Promise.race([
      import("./gold.server")
        .then((m) => m.goldReserves())
        .then((g): GoldTable | undefined => g.table ?? undefined)
        .catch(() => undefined),
      new Promise<undefined>((ok) => setTimeout(() => ok(undefined), 4_000)),
    ]),
  ]);
  const by = new Map((rows ?? []).map((r) => [r.id, r.data]));
  const savedStats = by.get("uk-stats") as StatsPayload | undefined;
  // Same snapshot cards the broadcast receives through loadUkStats, so both speak the same lines.
  const stats = savedStats ? withPncFigures(savedStats) : undefined,
    unrest = by.get("unrest-v1") as UnrestPayload | undefined,
    news = by.get("news-reports-v1") as ReportsPayload | undefined;
  const sponsors = sponsorsForRegion(
    visibleSponsors(sp ?? [], "live", now),
    regionFromPath(
      "/",
      WORLD.map((w) => w.code),
    ),
  ).map((r) => ({ name: r.name, label: sponsorLabel(r.url) }));
  const cfg = {
    settings: parseVoiceSettings(by.get(SETTINGS_ROW)),
    state: { ...EMPTY_STATE, ...((by.get(STATE_ROW) as Partial<VoiceState> | undefined) ?? {}) },
  };
  // No saved UK figures means the screen has nothing settled to read either: voice nothing rather than guess.
  if (!stats?.metrics?.length) return { lines: [], cfg };
  const lines = upcomingLines(
    {
      metrics: stats.metrics,
      warnings: unrest?.warnings ?? [],
      reports: news?.items ?? [],
      gold,
      sponsors,
      countries: Object.fromEntries(
        codes.map((c) => [c, by.get(`country-${c}`) as CountryPayload | undefined]),
      ),
    },
    now,
  );
  return { lines, cfg };
}

/** A line reserved long ago and never finished: if its clip was in fact saved, use it; otherwise mark it uncertain (it may have been charged) and leave it. */
async function settleStale(): Promise<void> {
  const { data } = await supabaseAdmin
    .from("voice_clips")
    .select("key, line")
    .eq("status", "making")
    .lt("claimed_at", new Date(Date.now() - 10 * 60_000).toISOString())
    .limit(5);
  for (const r of data ?? []) {
    const clip = await readClip(r.key).catch(() => null);
    const bytes = clip ? new Uint8Array(await clip.arrayBuffer()) : null;
    const seconds = bytes ? wavSeconds(bytes) : null;
    await supabaseAdmin
      .from("voice_clips")
      .update(
        bytes && seconds
          ? {
              status: "ready",
              seconds: Math.round(seconds * 100) / 100,
              bytes: bytes.length,
              credits: creditsFor(seconds, r.line.length + 70),
              ready_at: new Date().toISOString(),
            }
          : { status: "unknown", error: "No result recorded" },
      )
      .eq("key", r.key)
      .eq("status", "making");
  }
}

/** Clips nobody has needed for two weeks: mark them cleared first, then remove the files, so the ledger never points at a missing clip. */
async function clearUnused(): Promise<void> {
  const { data } = await supabaseAdmin
    .from("voice_clips")
    .select("key")
    .eq("status", "ready")
    .lt("last_needed_at", new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString())
    .limit(50);
  const keys = (data ?? []).map((r) => r.key);
  if (!keys.length) return;
  const { error } = await supabaseAdmin
    .from("voice_clips")
    .update({ status: "cleared" })
    .in("key", keys);
  if (!error) await removeClips(keys);
}

/** One run: work out the lines due on air, then (unless `dry`) voice the missing ones in air-time order within the limits. */
export async function voiceTick(opts: { dry?: boolean } = {}): Promise<TickReport> {
  const started = Date.now(),
    now = new Date(started),
    dry = !!opts.dry;
  const { lines, cfg } = await plan(now);
  const keys = await Promise.all(lines.map((l) => clipKey(l.text)));
  const { data: known, error } = await supabaseAdmin.rpc("voice_needed", {
    _keys: keys,
    _touch: !dry,
  });
  if (error) throw new Error(`voice ledger: ${error.message}`);
  const status = new Map((known ?? []).map((r) => [r.key, r.status]));
  const todo = lines.filter((_, i) => {
    const s = status.get(keys[i]!);
    return s === undefined || s === "failed" || s === "cleared";
  });
  const ready = keys.filter((k) => status.get(k) === "ready").length;
  const report: TickReport = {
    at: now.toISOString(),
    dry,
    needed: lines.length,
    ready,
    pending: lines.length - ready,
    voiced: 0,
    stopped: null,
  };
  if (dry) return report;
  try {
    await settleStale();
    if (cfg.settings.paused) {
      report.stopped = "paused";
      return report;
    }
    if (!cfg.settings.firstDay && todo.length) {
      cfg.settings = { ...cfg.settings, firstDay: londonDay(now) };
      await writeVoiceSettings(cfg.settings);
    }
    for (const l of todo) {
      if (report.voiced >= MAX_LINES || Date.now() - started > RUN_MS) break;
      const r = await voiceLine(l.text, "job", cfg);
      if (r.outcome === "voiced") {
        report.voiced++;
        report.ready++;
        report.pending--;
      }
      if (
        r.stop ||
        r.outcome === "day_limit" ||
        r.outcome === "month_limit" ||
        r.outcome === "blocked" ||
        r.outcome === "paused"
      ) {
        report.stopped = r.stop ?? r.outcome;
        break;
      }
    }
    if (now.getUTCMinutes() < 5) await clearUnused();
    return report;
  } finally {
    // voiceLine may have recorded a stop (out of credits); keep that and add this run's totals.
    const latest = (await readVoiceConfig().catch(() => cfg)).state;
    await writeVoiceState({
      ...latest,
      lastRun: report.at,
      needed: report.needed,
      ready: report.ready,
      pending: report.pending,
      voiced: report.voiced,
      stopped: report.stopped,
    }).catch(() => undefined);
  }
}
