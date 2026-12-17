import * as THREE from "three";
import type { LondonData } from "./data";
import type { Bridge } from "./landmarks";

// Everything here is an illustrative simulation: no live traffic, vessel, bird or aircraft tracking is used.

interface Path {
  pts: Float32Array; // x, y, z triples
  cum: Float32Array;
  length: number;
}
function makePath(xyz: number[]): Path {
  const pts = new Float32Array(xyz);
  const n = pts.length / 3;
  const cum = new Float32Array(n);
  for (let i = 1; i < n; i++)
    cum[i] = (cum[i - 1] as number) + Math.hypot((pts[i * 3] as number) - (pts[i * 3 - 3] as number), (pts[i * 3 + 2] as number) - (pts[i * 3 - 1] as number));
  return { pts, cum, length: cum[n - 1] ?? 0 };
}
const P = new THREE.Vector3(),
  T = new THREE.Vector3();
function sample(p: Path, s: number): void {
  const n = p.cum.length;
  let i = 1;
  while (i < n - 1 && (p.cum[i] as number) < s) i++;
  const a = p.cum[i - 1] as number,
    b = p.cum[i] as number;
  const t = b > a ? (s - a) / (b - a) : 0;
  const k = (i - 1) * 3;
  P.set(
    (p.pts[k] as number) + ((p.pts[k + 3] as number) - (p.pts[k] as number)) * t,
    (p.pts[k + 1] as number) + ((p.pts[k + 4] as number) - (p.pts[k + 1] as number)) * t,
    (p.pts[k + 2] as number) + ((p.pts[k + 5] as number) - (p.pts[k + 2] as number)) * t,
  );
  T.set((p.pts[k + 3] as number) - (p.pts[k] as number), 0, (p.pts[k + 5] as number) - (p.pts[k + 2] as number)).normalize();
}

interface Mover {
  path: Path;
  s: number;
  speed: number;
  dir: 1 | -1;
  lane: number;
  kind: number; // 0 bus, 1 taxi, 2 car, 3 pedestrian
  slot: number;
}

