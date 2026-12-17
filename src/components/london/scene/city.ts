import * as THREE from "three";
import { toLocal } from "@/lib/london/geo";
import type { LondonData, RawBuilding } from "./data";

/** Wall/roof classes read by the facade shader. */
const WALL = 0,
  STONE = 1,
  GLASS = 2,
  ROOF = 3;

const PALETTE = [0xd6cfbf, 0xb39a6c, 0x8c4c3c, 0x9b9a94, 0x6d5b4d, 0xe3dfd4, 0xa9825e, 0xc2b8a3];
const ROOF_COL = [0x4b4e53, 0x5a5d60, 0x3f4245, 0x676a6c];

// Simplified silhouettes for the Canary Wharf towers, which lie east of the mapped box. Real positions and heights; plain shapes.
const CANARY: [lat: number, lon: number, h: number, side: number, pyramid: number][] = [
  [51.5049, -0.0195, 235, 56, 40],
  [51.5054, -0.0175, 200, 52, 0],
  [51.5035, -0.0178, 200, 50, 0],
  [51.5031, -0.0257, 233, 36, 0],
  [51.5046, -0.0263, 220, 34, 0],
  [51.5007, -0.0172, 215, 32, 0],
  [51.5022, -0.0155, 205, 34, 0],
  [51.5058, -0.0222, 150, 44, 0],
  [51.5041, -0.0222, 153, 44, 0],
  [51.5063, -0.0195, 156, 40, 0],
  [51.5028, -0.0205, 140, 44, 0],
  [51.5015, -0.0195, 160, 36, 0],
];

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

class Buf {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  uvw: number[] = [];
  idx: number[] = [];
  n = 0;
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: THREE.Color, seed: number, u: number, v: number, k: number) {
    this.pos.push(x, y, z);
    this.nor.push(nx * 127, ny * 127, nz * 127, 0);
    this.col.push(c.r * 255, c.g * 255, c.b * 255, seed * 255);
    this.uvw.push(u, v, k);
    return this.n++;
  }
  tri(a: number, b: number, c: number) {
    this.idx.push(a, b, c);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(this.nor), 4, true));
    g.setAttribute("color", new THREE.BufferAttribute(new Uint8Array(this.col), 4, true));
    g.setAttribute("aUvw", new THREE.Float32BufferAttribute(this.uvw, 3));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
}

const cWall = new THREE.Color(),
  cRoof = new THREE.Color();

