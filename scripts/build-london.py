#!/usr/bin/env python3
"""One-off build of the Living London scene data from OpenStreetMap (ODbL).

Inputs (Overpass JSON, `out tags geom`), fetched once and kept outside the project:
  buildings.json  way/relation building + building:part in the box below
  other.json      highways, rail bridges, parks, man_made=bridge outlines, River Thames centreline
  river.json      bank ways of the tidal Thames water relations
Output: london.json (decimetre integers around the middle of Westminster Bridge; x east, z south).
Run: python3 scripts/build-london.py /tmp/london  -> /tmp/london/london.json, then upload with lovable-assets.
"""
import json, math, random, sys
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree

D = sys.argv[1] if len(sys.argv) > 1 else "/tmp/london"
LAT0, LON0 = 51.50086, -0.12182
MLAT = 111320.0
MLON = 111320.0 * math.cos(math.radians(LAT0))
BBOX = (51.4880, -0.1420, 51.5180, -0.0800)

def loc(lat, lon):
    return ((lon - LON0) * MLON, -(lat - LAT0) * MLAT)

def pts(geom):
    return [loc(p["lat"], p["lon"]) for p in geom]

def dm(v):
    return int(round(v * 10))

def ring(poly, tol):
    p = poly.simplify(tol, preserve_topology=True)
    if p.is_empty or p.geom_type != "Polygon":
        p = poly
    c = list(p.exterior.coords)[:-1]
    out = []
    for x, z in c:
        out += [dm(x), dm(z)]
    return out

NAMED = {"white": 0xF2F2F2, "grey": 0x8A8A8A, "gray": 0x8A8A8A, "black": 0x222222, "red": 0xA03A2E, "brown": 0x7A5A44,
         "yellow": 0xD9C36A, "green": 0x4F7A55, "blue": 0x3C5F9A, "beige": 0xD9CDB0, "silver": 0xB8BCC2, "cream": 0xE8DFC8,
         "orange": 0xC9763A, "tan": 0xC8B08A, "darkgrey": 0x555555, "lightgrey": 0xC8C8C8, "maroon": 0x6A2A2A, "pink": 0xD9A6A6}

def colour(v):
    if not v:
        return -1
    v = v.strip().lower().replace(" ", "").replace("_", "")
    if v.startswith("#"):
        h = v[1:]
        if len(h) == 3:
            h = "".join(ch * 2 for ch in h)
        try:
            return int(h[:6], 16)
        except ValueError:
            return -1
    return NAMED.get(v, -1)

def num(v):
    if v is None:
        return None
    try:
        return float(str(v).replace("m", "").replace(",", ".").split(";")[0].strip())
    except ValueError:
        return None

ROOF = {"flat": 0, "pyramidal": 1, "dome": 2, "onion": 2, "gabled": 3, "hipped": 4, "mansard": 4, "half-hipped": 4,
        "skillion": 5, "round": 6, "cone": 1, "gambrel": 3, "saltbox": 3}

b_el = json.load(open(f"{D}/buildings.json"))["elements"]
o_el = json.load(open(f"{D}/other.json"))["elements"]
r_el = json.load(open(f"{D}/river.json"))["elements"]

# ---- river -----------------------------------------------------------------
x0, z1 = loc(BBOX[0], BBOX[1]); x1, z0 = loc(BBOX[2], BBOX[3])
frame = box(min(x0, x1), min(z0, z1), max(x0, x1), max(z0, z1))
bank_lines = [LineString(pts(e["geometry"])) for e in r_el if e["type"] == "way" and len(e.get("geometry", [])) > 1]
centre = [e for e in o_el if e.get("tags", {}).get("waterway") == "river" and e["tags"].get("name") == "River Thames"]
centre.sort(key=lambda e: -len(e["geometry"]))
centre_line = LineString(pts(centre[0]["geometry"]))
merged = unary_union(bank_lines + [frame.exterior])
faces = list(polygonize(merged))
samples = [centre_line.interpolate(d) for d in range(0, int(centre_line.length), 25)]
samples = [p for p in samples if frame.contains(p)]
river = unary_union([f for f in faces if any(f.contains(p) for p in samples)])
print("river area ha", round(river.area / 1e4), "faces", len(faces))
land = frame.difference(river.buffer(0))
land_polys = [g for g in (land.geoms if land.geom_type == "MultiPolygon" else [land]) if g.area > 2000]

