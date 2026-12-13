#!/usr/bin/env python3
"""Rebuilds src/lib/live/energy/prices.data.json from the official DESNZ spreadsheets.

Run after each DESNZ release (python3 scripts/build-energy-prices.py). Every value is copied from a
published cell; nothing is estimated, joined across methodologies or filled in.
"""
import io, json, re, sys, urllib.request, warnings
import openpyxl
warnings.filterwarnings("ignore")

API = "https://www.gov.uk/api/content/government/statistical-data-sets/"
PAGE = "https://www.gov.uk/government/statistical-data-sets/"

def attachments(slug):
    j = json.load(urllib.request.urlopen(API + slug, timeout=60))
    return {a["title"]: a["url"] for a in j["details"]["attachments"]}

def book(url):
    return openpyxl.load_workbook(io.BytesIO(urllib.request.urlopen(url, timeout=120).read()), read_only=True, data_only=True)

def rows(wb, sheet):
    return [list(r) for r in wb[sheet].iter_rows(values_only=True)]

def find(atts, code):
    hit = [u for t, u in atts.items() if code in t]
    if len(hit) != 1: sys.exit(f"expected one attachment for {code}, found {len(hit)}")
    return hit[0]

def iso(dmy):
    m = re.search(r"(\d{2})/(\d{2})/(\d{4})", dmy or "")
    return f"{m.group(3)}-{m.group(2)}-{m.group(1)}" if m else None

def cover(wb, name="Cover Sheet"):
    c = [str(r[0]) for r in rows(wb, name) if r and r[0]]
    pub = next((x for x in c if x.startswith("Publication date")), None)
    nxt = next((x for x in c if x.startswith("Next update")), None)
    per = next((x for x in c if x.startswith("Data period")), None)
    return {"published": iso(pub), "nextUpdate": iso(nxt), "dataPeriod": per.split(":", 1)[1].strip() if per else None}

def header(rs):
    i = next(i for i, r in enumerate(rs) if r and str(r[0]).strip() == "Year")
    return i, [str(c).strip() if c is not None else "" for c in rs[i]]

def col(hdr, start):
    hit = [i for i, h in enumerate(hdr) if h.startswith(start)]
    if len(hit) != 1: sys.exit(f"expected one column starting {start!r}, found {len(hit)}")
    return hit[0]

def num(v):
    return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else None

def annual(rs, column, scale=1.0, where=None):
    i, hdr = header(rs)
    c = col(hdr, column)
    out = []
    for r in rs[i + 1:]:
        if not r or r[0] is None or not re.fullmatch(r"\d{4}", str(r[0]).strip()): continue
        if where and not where(r): continue
        v = num(r[c])
        if v is not None: out.append([int(str(r[0]).strip()), round(v * scale, 4)])
    if len(out) < 5 or len({y for y, _ in out}) != len(out): sys.exit(f"unexpected series for {column!r}: {len(out)} rows")
    return out

dom = attachments("annual-domestic-energy-price-statistics")
non = attachments("gas-and-electricity-prices-in-the-non-domestic-sector")
hist = attachments("historical-electricity-data")
DOM_URL, NON_URL, HIST_URL = PAGE + "annual-domestic-energy-price-statistics", PAGE + "gas-and-electricity-prices-in-the-non-domestic-sector", PAGE + "historical-electricity-data"
series = []

def add(id, group, fuel, label, unit, points, table, title, url, meta, coverage, basis, **extra):
    series.append({"id": id, "group": group, "fuel": fuel, "label": label, "unit": unit, "frequency": "annual", "points": points,
                   "publisher": "DESNZ", "table": table, "tableTitle": " ".join(str(title).split()), "url": url, "coverage": coverage, "basis": basis, **meta, **extra})

uk = lambda r: str(r[1]).strip() == "United Kingdom"

wb = book(find(dom, "QEP 2.2.1")); m = cover(wb); rs = rows(wb, "2.2.1")
add("hh-elec-bill", "household", "electricity", "Typical household electricity bill", "£ per year", annual(rs, "Overall: All Tariffs"), "QEP 2.2.1", rs[0][0], DOM_URL, m, "United Kingdom",
    "A typical-bill estimate at a fixed yearly consumption, cash terms, including VAT. Not the average of actual household bills.")
wb = book(find(dom, "QEP 2.3.1")); m = cover(wb); rs = rows(wb, "2.3.1")
add("hh-gas-bill", "household", "gas", "Typical household gas bill", "£ per year", annual(rs, "Overall: All Tariffs"), "QEP 2.3.1", rs[0][0], DOM_URL, m, "Not stated in the table title",
    "A typical-bill estimate at a fixed yearly consumption, cash terms, including VAT. Not the average of actual household bills.")
