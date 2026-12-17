import * as THREE from "three";
import { toLocal } from "@/lib/london/geo";

const STONE = 0xcbb686;
const GOLD = 0xd9b24a;

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d") as CanvasRenderingContext2D];
}
function tex(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Gothic panelling for the tower shaft: tall blind arches between vertical ribs, with string courses. */
function shaftTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 1024);
  g.fillStyle = "#c9b383";
  g.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${90 + Math.random() * 60},${70 + Math.random() * 50},${30 + Math.random() * 40},${0.05 + Math.random() * 0.06})`;
    g.fillRect(Math.random() * 256, Math.random() * 1024, 2 + Math.random() * 10, 1 + Math.random() * 3);
  }
  const bays = 5,
    bw = 256 / bays;
  for (let row = 0; row < 7; row++) {
    const y0 = 20 + row * 143,
      hgt = 118;
    for (let b = 0; b < bays; b++) {
      const x = b * bw + bw * 0.2,
        w = bw * 0.6;
      g.fillStyle = "rgba(60,48,28,0.55)";
      g.beginPath();
      g.moveTo(x, y0 + hgt);
      g.lineTo(x, y0 + w * 0.6);
      g.quadraticCurveTo(x + w / 2, y0 - w * 0.25, x + w, y0 + w * 0.6);
      g.lineTo(x + w, y0 + hgt);
      g.closePath();
      g.fill();
      g.fillStyle = "rgba(226,208,160,0.9)";
      g.fillRect(x + w / 2 - 1.5, y0 + w * 0.35, 3, hgt - w * 0.35);
      if (b === 2 && row % 2 === 1) {
        g.fillStyle = "rgba(15,18,24,0.9)";
        g.fillRect(x + 4, y0 + hgt * 0.35, w / 2 - 7, hgt * 0.4);
        g.fillRect(x + w / 2 + 3, y0 + hgt * 0.35, w / 2 - 7, hgt * 0.4);
      }
    }
    g.fillStyle = "rgba(240,224,180,0.9)";
    g.fillRect(0, y0 + hgt + 6, 256, 5);
    g.fillStyle = "rgba(70,56,30,0.6)";
    g.fillRect(0, y0 + hgt + 11, 256, 3);
  }
  for (let b = 0; b <= bays; b++) {
    g.fillStyle = "rgba(236,220,176,0.95)";
    g.fillRect(b * bw - 4, 0, 8, 1024);
    g.fillStyle = "rgba(70,56,30,0.45)";
    g.fillRect(b * bw + 4, 0, 2, 1024);
  }
  return tex(c);
}

function belfryTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 128);
  g.fillStyle = "#c9b383";
  g.fillRect(0, 0, 256, 128);
  for (let b = 0; b < 7; b++) {
    const x = 10 + b * 34;
    g.fillStyle = "#15171c";
    g.beginPath();
    g.moveTo(x, 118);
    g.lineTo(x, 40);
    g.quadraticCurveTo(x + 11, 8, x + 22, 40);
    g.lineTo(x + 22, 118);
    g.closePath();
    g.fill();
  }
  g.fillStyle = "#d9b24a";
  g.fillRect(0, 0, 256, 6);
  g.fillRect(0, 122, 256, 6);
  return tex(c);
}

function roofTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(128, 128);
  g.fillStyle = "#3d4348";
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(0, y, 128, 1);
  }
  g.fillStyle = "#d9b24a";
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) g.fillRect(8 + i * 20 + (r % 2) * 10, 26 + r * 34, 5, 9);
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export interface ClockFace {
  texture: THREE.CanvasTexture;
  draw(h: number, m: number): void;
}

/** One dial, redrawn each minute from London time. */
function clockFace(): ClockFace {
  const S = 512;
  const [c, g] = canvas(S, S);
  const texture = tex(c);
  let last = -1;
  return {
    texture,
    draw(h, m) {
      const key = h * 60 + m;
      if (key === last) return;
      last = key;
      const R = S / 2;
      g.clearRect(0, 0, S, S);
      g.fillStyle = "#c9b383";
      g.fillRect(0, 0, S, S);
      g.fillStyle = "#b8943a";
      g.beginPath();
      g.arc(R, R, R * 0.98, 0, 7);
      g.fill();
      g.fillStyle = "#1c2a55";
      g.beginPath();
      g.arc(R, R, R * 0.9, 0, 7);
      g.fill();
      g.fillStyle = "#f4f0e2";
      g.beginPath();
      g.arc(R, R, R * 0.84, 0, 7);
      g.fill();
      g.strokeStyle = "#20232b";
      g.lineWidth = 5;
      g.beginPath();
      g.arc(R, R, R * 0.6, 0, 7);
      g.stroke();
      g.beginPath();
      g.arc(R, R, R * 0.82, 0, 7);
      g.stroke();
      // tracery spokes and hour bars (the real dial carries Roman numerals in this band)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.save();
        g.translate(R, R);
        g.rotate(a);
        g.fillStyle = "#20232b";
        g.fillRect(-7, -R * 0.81, 14, R * 0.19);
        g.fillRect(-1.5, -R * 0.6, 3, R * 0.6);
        g.restore();
      }
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        g.save();
        g.translate(R, R);
        g.rotate(a);
        g.fillStyle = "#20232b";
        g.fillRect(-1.5, -R * 0.84, 3, R * 0.03);
        g.restore();
      }
      const hand = (angle: number, len: number, w: number) => {
        g.save();
        g.translate(R, R);
        g.rotate(angle);
        g.fillStyle = "#14161b";
        g.beginPath();
        g.moveTo(-w, R * 0.12);
        g.lineTo(-w * 0.45, -len);
        g.lineTo(w * 0.45, -len);
        g.lineTo(w, R * 0.12);
        g.closePath();
        g.fill();
        g.restore();
      };
      hand((((h % 12) + m / 60) / 12) * Math.PI * 2, R * 0.5, 13);
      hand((m / 60) * Math.PI * 2, R * 0.78, 8);
      g.fillStyle = "#b8943a";
      g.beginPath();
      g.arc(R, R, 16, 0, 7);
      g.fill();
      texture.needsUpdate = true;
    },
  };
}

export interface Tower {
  group: THREE.Group;
  clock: ClockFace;
  dial: THREE.MeshStandardMaterial;
  top: number;
}

/** Elizabeth Tower, built by hand to its real proportions: 96 m to the finial, 12 m square, dials 7 m across. */
export function buildElizabethTower(angle: number): Tower {
  const [x, z] = toLocal(51.5007, -0.12457);
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = angle;
  const stone = new THREE.MeshStandardMaterial({ color: STONE, roughness: 0.92 });
  const shaftMap = shaftTexture();
  const shaftMat = new THREE.MeshStandardMaterial({ map: shaftMap, roughness: 0.9 });
  const gold = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.38, metalness: 0.9 });
  const slate = new THREE.MeshStandardMaterial({ map: roofTexture(), roughness: 0.7, metalness: 0.15 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], y: number, ry = 0) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.y = y;
    mesh.rotation.y = ry;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  add(new THREE.BoxGeometry(13.6, 6, 13.6), stone, 3);
  add(new THREE.BoxGeometry(12, 49, 12), [shaftMat, shaftMat, stone, stone, shaftMat, shaftMat], 30.5);
  // corbel and clock stage
  add(new THREE.BoxGeometry(13.4, 1.4, 13.4), stone, 55.4);
  add(new THREE.BoxGeometry(14, 11, 14), stone, 61.5);
  add(new THREE.BoxGeometry(14.8, 0.9, 14.8), gold, 67.3);
  const clock = clockFace();
  const dial = new THREE.MeshStandardMaterial({ map: clock.texture, emissiveMap: clock.texture, emissive: 0xffe9b8, emissiveIntensity: 0, roughness: 0.5 });
  for (let i = 0; i < 4; i++) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 9.4), dial);
    const a = (i * Math.PI) / 2;
    face.position.set(Math.sin(a) * 7.06, 61.5, Math.cos(a) * 7.06);
    face.rotation.y = a;
    group.add(face);
  }
  const bel = belfryTexture();
  const belMat = new THREE.MeshStandardMaterial({ map: bel, roughness: 0.85 });
  add(new THREE.BoxGeometry(12.6, 6, 12.6), [belMat, belMat, stone, stone, belMat, belMat], 70.7);
  // corner pinnacles
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.ConeGeometry(1.1, 7, 4), stone);
      p.position.set(sx * 6.6, 71.2, sz * 6.6);
      p.rotation.y = Math.PI / 4;
      p.castShadow = true;
      group.add(p);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), gold);
      f.position.set(sx * 6.6, 75, sz * 6.6);
      group.add(f);
    }
  add(new THREE.CylinderGeometry(4.6, 8.9, 8.6, 4, 1), slate, 78, Math.PI / 4);
  add(new THREE.BoxGeometry(6.2, 4.2, 6.2), [belMat, belMat, gold, gold, belMat, belMat], 84.4);
  add(new THREE.BoxGeometry(7, 0.5, 7), gold, 86.7);
  add(new THREE.ConeGeometry(4.6, 8.4, 4, 1), slate, 91.2, Math.PI / 4);
  add(new THREE.CylinderGeometry(0.16, 0.16, 3.2, 6), gold, 96.6);
  add(new THREE.SphereGeometry(0.6, 10, 8), gold, 95.6);
  return { group, clock, dial, top: 98 };
}

export interface Eye {
  group: THREE.Group;
  wheel: THREE.Group;
  lights: THREE.PointsMaterial;
  capsules: THREE.MeshStandardMaterial;
}

/** The London Eye: 120 m wheel, 32 capsules, hub about 70 m above the bank, cantilevered over the river from the east. */
export function buildLondonEye(glow: THREE.Texture): Eye {
  const [x, z] = toLocal(51.50332, -0.11968);
  const HUB = 70,
    R = 60;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  // local +Z points to the land side (compass bearing about 96°, from the mapped rim); the wheel lies in the local XY plane, parallel to the bank
  group.rotation.y = (84 * Math.PI) / 180;
  const white = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.45, metalness: 0.35 });
  const wheel = new THREE.Group();
  wheel.position.y = HUB;
  group.add(wheel);
  for (const zz of [-1.7, 1.7]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.42, 8, 128), white);
    rim.position.z = zz;
    rim.castShadow = true;
    wheel.add(rim);
  }
  const inner = new THREE.Mesh(new THREE.TorusGeometry(R - 3, 0.3, 6, 128), white);
  wheel.add(inner);
  // lattice between the rims
  const strut = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 5), white, 256);
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0);
  const place = (i: number, a: THREE.Vector3, b: THREE.Vector3) => {
    const d = b.clone().sub(a);
    q.setFromUnitVectors(up, d.clone().normalize());
    m.compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, d.length(), 1));
    strut.setMatrixAt(i, m);
  };
  for (let i = 0; i < 64; i++) {
    const a0 = (i / 64) * Math.PI * 2,
      a1 = ((i + 1) / 64) * Math.PI * 2;
    const p = (a: number, r: number, zz: number) => new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, zz);
    place(i * 4, p(a0, R, -1.7), p(a0, R, 1.7));
    place(i * 4 + 1, p(a0, R, -1.7), p(a1, R - 3, 0));
    place(i * 4 + 2, p(a0, R, 1.7), p(a1, R - 3, 0));
    place(i * 4 + 3, p(a0, R - 3, 0), p(a0, R, 1.7));
  }
  wheel.add(strut);
  // cable spokes
  const sp: number[] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    sp.push(0, 0, i % 2 ? 6 : -6, Math.cos(a) * (R - 3), Math.sin(a) * (R - 3), 0);
  }
  const spokes = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)),
    new THREE.LineBasicMaterial({ color: 0xd8dde2, transparent: true, opacity: 0.55 }),
  );
  wheel.add(spokes);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 20, 20), white);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 4;
  wheel.add(hub);
  // capsules: ovoid, long axis across the wheel, so turning the wheel never tilts them
  const capsules = new THREE.MeshStandardMaterial({ color: 0xbcd3e6, roughness: 0.12, metalness: 0.55, emissive: 0xcfe4ff, emissiveIntensity: 0 });
  const caps = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), capsules, 32);
  const lightPos: number[] = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    m.compose(new THREE.Vector3(Math.cos(a) * (R + 3.4), Math.sin(a) * (R + 3.4), -1.2), new THREE.Quaternion(), new THREE.Vector3(2.1, 2.1, 4));
    caps.setMatrixAt(i, m);
  }
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    lightPos.push(Math.cos(a) * R, Math.sin(a) * R, -2.2);
  }
  caps.castShadow = true;
  wheel.add(caps);
  const lights = new THREE.PointsMaterial({ map: glow, color: 0xdfe9ff, size: 5, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  wheel.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lightPos, 3)), lights));
  // A-frame legs from the bank up to the spindle, and back-stay cables
  const leg = (sx: number) => {
    const a = new THREE.Vector3(sx * 21, 0, 27),
      b = new THREE.Vector3(sx * 1.5, HUB, 13);
    const d = b.clone().sub(a);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, d.length(), 10), white);
    mesh.position.copy(a.clone().add(b).multiplyScalar(0.5));
    mesh.quaternion.setFromUnitVectors(up, d.normalize());
    mesh.castShadow = true;
    group.add(mesh);
  };
  leg(-1);
  leg(1);
  const stay: number[] = [];
  for (const sx of [-1, 1]) for (const k of [0, 1, 2]) stay.push(sx * 1.5, HUB, 13, sx * (8 + k * 5), 0, 58);
  group.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(stay, 3)),
      new THREE.LineBasicMaterial({ color: 0xd8dde2, transparent: true, opacity: 0.6 }),
    ),
  );
  const pier = new THREE.Mesh(new THREE.BoxGeometry(140, 1.2, 9), new THREE.MeshStandardMaterial({ color: 0x8d9094, roughness: 0.8 }));
  pier.position.set(0, 0.2, -3);
  pier.receiveShadow = true;
  group.add(pier);
  return { group, wheel, lights, capsules };
}

export interface Bridge {
  group: THREE.Group;
  /** Deck height above the bank at a distance along the bridge from its middle. */
  deckY(s: number): number;
  length: number;
  angle: number;
  centre: [number, number];
  lamps: Float32Array;
}

/** Westminster Bridge: seven elliptical arches, green ironwork, stone piers, on its mapped line. */
export function buildWestminsterBridge(ends: [number, number, number, number], waterY: number): Bridge {
  const ax = ends[0] / 10,
    az = ends[1] / 10,
    bx = ends[2] / 10,
    bz = ends[3] / 10;
  const L = Math.hypot(bx - ax, bz - az) + 14;
  const W = 26;
  const angle = Math.atan2(-(bz - az), bx - ax);
  const group = new THREE.Group();
  group.position.set((ax + bx) / 2, 0, (az + bz) / 2);
  group.rotation.y = angle;
  const RISE = 2.6;
  const deckY = (s: number) => 0.35 + RISE * (1 - Math.min(1, (2 * s) / L) ** 2);
  const green = new THREE.MeshStandardMaterial({ color: 0x5f8262, roughness: 0.55, metalness: 0.25 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xa9a59a, roughness: 0.9 });
  // side profile: deck on top, seven arches cut out of the underside
  const spans = [29, 32, 34.5, 36.5, 34.5, 32, 29];
  const pierW = 3.4;
  const total = spans.reduce((a, b) => a + b, 0) + pierW * 6;
  const shape = new THREE.Shape();
  const N = 40;
  shape.moveTo(-L / 2, waterY - 1);
  shape.lineTo(-L / 2, deckY(-L / 2));
  for (let i = 1; i <= N; i++) {
    const s = -L / 2 + (L * i) / N;
    shape.lineTo(s, deckY(Math.abs(s)));
  }
  shape.lineTo(L / 2, waterY - 1);
  let xr = total / 2;
  shape.lineTo(xr, waterY - 1);
  const pierX: number[] = [];
  for (let k = spans.length - 1; k >= 0; k--) {
    const w = spans[k] as number;
    const cx = xr - w / 2;
    const crown = deckY(Math.abs(cx)) - 1.5;
    const spring = waterY + 1.6;
    for (let i = 0; i <= 18; i++) {
      const t = Math.PI * (i / 18);
      shape.lineTo(cx + (Math.cos(t) * w) / 2, spring + Math.sin(t) * (crown - spring));
    }
    xr -= w;
    if (k > 0) {
      pierX.push(xr - pierW / 2);
      shape.lineTo(xr, waterY - 1);
      xr -= pierW;
      shape.lineTo(xr, waterY - 1);
    }
  }
  shape.lineTo(-total / 2, waterY - 1);
  shape.closePath();
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false, curveSegments: 1 }), green);
  body.position.z = -W / 2;
  body.castShadow = body.receiveShadow = true;
  group.add(body);
  // piers with pointed cutwaters
  for (const px of pierX) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(pierW * 0.62, pierW * 0.7, 5.5, 6), stone);
    p.scale.set(1, 1, (W + 5) / (pierW * 1.3));
    p.position.set(px, waterY + 1.2, 0);
    p.castShadow = true;
    group.add(p);
  }
  // road surface, pavements and parapets follow the deck curve
  const strip = (z0: number, z1: number, lift: number, mat: THREE.Material, h = 0) => {
    const pos: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const s = -L / 2 + (L * i) / N;
      const y = deckY(Math.abs(s)) + lift;
      pos.push(s, y, z0, s, y, z1);
      if (h) pos.push(s, y + h, z0, s, y + h, z1);
    }
    const per = h ? 4 : 2;
    for (let i = 0; i < N; i++) {
      const a = i * per,
        b = (i + 1) * per;
      if (!h) idx.push(a, a + 1, b, a + 1, b + 1, b);
      else idx.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2, a, a + 2, b, a + 2, b + 2, b, a + 1, b + 1, a + 3, a + 3, b + 1, b + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mat);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const road = new THREE.MeshStandardMaterial({ color: 0x2f3034, roughness: 0.85, side: THREE.DoubleSide });
  const pave = new THREE.MeshStandardMaterial({ color: 0x8b8a84, roughness: 0.9, side: THREE.DoubleSide });
  const rail = new THREE.MeshStandardMaterial({ color: 0x5f8262, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide });
  strip(-8, 8, 0.05, road);
  strip(-W / 2 + 0.4, -8, 0.22, pave);
  strip(8, W / 2 - 0.4, 0.22, pave);
  strip(-W / 2, -W / 2 + 0.4, 0, rail, 1.3);
  strip(W / 2 - 0.4, W / 2, 0, rail, 1.3);
  const lamps: number[] = [];
  const post = new THREE.MeshStandardMaterial({ color: 0x2c3a2e, roughness: 0.6, metalness: 0.4 });
  for (let i = 0; i < 9; i++) {
    const s = -L / 2 + 14 + ((L - 28) * i) / 8;
    for (const sz of [-1, 1]) {
      const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 5, 6), post);
      pm.position.set(s, deckY(Math.abs(s)) + 2.5, sz * (W / 2 - 0.2));
      group.add(pm);
      lamps.push(s, deckY(Math.abs(s)) + 5.3, sz * (W / 2 - 0.2));
    }
  }
  return { group, deckY: (s) => deckY(Math.abs(s)), length: L, angle, centre: [(ax + bx) / 2, (az + bz) / 2], lamps: new Float32Array(lamps) };
}