function box(w: number, h: number, l: number, colours: [number, number][]): THREE.BufferGeometry {
  // body plus darker window bands, merged with vertex colours; length along +X
  const parts: THREE.BufferGeometry[] = [];
  const paint = (g: THREE.BufferGeometry, hex: number) => {
    const c = new THREE.Color(hex);
    const n = g.getAttribute("position").count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    return g.toNonIndexed();
  };
  parts.push(paint(new THREE.BoxGeometry(l, h, w).translate(0, h / 2 + 0.25, 0), colours[0]?.[0] ?? 0xffffff));
  for (const [hex, y] of colours.slice(1)) parts.push(paint(new THREE.BoxGeometry(l * 0.94, h * 0.2, w * 1.02).translate(0, y, 0), hex));
  const total = parts.reduce((a, g) => a + g.getAttribute("position").count, 0);
  const pos = new Float32Array(total * 3),
    nor = new Float32Array(total * 3),
    col = new Float32Array(total * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(g.getAttribute("position").array as Float32Array, o * 3);
    nor.set(g.getAttribute("normal").array as Float32Array, o * 3);
    col.set(g.getAttribute("color").array as Float32Array, o * 3);
    o += g.getAttribute("position").count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return out;
}

export interface Life {
  group: THREE.Group;
  update(dt: number, t: number, night: number, camera: THREE.Camera): void;
  setEffects(e: { traffic: boolean; boats: boolean; birds: boolean; aircraft: boolean; precipitation: boolean }): void;
  setWeather(rain: number, snow: number, wind: number, windFromDeg: number): void;
  dispose(): void;
}

export function createLife(data: LondonData, bridge: Bridge, waterY: number, share: number, drops: number, glow: THREE.Texture): Life {
  const group = new THREE.Group();
  let seed = 5;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  // ---- roads to drive on: Westminster Bridge by hand, plus the larger mapped roads nearby
  const paths: Path[] = [];
  const cos = Math.cos(bridge.angle),
    sin = Math.sin(bridge.angle);
  const bp: number[] = [];
  for (let i = 0; i <= 30; i++) {
    const s = -bridge.length / 2 + (bridge.length * i) / 30;
    bp.push(bridge.centre[0] + cos * s, bridge.deckY(s) + 0.06, bridge.centre[1] - sin * s);
  }
  const bridgePath = makePath(bp);
  paths.push(bridgePath);
  for (const [, isBridge, major, p] of data.roads) {
    if (isBridge || !major || p.length < 8) continue;
    const xyz: number[] = [];
    let ok = true;
    for (let i = 0; i < p.length; i += 2) {
      const x = (p[i] as number) / 10,
        z = (p[i + 1] as number) / 10;
      if (Math.hypot(x, z) > 900) ok = false;
      xyz.push(x, 0.12, z);
    }
    const path = makePath(xyz);
    if (ok && path.length > 60) paths.push(path);
  }
  const movers: Mover[] = [];
  const counts = [0, 0, 0, 0];
  const add = (path: Path, kind: number) => {
    const dir = rnd() > 0.5 ? 1 : -1;
    movers.push({
      path,
      s: rnd() * path.length,
      speed: kind === 3 ? 1.1 + rnd() * 0.5 : (kind === 0 ? 6.5 : 8) + rnd() * 3,
      dir,
      lane: kind === 3 ? 10.2 + rnd() * 1.6 : 2.2 + (rnd() > 0.6 ? 3.1 : 0),
      kind,
      slot: counts[kind]!++,
    });
  };
  const nb = Math.round(22 * share);
  for (let i = 0; i < nb; i++) add(bridgePath, i % 4 === 0 ? 0 : i % 4 === 1 ? 1 : 2);
  for (let i = 0; i < Math.round(36 * share); i++) add(bridgePath, 3);
  const others = paths.slice(1);
  const totalLen = others.reduce((a, p) => a + p.length, 0);
  for (const p of others) {
    const n = Math.round((p.length / Math.max(1, totalLen)) * 150 * share);
    for (let i = 0; i < n; i++) {
      const r = rnd();
      add(p, r < 0.16 ? 0 : r < 0.36 ? 1 : 2);
    }
  }
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 });
  const geos = [
    box(2.55, 4.1, 11.2, [[0xc4161c, 0], [0x16181c, 1.75], [0x16181c, 3.45]]),
    box(1.85, 1.55, 4.6, [[0x121316, 0], [0x2a3138, 1.35]]),
    box(1.75, 1.35, 4.4, [[0xffffff, 0], [0x1c2228, 1.25]]),
    new THREE.CapsuleGeometry(0.28, 1.1, 2, 6).translate(0, 0.9, 0),
  ];
  const meshes = geos.map((g, k) => {
    const m = new THREE.InstancedMesh(g, k === 3 ? new THREE.MeshStandardMaterial({ color: 0x2b2d33, roughness: 0.9 }) : paint, Math.max(1, counts[k] ?? 0));
    m.count = counts[k] ?? 0;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m);
    return m;
  });
  const carTint = [0xd7d9dc, 0x8e959c, 0x2b3038, 0x7a1f24, 0x25406b, 0xf1f1ee, 0x4d5a4a];
  const c = new THREE.Color();
  for (const mv of movers) if (mv.kind === 2) meshes[2]?.setColorAt(mv.slot, c.setHex(carTint[Math.floor(rnd() * carTint.length)] ?? 0xd7d9dc));
  const vehicles = movers.filter((m) => m.kind < 3);
  const headPos = new Float32Array(vehicles.length * 3),
    tailPos = new Float32Array(vehicles.length * 3);
  const headGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(headPos, 3));
  const tailGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(tailPos, 3));
  const headMat = new THREE.PointsMaterial({ map: glow, color: 0xfff1cf, size: 4.2, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const tailMat = new THREE.PointsMaterial({ map: glow, color: 0xff2a1a, size: 3, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const heads = new THREE.Points(headGeo, headMat),
    tails = new THREE.Points(tailGeo, tailMat);
  heads.frustumCulled = tails.frustumCulled = false;
  const traffic = new THREE.Group();
  traffic.add(heads, tails);
  group.add(traffic);
  for (const m of meshes) traffic.add(m);

  // ---- river boats along the mapped centreline, with a wake
  const rv: number[] = [];
  for (let i = 0; i < data.river.length; i += 2) rv.push((data.river[i] as number) / 10, waterY + 0.05, (data.river[i + 1] as number) / 10);
  const riverPath = makePath(rv);
  const boats = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf2f3f1, roughness: 0.5 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x1c2a3d, roughness: 0.25, metalness: 0.4, emissive: 0xffd9a0, emissiveIntensity: 0 });
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xe6edf2, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
  const wakeGeo = new THREE.BufferGeometry();
  wakeGeo.setAttribute("position", new THREE.Float32BufferAttribute([-14, 0, 0, -75, 0, -13, -70, 0, -9, -14, 0, 0, -75, 0, 13, -70, 0, 9, -14, 0, 0, -40, 0, -1.6, -40, 0, 1.6], 3));
  const fleet: { g: THREE.Group; s: number; dir: 1 | -1; speed: number; lane: number }[] = [];
  const nBoats = Math.max(2, Math.round(5 * share));
  for (let i = 0; i < nBoats; i++) {
    const g = new THREE.Group();
    const long = i % 2 === 0;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(long ? 34 : 22, 2.2, long ? 7 : 5.5), hullMat);
    hull.position.y = 0.9;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(long ? 22 : 12, 2.4, long ? 6 : 4.6), cabinMat);
    cabin.position.set(-1, 3.1, 0);
    const wake = new THREE.Mesh(wakeGeo, wakeMat);
    wake.position.y = 0.06;
    g.add(hull, cabin, wake);
    boats.add(g);
    fleet.push({ g, s: (riverPath.length * (i + 0.3)) / nBoats, dir: i % 2 ? 1 : -1, speed: 3.5 + rnd() * 2.5, lane: 28 + rnd() * 30 });
  }
  group.add(boats);

  // ---- birds wheeling over the river
  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.25, -0.75, 0.12, -0.1, 0, 0, -0.2, 0, 0, 0.25, 0, 0, -0.2, 0.75, 0.12, -0.1], 3));
  const nBirds = Math.round(34 * share);
  const birds = new THREE.InstancedMesh(birdGeo, new THREE.MeshBasicMaterial({ color: 0x23262b, side: THREE.DoubleSide }), Math.max(1, nBirds));
  birds.count = nBirds;
  birds.frustumCulled = false;
  const flock = Array.from({ length: nBirds }, (_, i) => ({ cx: -60 + rnd() * 320, cz: -260 + rnd() * 420, r: 25 + rnd() * 60, y: 22 + rnd() * 55, w: (0.12 + rnd() * 0.12) * (i % 2 ? 1 : -1), ph: rnd() * 6.28 }));
  group.add(birds);

  // ---- one distant aircraft on a westbound line, as on a Heathrow approach
  const planeGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));
  const planeMat = new THREE.PointsMaterial({ map: glow, color: 0xffffff, size: 46, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, fog: false });
  const plane = new THREE.Points(planeGeo, planeMat);
  plane.frustumCulled = false;
  group.add(plane);

  // ---- rain and snow in a box that travels with the camera
  const N = drops;
  const base = new Float32Array(N * 6);
  const end = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const x = rnd(),
      y = rnd(),
      z = rnd();
    base.set([x, y, z, x, y, z], i * 6);
    end.set([0, 1], i * 2);
  }
  const fallGeo = new THREE.BufferGeometry();
  fallGeo.setAttribute("position", new THREE.BufferAttribute(base, 3));
  fallGeo.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
  const fallU = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector2() }, uAmount: { value: 0 }, uSnow: { value: 0 }, uLight: { value: 1 } };
  const fallMat = new THREE.ShaderMaterial({
    uniforms: fallU,
    transparent: true,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
uniform float uTime, uSnow; uniform vec3 uCam; uniform vec2 uWind; attribute float aEnd; varying float vA;
void main() {
  vec3 size = vec3(150.0, 90.0, 150.0);
  float speed = mix(26.0, 2.2, uSnow);
  vec3 p = position * size;
  p.y -= uTime * speed * (0.8 + 0.4 * fract(position.x * 37.0));
  p.xz += uWind * uTime + uSnow * 1.5 * sin(uTime * 0.7 + position.y * 40.0);
  p = mod(p - uCam, size) - size * 0.5;
  p.y += aEnd * mix(1.6, 0.12, uSnow);
  p.xz += aEnd * uWind * 0.06 * (1.0 - uSnow);
  vec4 mv = viewMatrix * vec4(p + uCam, 1.0);
  vA = smoothstep(75.0, 20.0, length(p));
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `
uniform float uAmount, uSnow, uLight; varying float vA;
void main() {
  vec3 c = mix(vec3(0.72, 0.78, 0.86), vec3(1.0), uSnow) * uLight;
  gl_FragColor = vec4(c, vA * uAmount * mix(0.34, 0.85, uSnow));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const fall = new THREE.LineSegments(fallGeo, fallMat);
  fall.frustumCulled = false;
  fall.renderOrder = 20;
  fall.visible = false;
  group.add(fall);

  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    S = new THREE.Vector3(1, 1, 1),
    Y = new THREE.Vector3(0, 1, 0),
    X = new THREE.Vector3(1, 0, 0);
  let fx = { traffic: true, boats: true, birds: true, aircraft: true, precipitation: true };
  let amount = 0;

  return {
    group,
    setEffects(e) {
      fx = e;
      traffic.visible = e.traffic;
      boats.visible = e.boats;
      birds.visible = e.birds;
      plane.visible = e.aircraft;
    },
    setWeather(rain, snow, wind, from) {
      amount = Math.max(rain, snow);
      fallU.uSnow.value = snow > rain ? 1 : 0;
      fallU.uAmount.value = amount;
      const a = ((from + 180) * Math.PI) / 180; // direction the wind blows towards
      fallU.uWind.value.set(Math.sin(a) * wind * 22, -Math.cos(a) * wind * 22);
    },
    update(dt, t, night, camera) {
      if (fx.traffic) {
        let hi = 0;
        for (const mv of movers) {
          mv.s += mv.speed * mv.dir * dt;
          if (mv.s > mv.path.length) mv.s -= mv.path.length;
          if (mv.s < 0) mv.s += mv.path.length;
          sample(mv.path, mv.s);
          const dx = T.x * mv.dir,
            dz = T.z * mv.dir;
          // Britain drives on the left: offset to the left of the direction of travel
          P.x += dz * mv.lane;
          P.z += -dx * mv.lane;
          Q.setFromAxisAngle(Y, Math.atan2(-dz, dx));
          M.compose(P, Q, S);
          meshes[mv.kind]?.setMatrixAt(mv.slot, M);
          if (mv.kind < 3) {
            const half = mv.kind === 0 ? 5.7 : 2.3;
            headPos.set([P.x + dx * half, P.y + 0.9, P.z + dz * half], hi * 3);
            tailPos.set([P.x - dx * half, P.y + 0.9, P.z - dz * half], hi * 3);
            hi++;
          }
        }
        for (const m of meshes) m.instanceMatrix.needsUpdate = true;
        headGeo.getAttribute("position").needsUpdate = true;
        tailGeo.getAttribute("position").needsUpdate = true;
        headMat.opacity = night * 0.95;
        tailMat.opacity = night * 0.8;
      }
      if (fx.boats)
        for (const b of fleet) {
          b.s += b.speed * b.dir * dt;
          if (b.s > riverPath.length - 30) b.s = 30;
          if (b.s < 30) b.s = riverPath.length - 30;
          sample(riverPath, b.s);
          const dx = T.x * b.dir,
            dz = T.z * b.dir;
          b.g.position.set(P.x + dz * b.lane * -1, waterY + Math.sin(t * 0.9 + b.s) * 0.08, P.z + dx * b.lane);
          b.g.rotation.y = Math.atan2(-dz, dx);
        }
      cabinMat.emissiveIntensity = night * 1.4;
      if (fx.birds) {
        birds.visible = night < 0.6;
        flock.forEach((f, i) => {
          const a = f.ph + t * f.w;
          P.set(f.cx + Math.cos(a) * f.r, f.y + Math.sin(t * 0.4 + f.ph) * 4, f.cz + Math.sin(a) * f.r);
          Q.setFromAxisAngle(Y, -a - (f.w > 0 ? Math.PI / 2 : -Math.PI / 2));
          S.set(1.6, 1 + Math.sin(t * 9 + f.ph * 7) * 1.6, 1.6);
          M.compose(P, Q, S);
          birds.setMatrixAt(i, M);
        });
        S.set(1, 1, 1);
        birds.instanceMatrix.needsUpdate = true;
      }
      if (fx.aircraft) {
        const period = 150;
        const k = (t % period) / period;
        plane.position.set(7000 - k * 15000, 1500 + k * -350, -2600);
        const blink = night > 0.3 ? (Math.sin(t * 5.2) > 0.82 ? 1 : 0.35) : 0.5;
        planeMat.opacity = k < 0.72 ? blink * (night > 0.3 ? 0.95 : 0.4) : 0;
      }
      fall.visible = fx.precipitation && amount > 0.01;
      if (fall.visible) {
        fallU.uTime.value = t;
        fallU.uCam.value.copy(camera.position);
        fallU.uLight.value = 1 - night * 0.6;
      }
      void X;
    },
    dispose() {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
    },
  };
}