function addBuilding(b: Buf, ringM: number[], h: number, minH: number, roof: number, roofH: number, wallHex: number, roofHex: number, kind: number, id: number) {
  const n = ringM.length / 2;
  if (n < 3) return;
  // make the ring counter-clockwise seen from above (x east, z south): outward normals then point away from the building
  let area = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += (ringM[i * 2] as number) * (ringM[j * 2 + 1] as number) - (ringM[j * 2] as number) * (ringM[i * 2 + 1] as number);
  }
  const X: number[] = [],
    Z: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = area > 0 ? i : n - 1 - i;
    X.push(ringM[k * 2] as number);
    Z.push(ringM[k * 2 + 1] as number);
  }
  const seed = hash(id);
  const seed2 = hash(id * 3.7 + 1);
  cWall.setHex(wallHex >= 0 ? wallHex : kind === GLASS ? 0x7c93a6 : kind === STONE ? 0xcdb887 : (PALETTE[Math.floor(seed * PALETTE.length)] ?? 0xd6cfbf));
  if (wallHex < 0) cWall.multiplyScalar(0.86 + seed2 * 0.24);
  cRoof.setHex(roofHex >= 0 ? roofHex : (ROOF_COL[Math.floor(seed2 * ROOF_COL.length)] ?? 0x4b4e53));
  const wallTop = h - roofH;
  // longest edge gives the ridge direction
  let dx = 1,
    dz = 0,
    best = 0,
    cx = 0,
    cz = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ex = (X[j] as number) - (X[i] as number),
      ez = (Z[j] as number) - (Z[i] as number);
    const l = Math.hypot(ex, ez);
    if (l > best) {
      best = l;
      dx = ex / l;
      dz = ez / l;
    }
    cx += X[i] as number;
    cz += Z[i] as number;
  }
  cx /= n;
  cz /= n;
  let aMin = Infinity,
    aMax = -Infinity,
    pMin = Infinity,
    pMax = -Infinity;
  for (let i = 0; i < n; i++) {
    const rx = (X[i] as number) - cx,
      rz = (Z[i] as number) - cz;
    const a = rx * dx + rz * dz,
      p = -rx * dz + rz * dx;
    aMin = Math.min(aMin, a);
    aMax = Math.max(aMax, a);
    pMin = Math.min(pMin, p);
    pMax = Math.max(pMax, p);
  }
  const top: number[] = [];
  for (let i = 0; i < n; i++) {
    if (roof === 5 && roofH > 0) {
      const p = -((X[i] as number) - cx) * dz + ((Z[i] as number) - cz) * dx;
      top.push(wallTop + (roofH * (p - pMin)) / Math.max(0.01, pMax - pMin));
    } else top.push(wallTop);
  }
  // walls
  const wk = kind === GLASS ? GLASS : kind === STONE ? STONE : WALL;
  let u = seed * 40;
  if (wallTop - minH > 0.05 || roof === 5)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const x0 = X[i] as number,
        z0 = Z[i] as number,
        x1 = X[j] as number,
        z1 = Z[j] as number;
      const ex = x1 - x0,
        ez = z1 - z0;
      const l = Math.hypot(ex, ez);
      if (l < 0.02) continue;
      const nx = -ez / l,
        nz = ex / l;
      // sign: for a counter-clockwise ring in (x, z-south) the outward normal is (ez, -ex)/l
      const ox = -nx,
        oz = -nz;
      const a = b.v(x0, minH, z0, ox, 0, oz, cWall, seed, u, 0, wk);
      const c = b.v(x1, minH, z1, ox, 0, oz, cWall, seed, u + l, 0, wk);
      const d = b.v(x1, top[j] as number, z1, ox, 0, oz, cWall, seed, u + l, (top[j] as number) - minH, wk);
      const e = b.v(x0, top[i] as number, z0, ox, 0, oz, cWall, seed, u, (top[i] as number) - minH, wk);
      b.tri(a, d, c);
      b.tri(a, e, d);
      u += l;
    }
  // roof
  if (roof === 0 || roof === 5 || roofH <= 0.05) {
    const contour = X.map((x, i) => new THREE.Vector2(x, Z[i] as number));
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    const base = b.n;
    const ny = 1;
    for (let i = 0; i < n; i++) b.v(X[i] as number, top[i] as number, Z[i] as number, 0, ny, 0, cRoof, seed, X[i] as number, Z[i] as number, ROOF);
    for (const t of tris) b.tri(base + (t[0] as number), base + (t[2] as number), base + (t[1] as number));
    return;
  }
  if (roof === 2) {
    // dome: rings shrinking towards the centre
    const steps = 5;
    let prev: number[] = X.map((x, i) => b.v(x, wallTop, Z[i] as number, (x - cx) * 0.2, 0.3, ((Z[i] as number) - cz) * 0.2, cRoof, seed, 0, 0, ROOF));
    for (let s = 1; s <= steps; s++) {
      const th = (s / steps) * (Math.PI / 2);
      const sc = Math.cos(th),
        y = wallTop + roofH * Math.sin(th);
      if (s === steps) {
        const apex = b.v(cx, y, cz, 0, 1, 0, cRoof, seed, 0, 0, ROOF);
        for (let i = 0; i < n; i++) b.tri(prev[i] as number, apex, prev[(i + 1) % n] as number);
        break;
      }
      const cur: number[] = [];
      for (let i = 0; i < n; i++) {
        const rx = (X[i] as number) - cx,
          rz = (Z[i] as number) - cz;
        const l = Math.hypot(rx, rz) || 1;
        cur.push(b.v(cx + rx * sc, y, cz + rz * sc, (rx / l) * sc, Math.sin(th), (rz / l) * sc, cRoof, seed, 0, 0, ROOF));
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        b.tri(prev[i] as number, cur[i] as number, cur[j] as number);
        b.tri(prev[i] as number, cur[j] as number, prev[j] as number);
      }
      prev = cur;
    }
    return;
  }
  // pyramidal, hipped, gabled, round: every eave point joins the nearest point of a ridge line
  const len = aMax - aMin,
    wid = pMax - pMin;
  const mid = (aMin + aMax) / 2;
  const half = roof === 1 ? 0 : roof === 4 ? Math.max(0, len / 2 - wid / 2) : len / 2;
  const pm = (pMin + pMax) / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ridge = (k: number): [number, number] => {
      const a = ((X[k] as number) - cx) * dx + ((Z[k] as number) - cz) * dz;
      const t = Math.min(mid + half, Math.max(mid - half, a));
      return [cx + dx * t - dz * pm, cz + dz * t + dx * pm];
    };
    const [rx0, rz0] = ridge(i);
    const [rx1, rz1] = ridge(j);
    const x0 = X[i] as number,
      z0 = Z[i] as number,
      x1 = X[j] as number,
      z1 = Z[j] as number;
    // face normal
    const ax = x1 - x0,
      az = z1 - z0,
      bx = rx0 - x0,
      by = roofH,
      bz = rz0 - z0;
    let nx = -(az * by),
      ny = az * bx - ax * bz,
      nz = ax * by;
    if (ny < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const a = b.v(x0, wallTop, z0, nx, ny, nz, cRoof, seed, x0, z0, ROOF);
    const c = b.v(x1, wallTop, z1, nx, ny, nz, cRoof, seed, x1, z1, ROOF);
    const d = b.v(rx0, h, rz0, nx, ny, nz, cRoof, seed, rx0, rz0, ROOF);
    b.tri(a, d, c);
    if (Math.hypot(rx1 - rx0, rz1 - rz0) > 0.02) {
      const e = b.v(rx1, h, rz1, nx, ny, nz, cRoof, seed, rx1, rz1, ROOF);
      b.tri(c, d, e);
    }
  }
}