# ---- buildings -------------------------------------------------------------
def polys_of(e):
    if e["type"] == "way":
        g = e.get("geometry") or []
        if len(g) < 4:
            return []
        p = Polygon(pts(g))
        return [p if p.is_valid else p.buffer(0)]
    lines = [LineString(pts(m["geometry"])) for m in e.get("members", []) if m.get("role") != "inner" and len(m.get("geometry", [])) > 1]
    inner = [LineString(pts(m["geometry"])) for m in e.get("members", []) if m.get("role") == "inner" and len(m.get("geometry", [])) > 1]
    out = list(polygonize(unary_union(lines))) if lines else []
    holes = unary_union(list(polygonize(unary_union(inner)))) if inner else None
    if holes is not None:
        out = [p.difference(holes) for p in out]
    flat = []
    for p in out:
        flat += list(p.geoms) if p.geom_type == "MultiPolygon" else [p]
    return [p for p in flat if p.geom_type == "Polygon" and not p.is_empty]

EYE = Point(loc(51.50332, -0.11962)); TOWER = Point(loc(51.50070, -0.12457))
EYE_COLOURS = {"white", "#dddddd", "#cccccc", "#eeaa22", "grey"}
EYE_IDS = {204068874, 1133007198, 153273222}
palace = None
for e in b_el:
    if e["type"] == "relation" and e["id"] == 1567699:
        palace = unary_union(polys_of(e)).buffer(6)

feats = []
for e in b_el:
    t = e.get("tags", {})
    part = t.get("building:part") not in (None, "no")
    for p in polys_of(e):
        if p.is_empty or p.area < 1.5:
            continue
        feats.append((e, t, part, p))

parts = [f[3] for f in feats if f[2]]
tree = STRtree(parts)
out_b = []
skipped = 0
for e, t, part, p in feats:
    c = p.centroid
    r = math.hypot(c.x, c.y)
    if c.distance(TOWER) < 10.5:
        continue  # Elizabeth Tower is modelled by hand
    if c.distance(EYE) < 85 and (e["id"] in EYE_IDS or t.get("building:colour") in EYE_COLOURS or (part and num(t.get("min_height")) and t.get("building:material") == "glass")):
        continue  # so is the London Eye
    if not part:
        covered = 0.0
        for i in tree.query(p):
            q = parts[i]
            if q.intersects(p):
                covered += q.intersection(p).area
        if covered > 0.5 * p.area:
            skipped += 1
            continue
    h = num(t.get("height"))
    lv = num(t.get("building:levels"))
    rh = num(t.get("roof:height"))
    rs = ROOF.get(t.get("roof:shape", "flat"), 0)
    if h is None:
        if lv is not None:
            h = lv * 3.3 + (rh or 0) + 1.0
        elif part:
            h = 6.0
        else:
            h = 11.0 + (e["id"] % 9)
    mh = num(t.get("min_height"))
    if mh is None:
        ml = num(t.get("building:min_level"))
        mh = ml * 3.3 if ml else 0.0
    mh = max(mh, 0.0)
    if h - mh < 0.15:
        continue
    if r > 2600 and not (h >= 28 or p.area >= 1500):
        continue
    if r > 1500 and not (h >= 12 or p.area >= 250):
        continue
    if r > 900 and p.area < 12:
        continue
    if rs and rh is None:
        w = math.sqrt(p.area)
        rh = min(h - mh, {1: w * 0.6, 2: w * 0.5, 3: 3.0, 4: 3.0, 5: 1.5, 6: w * 0.3}.get(rs, 0))
    rh = min(rh or 0.0, h - mh)
    kind = 0
    if palace is not None and palace.contains(c):
        kind = 1
    elif t.get("building:material") == "glass" or (h >= 70 and t.get("building:colour") is None):
        kind = 2
    elif t.get("building") in ("cathedral", "church", "chapel") or t.get("building:material") in ("stone", "sandstone", "limestone"):
        kind = 1
    out_b.append([ring(p, 0.25 if r < 900 else 0.8), dm(h), dm(mh), rs, dm(rh), colour(t.get("building:colour")), colour(t.get("roof:colour")), kind])
print("buildings", len(out_b), "outlines replaced by parts", skipped)

# ---- roads, bridges, parks --------------------------------------------------
HALF = {"motorway": 8, "trunk": 7.5, "primary": 6.5, "secondary": 5.5, "tertiary": 4.5, "residential": 3.2, "unclassified": 3.2}
roads = []
wb_lines = []
for e in o_el:
    t = e.get("tags", {})
    hw = t.get("highway")
    if hw not in HALF or t.get("tunnel") or len(e.get("geometry", [])) < 2:
        continue
    line = LineString(pts(e["geometry"]))
    if t.get("name") == "Westminster Bridge" and t.get("bridge"):
        wb_lines.append(line)
    if line.distance(Point(0, 0)) > 1700:
        continue
    line = line.simplify(0.4)
    flat = []
    for x, z in line.coords:
        flat += [dm(x), dm(z)]
    lanes = 2 if t.get("oneway") == "yes" else 1
    roads.append([dm(HALF[hw]), 1 if t.get("bridge") else 0, hw in ("trunk", "primary") and 1 or 0, flat])

