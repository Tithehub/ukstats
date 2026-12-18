import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mic, Pause, Play, RefreshCw } from "lucide-react";
import {
  retryVoiceLines,
  setVoiceSettings,
  voiceDashboardQuery,
} from "@/lib/voice-admin.functions";

const cr = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 2 });
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    timeZone: "Europe/London",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const size = (b: number) =>
  b >= 1e9 ? `${(b / 1e9).toFixed(2)} GB` : `${(b / 1e6).toFixed(1)} MB`;
const STOPPED: Record<string, string> = {
  paused: "paused",
  day_limit: "today's limit reached",
  month_limit: "this month's limit reached",
  credits: "the voice service refused (credits)",
  rate: "the voice service asked to slow down",
  blocked: "waiting after a refusal",
};

/** Admin box: what the presenter's voice has cost, what is saved, and the limits and pause switch for new voicing. */
export function VoicePanel() {
  const qc = useQueryClient();
  const q = useQuery(voiceDashboardQuery);
  const save = useServerFn(setVoiceSettings),
    retry = useServerFn(retryVoiceLines);
  const d = q.data;
  const [form, setForm] = useState({ firstDayLimit: "40", dailyLimit: "8", monthlyLimit: "150" });
  const [msg, setMsg] = useState<string | null>(null);
  const firstDayLimit = d?.settings.firstDayLimit;
  const dailyLimit = d?.settings.dailyLimit;
  const monthlyLimit = d?.settings.monthlyLimit;
  useEffect(() => {
    if (firstDayLimit !== undefined && dailyLimit !== undefined && monthlyLimit !== undefined)
      setForm({
        firstDayLimit: String(firstDayLimit),
        dailyLimit: String(dailyLimit),
        monthlyLimit: String(monthlyLimit),
      });
  }, [firstDayLimit, dailyLimit, monthlyLimit]);
  const done = (text: string) => {
    setMsg(text);
    void qc.invalidateQueries({ queryKey: voiceDashboardQuery.queryKey });
  };
  const m = useMutation({
    mutationFn: (paused: boolean) =>
      save({
        data: {
          paused,
          firstDayLimit: Number(form.firstDayLimit),
          dailyLimit: Number(form.dailyLimit),
          monthlyLimit: Number(form.monthlyLimit),
        },
      }),
    onSuccess: (r, paused) =>
      done(
        r.ok
          ? paused
            ? "Saved — no new lines will be voiced. Saved clips keep playing."
            : "Saved."
          : "Couldn't save — please try again.",
      ),
    onError: () => setMsg("Couldn't save — please try again."),
  });
  const r = useMutation({
    mutationFn: () => retry(),
    onSuccess: () => done("Those lines can be tried again."),
    onError: () => setMsg("Couldn't change those lines."),
  });
  if (!d) return null;
  const { stats, settings, plan } = d;
  const running = !!d.lastRun && Date.now() - Date.parse(d.lastRun) < 15 * 60_000;
  const next = running
    ? new Date(Math.ceil((Date.now() + 1000) / 300_000) * 300_000).toISOString()
    : null;
  const rows: [string, string][] = [
    ["Credits used today", `${cr(stats.today)} of ${cr(d.dayLimit)}`],
    ["Credits used this month", `${cr(stats.month)} of ${cr(settings.monthlyLimit)}`],
    [
      "Allowance left",
      `${cr(Math.max(0, Math.min(d.dayLimit - stats.today, settings.monthlyLimit - stats.month)))} today · ${cr(Math.max(0, settings.monthlyLimit - stats.month))} this month`,
    ],
    ["Clips made in total", String(stats.made)],
    [
      "Saved clips ready to play",
      `${stats.ready} (${Math.round(stats.seconds / 60)} min of speech)`,
    ],
    [
      "Lines waiting for a voice",
      plan
        ? `${plan.pending} of ${plan.needed} due in the next three hours`
        : "Couldn't be worked out just now",
    ],
    [
      "Lines already saved",
      plan && plan.needed
        ? `${Math.round((plan.ready / plan.needed) * 100)}% of the lines due on air`
        : "—",
    ],
    [
      "Failed or uncertain lines",
      `${stats.failed} failed · ${stats.unknown} uncertain${stats.making ? ` · ${stats.making} being made` : ""}`,
    ],
    ["Storage used", size(stats.bytes)],
    [
      "Last run",
      d.lastRun
        ? `${when(d.lastRun)} — ${d.lastVoiced} voiced${d.stopped ? `, stopped: ${STOPPED[d.stopped] ?? d.stopped}` : ""}`
        : "Never",
    ],
    [
      "Next run",
      next
        ? when(next)
        : "Not scheduled — voicing ahead of air time is switched off until you approve it",
    ],
  ];
  const field = (k: keyof typeof form, label: string) => (
    <label className="flex flex-col gap-1 text-sm">
      {label}
      <input
        type="number"
        min={0}
        step="0.5"
        inputMode="decimal"
        value={form[k]}
        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
        className="min-h-11 w-full rounded-lg border border-night-line bg-night px-3 tabular-nums"
      />
    </label>
  );
  return (
    <section className="mt-8 rounded-xl border border-night-line bg-night-panel p-5">
      <h2 className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-night-muted">
        <Mic className="h-4 w-4" aria-hidden /> Presenter voice
      </h2>
      <p className="mt-2 text-sm text-night-muted">
        Each line is voiced once and the saved clip is replayed to everyone. Visitors can never
        cause a line to be voiced. The limits are ceilings, not targets.
      </p>
      {settings.paused ? (
        <p className="mt-3 rounded-lg border border-ageing/60 px-3 py-2 text-sm text-ageing">
          New voicing is paused. Saved clips keep playing.
        </p>
      ) : null}
      {d.blockedUntil ? (
        <p className="mt-3 rounded-lg border border-overdue/60 px-3 py-2 text-sm text-overdue">
          {d.blockedWhy}. Nothing new is voiced until {when(d.blockedUntil)}.
        </p>
      ) : null}
      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-col border-b border-night-line/40 pb-2">
            <dt className="text-night-muted">{k}</dt>
            <dd className="tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <form
        className="mt-5 grid gap-3 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          setMsg(null);
          m.mutate(settings.paused);
        }}
      >
        {field("firstDayLimit", "First-day limit (credits)")}
        {field("dailyLimit", "Daily limit (credits)")}
        {field("monthlyLimit", "Monthly limit (credits)")}
        <div className="flex flex-wrap gap-2 sm:col-span-3">
          <button
            type="submit"
            disabled={m.isPending}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-electric px-4 font-medium text-night disabled:opacity-60"
          >
            {m.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} Save
            limits
          </button>
          <button
            type="button"
            disabled={m.isPending}
            onClick={() => {
              setMsg(null);
              m.mutate(!settings.paused);
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-night-line px-4 font-medium disabled:opacity-60"
          >
            {settings.paused ? (
              <Play className="h-4 w-4" aria-hidden />
            ) : (
              <Pause className="h-4 w-4" aria-hidden />
            )}{" "}
            {settings.paused ? "Resume new voicing" : "Pause all new voicing now"}
          </button>
          {stats.failed + stats.unknown > 0 ? (
            <button
              type="button"
              disabled={r.isPending}
              onClick={() => {
                setMsg(null);
                r.mutate();
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-night-line px-4 font-medium disabled:opacity-60"
            >
              <RefreshCw className="h-4 w-4" aria-hidden /> Allow failed lines to be tried again
            </button>
          ) : null}
        </div>
      </form>
      {msg ? (
        <p role="status" className="mt-2 text-sm text-night-muted">
          {msg}
        </p>
      ) : null}
    </section>
  );
}