export interface City {
  near: THREE.BufferGeometry;
  far: THREE.BufferGeometry;
  count: number;
}

/** Extrudes the mapped buildings. `reach` drops everything farther than that from the bridge. */
export function buildCity(data: LondonData, reach: number): City {
  const near = new Buf(),
    far = new Buf();
  let count = 0;
  const ring: number[] = [];
  data.buildings.forEach((raw: RawBuilding, i) => {
    const r = raw[0];
    ring.length = 0;
    let sx = 0,
      sz = 0;
    for (let k = 0; k < r.length; k++) {
      const v = (r[k] as number) / 10;
      ring.push(v);
      if (k % 2 === 0) sx += v;
      else sz += v;
    }
    const d = Math.hypot(sx / (r.length / 2), sz / (r.length / 2));
    if (d > reach) return;
    addBuilding(d < 1100 ? near : far, ring, raw[1] / 10, raw[2] / 10, raw[3], raw[4] / 10, raw[5], raw[6], raw[7], i + 1);
    count++;
  });
  if (reach > 5000)
    CANARY.forEach(([lat, lon, h, side, pyr], i) => {
      const [x, z] = toLocal(lat, lon);
      const s = side / 2;
      addBuilding(far, [x - s, z - s, x + s, z - s, x + s, z + s, x - s, z + s], h, 0, pyr ? 1 : 0, pyr, -1, -1, GLASS, 90000 + i);
    });
  return { near: near.geometry(), far: far.geometry(), count };
}