bridges = []
for e in o_el:
    t = e.get("tags", {})
    if t.get("man_made") != "bridge" or len(e.get("geometry", [])) < 4:
        continue
    p = Polygon(pts(e["geometry"])).buffer(0)
    if p.is_empty or p.geom_type != "Polygon" or not p.intersects(river) or p.intersection(river).area < 300:
        continue
    rect = p.minimum_rotated_rectangle
    c = list(rect.exterior.coords)
    e1 = LineString([c[0], c[1]]); e2 = LineString([c[1], c[2]])
    if e1.length >= e2.length:
        a = ((c[0][0] + c[3][0]) / 2, (c[0][1] + c[3][1]) / 2); b = ((c[1][0] + c[2][0]) / 2, (c[1][1] + c[2][1]) / 2); width = e2.length
    else:
        a = ((c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2); b = ((c[2][0] + c[3][0]) / 2, (c[2][1] + c[3][1]) / 2); width = e1.length
    axis = LineString([a, b])
    over = axis.intersection(river)
    piers = []
    if not over.is_empty:
        segs = list(over.geoms) if over.geom_type.startswith("Multi") else [over]
        for s in segs:
            n = max(1, int(s.length // 55))
            for i in range(1, n + 1):
                q = s.interpolate(s.length * i / (n + 1))
                piers += [dm(q.x), dm(q.y)]
    hand = p.contains(Point(0, 0))
    bridges.append({"name": t.get("name") or ("Westminster Bridge" if hand else ""), "hand": hand, "ring": ring(p, 0.4),
                    "axis": [dm(a[0]), dm(a[1]), dm(b[0]), dm(b[1])], "width": dm(width), "piers": piers})
print("bridges", [(b["name"], b["width"] / 10, len(b["piers"]) // 2) for b in bridges])

parks = []
trees = []
random.seed(7)
for e in o_el:
    t = e.get("tags", {})
    if t.get("leisure") not in ("park", "garden") or len(e.get("geometry", [])) < 4:
        continue
    p = Polygon(pts(e["geometry"])).buffer(0)
    if p.is_empty or p.geom_type != "Polygon" or p.area < 150 or p.centroid.distance(Point(0, 0)) > 2600:
        continue
    p = p.difference(river)
    if p.is_empty or p.geom_type != "Polygon":
        continue
    parks.append(ring(p, 0.8))
    if p.centroid.distance(Point(0, 0)) < 1900:
        minx, miny, maxx, maxy = p.bounds
        want = min(260, int(p.area / 260))
        tries = 0
        while want > 0 and tries < 4000:
            tries += 1
            q = Point(random.uniform(minx, maxx), random.uniform(miny, maxy))
            if p.contains(q) and p.exterior.distance(q) > 2.5:
                trees += [dm(q.x), dm(q.y)]
                want -= 1
print("parks", len(parks), "trees", len(trees) // 2, "roads", len(roads))

from shapely.ops import linemerge
wbm = linemerge(wb_lines)
wbl = max(wbm.geoms, key=lambda g: g.length) if wbm.geom_type.startswith("Multi") else wbm
over = wbl.intersection(river.buffer(12))
over = max(over.geoms, key=lambda g: g.length) if over.geom_type.startswith("Multi") else over
wb = [dm(v) for v in (*over.coords[0], *over.coords[-1])]
print("westminster bridge", wb, round(over.length))
cl = centre_line.intersection(frame.buffer(-40)).simplify(3)
if cl.geom_type != "LineString":
    cl = max(cl.geoms, key=lambda g: g.length)
out = {
    "source": "© OpenStreetMap contributors, ODbL 1.0",
    "buildings": out_b,
    "land": [ring(g, 0.6) for g in land_polys],
    "roads": roads,
    "bridges": bridges,
    "parks": parks,
    "trees": trees,
    "river": [v for x, z in cl.coords for v in (dm(x), dm(z))],
    "frame": [dm(v) for v in frame.bounds],
    "westminsterBridge": wb,
}
json.dump(out, open(f"{D}/london.json", "w"), separators=(",", ":"))
import os
print("bytes", os.path.getsize(f"{D}/london.json"))
