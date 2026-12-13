#!/usr/bin/env python3
"""Rebuilds src/lib/audience-quality.data.ts from the site's own visit records (lovable project analytics).
Run in the Lovable sandbox:  python3 scripts/build-audience.py 2026-11-13 2026-12-13 2026-12-13T19:40:00
Arguments: period start (inclusive), period end (exclusive), moment the broadcast became the home page.
Everything written is a count from the records. Nothing is estimated, and country is never used to decide what a visit is."""
import json, subprocess, sys, statistics as st, collections as C, datetime as dt

UTC = dt.timezone.utc
START = dt.datetime.fromisoformat(sys.argv[1]).replace(tzinfo=UTC)
END = dt.datetime.fromisoformat(sys.argv[2]).replace(tzinfo=UTC)
LIVE_FROM = dt.datetime.fromisoformat(sys.argv[3]).replace(tzinfo=UTC)
NOW = dt.datetime.now(UTC).replace(microsecond=0)
ENGAGED_MS = 30_000

def run(sql, a, b):
    import time
    for _ in range(6):
        r = subprocess.run(["lovable", "project", "analytics", "sql", sql, "--from", a.strftime("%Y-%m-%dT%H:%M:%SZ"), "--to", b.strftime("%Y-%m-%dT%H:%M:%SZ"), "--limit", "10000", "--json"], capture_output=True, text=True)
        if r.returncode and "rate_limited" in r.stderr: time.sleep(25); continue
        break
    if r.returncode: sys.exit("analytics read refused: " + r.stderr[:400])
    rows = json.loads(r.stdout)["result"]["rows"]
    if len(rows) >= 10000: sys.exit("window too large: narrow the step")
    return rows

def windows(a, b, days=3):
    while a < b:
        n = min(a + dt.timedelta(days=days), b); yield a, n; a = n

SEARCH = ("google.", "bing.com", "duckduckgo.com", "yahoo.", "baidu.", "ecosia.org", "search.brave.com", "yandex.")
SOCIAL = ("t.co", "x.com", "twitter.com", "facebook.com", "instagram.com", "bsky.app", "linkedin.com", "reddit.com", "youtube.com", "mastodon")
def channel(ref):
    if not ref: return "direct"
    if any(k in ref for k in SEARCH): return "search"
    if any(ref == k or ref.endswith("." + k) for k in SOCIAL): return "social"
    return "referral"

# ---- the period: one row per visit -------------------------------------------------
S = {}
for a, b in windows(START, END):
    for r in run("SELECT session_id, any(country) AS country, argMin(referrer_host,event_time) AS ref, count() AS views, max(is_bot) AS bot FROM page_views GROUP BY session_id", a, b):
        s = S.setdefault(r["session_id"], {"views": 0, "country": r["country"], "ref": r["ref"], "bot": False, "ms": 0, "clicks": 0})
        s["views"] += int(r["views"]); s["bot"] = s["bot"] or bool(r["bot"])
    for r in run("SELECT session_id, sum(engagement_time_ms) AS ms FROM page_engagement GROUP BY session_id", a, b):
        if r["session_id"] in S: S[r["session_id"]]["ms"] += int(r["ms"])
    for r in run("SELECT session_id, count() AS clicks FROM element_clicks GROUP BY session_id", a, b):
        if r["session_id"] in S: S[r["session_id"]]["clicks"] += int(r["clicks"])

def engaged(s): return s["ms"] >= ENGAGED_MS or s["clicks"] > 0 or s["views"] > 1
allv = list(S.values()); known = [s for s in allv if s["bot"]]; rest = [s for s in allv if not s["bot"]]
eng = [s for s in rest if engaged(s)]
idle = [s for s in rest if s["ms"] == 0 and s["clicks"] == 0 and s["views"] == 1]
uk = [s for s in rest if s["country"] == "GB"]; uke = [s for s in uk if engaged(s)]
hrs = lambda rows: round(sum(s["ms"] for s in rows) / 3.6e6, 1)
ems = [s["ms"] for s in eng if s["ms"] > 0]
chan = C.Counter(channel(s["ref"]) for s in rest); chane = C.Counter(channel(s["ref"]) for s in eng)
ce = C.Counter(s["country"] for s in eng)

quality = {
    "from": START.date().isoformat(), "to": (END - dt.timedelta(days=1)).date().isoformat(), "readOn": NOW.date().isoformat(),
    "visits": len(allv), "pageViews": sum(s["views"] for s in allv),
    "knownAutomated": len(known), "noActivity": len(idle), "engaged": len(eng),
    "engagedBy": {"thirtySeconds": sum(s["ms"] >= ENGAGED_MS for s in rest), "clicked": sum(s["clicks"] > 0 for s in rest), "severalPages": sum(s["views"] > 1 for s in rest)},
    "foregroundHours": hrs(rest), "engagedMedianSeconds": round(st.median(ems) / 1000) if ems else 0,
    "uk": {"visits": len(uk), "pageViews": sum(s["views"] for s in uk), "engaged": len(uke), "fromSearch": sum(channel(s["ref"]) == "search" for s in uk), "foregroundHours": hrs(uk)},
    "international": {"visits": len(rest) - len(uk), "engaged": len(eng) - len(uke)},
    "channels": [[k, chan[k], chane[k]] for k in ("search", "social", "referral", "direct")],
    "engagedCountries": [[k, v] for k, v in ce.most_common(8)],
}