wb = book(find(dom, "QEP 2.2.4")); m = cover(wb); rs = rows(wb, "2.2.4")
add("hh-elec-unit", "household", "electricity", "Household electricity unit price", "pence per kWh", annual(rs, "Overall: Average variable unit price", 100, uk), "QEP 2.2.4", rs[0][0], DOM_URL, m, "United Kingdom",
    "Average variable unit price for standard electricity, all payment types, including VAT. Standing charges are shown separately.")
add("hh-elec-fixed", "household", "electricity", "Household electricity fixed cost", "£ per year", annual(rs, "Overall: Average fixed cost", 1, uk), "QEP 2.2.4", rs[0][0], DOM_URL, m, "United Kingdom",
    "Average yearly fixed cost such as standing charges, all payment types, including VAT.")
wb = book(find(dom, "QEP 2.3.4")); m = cover(wb); rs = rows(wb, "2.3.4")
add("hh-gas-unit", "household", "gas", "Household gas unit price", "pence per kWh", annual(rs, "Overall: Average variable unit price", 100, uk), "QEP 2.3.4", rs[0][0], DOM_URL, m, "United Kingdom",
    "Average variable unit price for gas, all payment types, including VAT. Standing charges are shown separately.")
add("hh-gas-fixed", "household", "gas", "Household gas fixed cost", "£ per year", annual(rs, "Overall: Average fixed cost", 1, uk), "QEP 2.3.4", rs[0][0], DOM_URL, m, "United Kingdom",
    "Average yearly fixed cost such as standing charges, all payment types, including VAT.")

wb = book(find(non, "non-domestic")); m = cover(wb, "Cover sheet"); rs = rows(wb, "3.4.2 (Annual inc CCL)")
notes = [str(r[0]) for r in rows(wb, "Notes") if r and r[0]]
bands = {"electricity": [], "gas": []}
nr = rows(wb, "Notes")
bi = next(i for i, r in enumerate(nr) if str(r[0] or "").startswith("Electricity: Bands Name"))
for r in nr[bi + 1:]:
    cells = [str(c).strip() if c is not None else "" for c in r[:4]] + [""] * 4
    if not cells[1] and not cells[3]: break
    if cells[0] and cells[1]: bands["electricity"].append([cells[0], cells[1]])
    if cells[2] and cells[3]: bands["gas"].append([cells[2], cells[3]])
if len(bands["electricity"]) != 7 or len(bands["gas"]) != 5: sys.exit("unexpected size bands")
BIZ = "Average price paid by non-domestic consumers under their contracts, including the Climate Change Levy, excluding VAT. Not a wholesale price, and businesses are not covered by the household price cap."
for fuel, names in (("electricity", ["Very Small", "Small", "Small/Medium", "Medium", "Large", "Very Large", "Extra Large", "Average"]), ("gas", ["Very Small", "Small", "Medium", "Large", "Very Large", "Average"])):
    for n in names:
        sid = f"biz-{'elec' if fuel == 'electricity' else 'gas'}-{n.lower().replace(' ', '-').replace('/', '-')}"
        add(sid, "business", fuel, f"Business {fuel} price, {'all sizes' if n == 'Average' else n.lower() + ' users'}", "pence per kWh",
            annual(rs, f"{fuel.capitalize()}: {n} (Pence"), "QEP 3.4.2", rs[0][0], NON_URL, m, "United Kingdom", BIZ, band=n)

wb = book(find(hist, "Historical electricity data")); rs = rows(wb, "Supply, Availability & Consumpt")
cv = " ".join(str(r[0]) for r in rows(wb, "Cover Sheet") if r and r[0])
pm = re.search(r"published on \w+ (\d+)\w* (\w+) (\d{4})", cv)
MONTHS = {m: i + 1 for i, m in enumerate("January February March April May June July August September October November December".split())}
hm = {"published": f"{pm.group(3)}-{MONTHS[pm.group(2)]:02d}-{int(pm.group(1)):02d}" if pm else None, "nextUpdate": None, "dataPeriod": "Annual data to the latest full year"}
for sid, column, label in (("use-domestic", "Domestic consumption", "Household electricity consumption"), ("use-industrial", "Industrial consumption", "Industrial electricity consumption"),
                           ("use-other", "Other users consumption", "Commercial, public and other electricity consumption"), ("use-total", "Total consumption by final", "Electricity consumed by all final users")):
    add(sid, "consumption", "electricity", label, "TWh per year", annual(rs, column), "Electricity since 1920", rs[0][0], HIST_URL, hm, "United Kingdom",
        "Electricity delivered to final users in the year. Years before this series begins were recorded under different categories and are not joined on.")

out = {"builtAt": __import__("datetime").datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"), "bands": bands, "series": series}
json.dump(out, open("src/lib/live/energy/prices.data.json", "w"), ensure_ascii=False, separators=(",", ":"))
for s in series: print(f"{s['id']:22} {s['points'][0][0]}-{s['points'][-1][0]} last={s['points'][-1][1]:<10} pub={s['published']} next={s['nextUpdate']} | {s['tableTitle'][:70]}")
print(bands)