const ringShape = (r: number[]): THREE.Shape => {
  const s = new THREE.Shape();
  for (let i = 0; i < r.length; i += 2) {
    const x = (r[i] as number) / 10,
      y = -(r[i + 1] as number) / 10;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
};

/** Land inside the mapped box with embankment walls, plus a plain apron beyond it. Top surface at y = 0. */
export function buildLand(data: LondonData, depth: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (const r of data.land) {
    const g = new THREE.ExtrudeGeometry(ringShape(r), { depth, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -depth, 0);
    out.push(g);
  }
  const [x0, z0, x1, z1] = data.frame.map((v) => v / 10) as [number, number, number, number];
  const R = 16000;
  const apron = new THREE.Shape();
  apron.moveTo(-R, -R);
  apron.lineTo(R, -R);
  apron.lineTo(R, R);
  apron.lineTo(-R, R);
  apron.closePath();
  const hole = new THREE.Path();
  hole.moveTo(x0, -z0);
  hole.lineTo(x0, -z1);
  hole.lineTo(x1, -z1);
  hole.lineTo(x1, -z0);
  hole.closePath();
  apron.holes.push(hole);
  const a = new THREE.ShapeGeometry(apron, 1);
  a.rotateX(-Math.PI / 2);
  out.push(a);
  return out;
}

export function buildParks(data: LondonData): THREE.BufferGeometry {
  const g = new THREE.ShapeGeometry(data.parks.map(ringShape), 1);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.08, 0);
  return g;
}

/** Road surfaces as flat ribbons. Bridge sections are left out: each bridge carries its own deck. */
export function buildRoads(data: LondonData): THREE.BufferGeometry {
  const pos: number[] = [],
    idx: number[] = [];
  let n = 0;
  for (const [halfDm, bridge, , p] of data.roads) {
    if (bridge) continue;
    const half = halfDm / 10;
    const m = p.length / 2;
    for (let i = 0; i < m; i++) {
      const x = (p[i * 2] as number) / 10,
        z = (p[i * 2 + 1] as number) / 10;
      const a = Math.max(0, i - 1),
        c = Math.min(m - 1, i + 1);
      let dx = ((p[c * 2] as number) - (p[a * 2] as number)) / 10,
        dz = ((p[c * 2 + 1] as number) - (p[a * 2 + 1] as number)) / 10;
      const l = Math.hypot(dx, dz) || 1;
      dx /= l;
      dz /= l;
      pos.push(x + dz * half, 0.1, z - dx * half, x - dz * half, 0.1, z + dx * half);
      if (i > 0) idx.push(n - 2, n, n - 1, n - 1, n, n + 1);
      n += 2;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const uv = new Float32Array((pos.length / 3) * 2);
  for (let i = 0; i < pos.length / 3; i++) {
    uv[i * 2] = (pos[i * 3] as number) / 7;
    uv[i * 2 + 1] = (pos[i * 3 + 2] as number) / 7;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Lamp positions along the larger roads near the bridge. */
export function lampPoints(data: LondonData, radius: number): Float32Array {
  const out: number[] = [];
  for (const [halfDm, bridge, major, p] of data.roads) {
    if (bridge) continue;
    const gap = major ? 28 : 42;
    let carry = 0;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const x0 = (p[i] as number) / 10,
        z0 = (p[i + 1] as number) / 10,
        x1 = (p[i + 2] as number) / 10,
        z1 = (p[i + 3] as number) / 10;
      const l = Math.hypot(x1 - x0, z1 - z0);
      if (l < 0.01) continue;
      let t = gap - carry;
      while (t < l) {
        const x = x0 + ((x1 - x0) * t) / l,
          z = z0 + ((z1 - z0) * t) / l;
        if (Math.hypot(x, z) < radius) {
          const side = out.length % 2 ? 1 : -1;
          out.push(x + ((z1 - z0) / l) * (halfDm / 10) * side, 7.5, z - ((x1 - x0) / l) * (halfDm / 10) * side);
        }
        t += gap;
      }
      carry = (carry + l) % gap;
    }
  }
  return new Float32Array(out);
}

/** Flat decks and piers for the mapped bridges other than Westminster Bridge. */
export function buildBridges(data: LondonData, waterY: number): { deck: THREE.BufferGeometry[]; piers: THREE.Matrix4[] } {
  const deck: THREE.BufferGeometry[] = [];
  const piers: THREE.Matrix4[] = [];
  for (const br of data.bridges) {
    if (br.hand) continue;
    const g = new THREE.ExtrudeGeometry(ringShape(br.ring), { depth: 2.4, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -1.2, 0);
    deck.push(g);
    const ang = Math.atan2(-(br.axis[3] - br.axis[1]), br.axis[2] - br.axis[0]);
    for (let i = 0; i < br.piers.length; i += 2) {
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3((br.piers[i] as number) / 10, (waterY - 2 - 1.2) / 2, (br.piers[i + 1] as number) / 10),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang),
        new THREE.Vector3(4.5, -1.2 - (waterY - 2), (br.width / 10) * 0.96),
      );
      piers.push(m);
    }
  }
  return { deck, piers };
}