# ---- the broadcast: home page and watch pages since it went live ---------------------
PV = {}; buckets = C.defaultdict(set)
BPATH = "(url_path = '/' OR url_path LIKE '/live/%/watch')"
for a, b in windows(LIVE_FROM, NOW):
    for r in run(f"SELECT page_view_id, any(session_id) AS sid, any(url_path) AS path, any(country) AS cc FROM page_views WHERE is_bot = false AND {BPATH} GROUP BY page_view_id", a, b):
        PV[r["page_view_id"]] = {"sid": r["sid"], "path": r["path"], "country": r["cc"], "ms": 0}
    for r in run("SELECT page_view_id, any(session_id) AS sid, toStartOfFiveMinutes(event_time) AS t, sum(engagement_time_ms) AS ms FROM page_engagement WHERE is_bot = false GROUP BY page_view_id, t", a, b):
        p = PV.get(r["page_view_id"])
        if p: p["ms"] += int(r["ms"]); buckets[r["t"]].add(r["sid"])
watched = [p for p in PV.values() if p["ms"] > 0]
wms = sorted(p["ms"] for p in watched)
ch = C.Counter(("Main UKStats LIVE" if p["path"] == "/" else p["path"].split("/")[2].capitalize() + " LIVE") for p in watched)
events = {}
for a, b in windows(LIVE_FROM, NOW):
    for r in run("SELECT event_name, count() AS n FROM custom_events WHERE is_bot = false AND startsWith(event_name, 'project.') GROUP BY event_name", a, b):
        events[r["event_name"]] = events.get(r["event_name"], 0) + int(r["n"])
broadcast = {
    "since": LIVE_FROM.strftime("%Y-%m-%dT%H:%M:%SZ"), "readAt": NOW.strftime("%Y-%m-%dT%H:%M:%SZ"),
    "opened": len(PV), "watched": len(watched),
    "watchHours": round(sum(wms) / 3.6e6, 1), "averageSeconds": round(st.mean(wms) / 1000) if wms else 0, "medianSeconds": round(st.median(wms) / 1000) if wms else 0,
    "peakTogether": max((len(v) for v in buckets.values()), default=0),
    "ukWatched": sum(p["country"] == "GB" for p in watched),
    "channels": [[k, v] for k, v in ch.most_common()],
    "menuOpened": events.get("project.control_centre_opened", 0), "figuresOpened": events.get("project.figure_opened", 0),
    "sponsorShown": events.get("project.sponsor_shown", 0), "sponsorClicks": events.get("project.sponsor_click", 0),
}

# ---- the sales funnel: measured clicks over the period up to now ---------------------------
fun = {}
for a, b in windows(START, NOW, 6):
    for r in run("SELECT event_name, count() AS n, uniqExact(session_id) AS v FROM custom_events WHERE is_bot = false AND event_name IN ('project.product_selected','project.checkout_started','project.enquiry_sent','project.nav_destination_selected','project.sponsor_click') GROUP BY event_name", a, b):
        e = fun.setdefault(r["event_name"].split(".")[1], [0, 0]); e[0] += int(r["n"]); e[1] += int(r["v"])
    for r in run("SELECT url_path, uniqExact(session_id) AS v FROM page_views WHERE is_bot = false AND url_path IN ('/advertise','/rent','/reports','/sponsors','/embed') GROUP BY url_path", a, b):
        e = fun.setdefault("page:" + r["url_path"], [0, 0]); e[0] += int(r["v"]); e[1] += int(r["v"])
funnel = {"from": START.date().isoformat(), "readAt": NOW.strftime("%Y-%m-%dT%H:%M:%SZ"), "rows": [[k, v[0]] for k, v in sorted(fun.items())]}

out = f"""// Written by scripts/build-audience.py from the site's own visit records. Do not edit by hand: re-run the script.
// Every number is a count from the records for the stated period; none is an estimate.
export const AUDIENCE_QUALITY = {json.dumps(quality, indent=2)} as const;

/** Viewing of the live broadcast on the website (home page and the section watch pages), from the day it became the home page. */
export const BROADCAST_VIEWING = {json.dumps(broadcast, indent=2)} as const;

/** Visits to the sales pages and measured clicks on the way to buying. Events exist only from the version that introduced them. */
export const FUNNEL_READING = {json.dumps(funnel, indent=2)} as const;
"""
open("src/lib/audience-quality.data.ts", "w").write(out)
print(out)
