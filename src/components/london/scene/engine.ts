import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { Water } from "three/addons/objects/Water.js";
import { toLocal } from "@/lib/london/geo";
import { lightingFor, type Lighting } from "@/lib/london/light";
import { tooSlow, type QualitySpec } from "@/lib/london/quality";
import { londonClock, sunAt } from "@/lib/london/sun";
import { LIMITS, verticalFov, viewById, type View } from "@/lib/london/views";
import type { SceneWeather } from "@/lib/london/weather";
import type { Effect } from "@/lib/london/settings";
import { buildBridges, buildCity, buildLand, buildParks, buildRoads, lampPoints } from "./city";
import type { LondonData } from "./data";
import { facadeMaterial, type FacadeUniforms } from "./facade";
import { buildElizabethTower, buildLondonEye, buildWestminsterBridge, type Eye, type Tower } from "./landmarks";
import { createLife, type Life } from "./life";
import { createSky, glowTexture, waterNormals, type SkyUniforms } from "./sky";

const WATER_Y = -5;

export interface MarkerSpot {
  id: string;
  lat: number;
  lon: number;
  y: number;
  far?: boolean;
}
export interface MarkerScreen {
  id: string;
  x: number;
  y: number;
  shown: boolean;
}
export interface EngineTextures {
  stone: string;
  stoneNormal: string;
  paving: string;
  asphalt: string;
}
export interface EngineOptions {
  canvas: HTMLCanvasElement;
  data: LondonData;
  spec: QualitySpec;
  textures: EngineTextures;
  reducedMotion: boolean;
  view: string;
  markers: MarkerSpot[];
  onProgress(share: number, label: string): void;
  onMarkers(list: MarkerScreen[]): void;
  onSlow(): void;
  onLost(): void;
  onInteract(): void;
}
export interface EngineSettings {
  cameraSpeed: number;
  motion: number;
  idle: boolean;
  effects: Record<Effect, boolean>;
}

const GRADE = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; varying vec2 vUv;
void main() {
  vec4 c = texture2D(tDiffuse, vUv);
  vec2 q = vUv - 0.5;
  float v = 1.0 - dot(q, q) * 0.55;
  float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
  c.rgb = mix(vec3(l), c.rgb, 1.07) * v;
  gl_FragColor = c;
}`,
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function loadTexture(url: string, srgb: boolean): Promise<THREE.Texture | null> {
  return new Promise((resolve) => {
    const done = setTimeout(() => resolve(null), 9000);
    new THREE.TextureLoader().load(
      url,
      (t) => {
        clearTimeout(done);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.anisotropy = 8;
        resolve(t);
      },
      undefined,
      () => {
        clearTimeout(done);
        resolve(null); // a missing picture leaves a plain surface, never a failed scene
      },
    );
  });
}

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export class LondonEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(40, 1, 3, 40000);
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private sky!: SkyUniforms;
  private skyMesh!: THREE.Mesh;
  private envScene = new THREE.Scene();
  private pmrem: THREE.PMREMGenerator;
  private envTarget: THREE.WebGLRenderTarget | null = null;
  private envAt = -1e9;
  private sun = new THREE.DirectionalLight(0xffffff, 1);
  private hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  private fog = new THREE.FogExp2(0x9fb4c8, 0.0001);
  private facade!: FacadeUniforms;
  private tower!: Tower;
  private eye!: Eye;
  private life!: Life;
  private water: Water | null = null;
  private plainWater: THREE.MeshStandardMaterial | null = null;
  private landMat!: THREE.MeshStandardMaterial;
  private roadMat!: THREE.MeshStandardMaterial;
  private parkMat!: THREE.MeshStandardMaterial;
  private lampMat!: THREE.PointsMaterial;
  private wn!: THREE.Texture;
  private raf = 0;
  private running = false;
  private disposed = false;
  private last = 0;
  private t = 0;
  private frames: number[] = [];
  private lit: Lighting | null = null;
  private sunDir = new THREE.Vector3(0.3, 0.8, 0.4);
  private date = new Date();
  private dateSet = 0;
  private weather: SceneWeather = { cloud: 0.3, rain: 0, snow: 0, fog: 0, wet: 0, wind: 0.2, windFromDeg: 240 };
  private wet = 0;
  private snow = 0;
  private settings: EngineSettings = { cameraSpeed: 1, motion: 1, idle: true, effects: { traffic: true, boats: true, birds: true, aircraft: true, clouds: true, eye: true, precipitation: true, lights: true } };
  // camera rig
  private from: View;
  private to: View;
  private move = 1;
  private yaw = 0;
  private pitch = 0;
  private zoom = 1;
  private yawT = 0;
  private pitchT = 0;
  private zoomT = 1;
  private px = 0;
  private py = 0;
  private lastInput = -100;
  private pointers = new Map<number, { x: number; y: number }>();
  private pinch = 0;
  private dirty = true;
  private lastDraw = 0;
  private markerPos: { id: string; v: THREE.Vector3; far: boolean }[];
  private cleanup: (() => void)[] = [];

  private constructor(private o: EngineOptions) {
    const post = o.spec.bloom;
    this.renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: !post, powerPreference: "high-performance", alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.spec.dpr));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = o.spec.shadow > 0;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.from = this.to = viewById(o.view);
    this.markerPos = o.markers.map((m) => {
      const [x, z] = toLocal(m.lat, m.lon);
      return { id: m.id, v: new THREE.Vector3(x, m.y, z), far: !!m.far };
    });
  }

  static async create(o: EngineOptions): Promise<LondonEngine> {
    const e = new LondonEngine(o);
    await e.build();
    return e;
  }

  private async build() {
    const { o, scene } = this;
    o.onProgress(0.1, "Loading surfaces");
    const [stone, stoneNormal, paving, asphalt] = await Promise.all([
      loadTexture(o.textures.stone, true),
      loadTexture(o.textures.stoneNormal, false),
      loadTexture(o.textures.paving, true),
      loadTexture(o.textures.asphalt, true),
    ]);
    if (this.disposed) return;
    const glow = glowTexture();
    this.wn = waterNormals();
    scene.fog = this.fog;

    // sky, shared with a small scene used only to make the reflection map
    const sky = createSky();
    this.sky = sky.uniforms;
    this.skyMesh = sky.mesh;
    sky.mesh.scale.setScalar(500);
    scene.add(sky.mesh);
    const envSky = new THREE.Mesh(sky.mesh.geometry, sky.material);
    envSky.scale.setScalar(50);
    this.envScene.add(envSky);

    this.sun.castShadow = o.spec.shadow > 0;
    if (o.spec.shadow) {
      const s = this.sun.shadow;
      s.mapSize.set(o.spec.shadow, o.spec.shadow);
      const c = s.camera;
      c.left = -560;
      c.right = 560;
      c.top = 560;
      c.bottom = -560;
      c.near = 100;
      c.far = 3600;
      s.bias = -0.0005;
      s.normalBias = 0.5;
    }
    this.sun.target.position.set(0, 0, -60);
    scene.add(this.sun, this.sun.target, this.hemi);

    o.onProgress(0.25, "Raising the city");
    await frame();
    const city = buildCity(o.data, o.spec.reach);
    const fac = facadeMaterial(stone);
    this.facade = fac.uniforms;
    const near = new THREE.Mesh(city.near, fac.material);
    near.castShadow = near.receiveShadow = true;
    const far = new THREE.Mesh(city.far, fac.material);
    far.receiveShadow = false;
    scene.add(near, far);
    if (this.disposed) return;

    o.onProgress(0.5, "Laying streets and river");
    await frame();
    if (paving) paving.repeat.set(1 / 9, 1 / 9);
    this.landMat = new THREE.MeshStandardMaterial({ color: 0xc9c6bd, map: paving, roughness: 0.92 });
    for (const g of buildLand(o.data, 9)) {
      const m = new THREE.Mesh(g, this.landMat);
      m.receiveShadow = true;
      scene.add(m);
    }
    this.roadMat = new THREE.MeshStandardMaterial({ color: 0x8a8b90, map: asphalt, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const roads = new THREE.Mesh(buildRoads(o.data), this.roadMat);
    roads.receiveShadow = true;
    scene.add(roads);
    const month = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", month: "numeric" }).format(this.date));
    const winter = month >= 11 || month <= 3;
    this.parkMat = new THREE.MeshStandardMaterial({ color: winter ? 0x5d6a48 : 0x4f7a3e, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const parks = new THREE.Mesh(buildParks(o.data), this.parkMat);
    parks.receiveShadow = true;
    scene.add(parks);
    // trees: London planes, bare-brown in winter
    const nTrees = o.data.trees.length / 2;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 6, 5).translate(0, 3, 0), new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 1 }), nTrees);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1).translate(0, 1, 0), new THREE.MeshStandardMaterial({ color: winter ? 0x6b5f4c : 0x3f6238, roughness: 1, flatShading: true }), nTrees);
    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion();
    for (let i = 0; i < nTrees; i++) {
      const x = (o.data.trees[i * 2] as number) / 10,
        z = (o.data.trees[i * 2 + 1] as number) / 10;
      const k = 0.75 + ((i * 7919) % 100) / 180;
      M.compose(new THREE.Vector3(x, 0, z), Q, new THREE.Vector3(k, k, k));
      trunk.setMatrixAt(i, M);
      M.compose(new THREE.Vector3(x, 4.2 * k, z), Q, new THREE.Vector3(4.4 * k, (winter ? 4.2 : 5.2) * k, 4.4 * k));
      crown.setMatrixAt(i, M);
    }
    crown.castShadow = true;
    crown.receiveShadow = true;
    scene.add(trunk, crown);

    // river
    const plane = new THREE.PlaneGeometry(34000, 34000);
    if (o.spec.reflect) {
      const size = o.spec.shadow >= 4096 ? 1024 : 512;
      const w = new Water(plane, { textureWidth: size, textureHeight: size, waterNormals: this.wn, sunDirection: new THREE.Vector3(0, 1, 0), sunColor: 0xffffff, waterColor: 0x1b2924, distortionScale: 1.6, fog: true });
      (w.material.uniforms["size"] as { value: number }).value = 2.4;
      w.rotation.x = -Math.PI / 2;
      w.position.y = WATER_Y;
      this.water = w;
      scene.add(w);
    } else {
      this.wn.repeat.set(900, 900);
      this.plainWater = new THREE.MeshStandardMaterial({ color: 0x1b2924, roughness: 0.1, metalness: 0.65, normalMap: this.wn, normalScale: new THREE.Vector2(0.22, 0.22) });
      const w = new THREE.Mesh(plane, this.plainWater);
      w.rotation.x = -Math.PI / 2;
      w.position.y = WATER_Y;
      scene.add(w);
    }

    o.onProgress(0.7, "Building the landmarks");
    await frame();
    const bridges = buildBridges(o.data, WATER_Y);
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x8c8a83, roughness: 0.9 });
    for (const g of bridges.deck) {
      const m = new THREE.Mesh(g, deckMat);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    }
    const piers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), deckMat, Math.max(1, bridges.piers.length));
    bridges.piers.forEach((m, i) => piers.setMatrixAt(i, m));
    piers.count = bridges.piers.length;
    scene.add(piers);
    const wb = buildWestminsterBridge(o.data.westminsterBridge, WATER_Y);
    scene.add(wb.group);
    this.tower = buildElizabethTower(wb.angle);
    if (stoneNormal) {
      stoneNormal.repeat.set(2, 6);
    }
    scene.add(this.tower.group);
    this.eye = buildLondonEye(glow);
    scene.add(this.eye.group);

    // street and bridge lamps
    const road = lampPoints(o.data, 1300);
    const lamp = new Float32Array(road.length + wb.lamps.length);
    lamp.set(road);
    const v = new THREE.Vector3();
    wb.group.updateMatrixWorld();
    for (let i = 0; i < wb.lamps.length; i += 3) {
      v.set(wb.lamps[i] as number, wb.lamps[i + 1] as number, wb.lamps[i + 2] as number).applyMatrix4(wb.group.matrixWorld);
      lamp.set([v.x, v.y, v.z], road.length + i);
    }
    this.lampMat = new THREE.PointsMaterial({ map: glow, color: 0xffc27a, size: 9, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const lamps = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(lamp, 3)), this.lampMat);
    lamps.frustumCulled = false;
    scene.add(lamps);

    o.onProgress(0.85, "Bringing the city to life");
    await frame();
    this.life = createLife(o.data, wb, WATER_Y, o.spec.life, o.spec.rainDrops, glow);
    scene.add(this.life.group);

    if (o.spec.bloom) {
      const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
      const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.addPass(new RenderPass(scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.35, 0.55, 1.0);
      this.composer.addPass(this.bloom);
      this.composer.addPass(new ShaderPass(GRADE));
      this.composer.addPass(new OutputPass());
    }

    this.bind();
    this.resize();
    this.applyLight(1);
    this.placeCamera(0);
    o.onProgress(0.95, "First frame");
    await frame();
    if (this.disposed) return;
    this.draw();
    await frame();
    this.draw();
    o.onProgress(1, "Ready");
  }

  // ---- inputs ----------------------------------------------------------------
  private bind() {
    const c = this.o.canvas;
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Document | Window, type: K | string, fn: (e: never) => void, opt?: AddEventListenerOptions) => {
      el.addEventListener(type, fn as EventListener, opt);
      this.cleanup.push(() => el.removeEventListener(type, fn as EventListener, opt));
    };
    const touch = () => {
      this.lastInput = this.t;
      this.dirty = true;
      this.o.onInteract();
    };
    on(c, "pointerdown", (e: PointerEvent) => {
      c.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.pinch = 0;
      touch();
    });
    on(c, "pointermove", (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      const p = this.pointers.get(e.pointerId);
      if (!p) {
        if (e.pointerType === "mouse") {
          this.px = ((e.clientX - r.left) / r.width - 0.5) * 2;
          this.py = ((e.clientY - r.top) / r.height - 0.5) * 2;
          this.dirty = true;
        }
        return;
      }
      if (this.pointers.size === 2) {
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const [a, b] = [...this.pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch) this.zoomT *= this.pinch / Math.max(1, d);
        this.pinch = d;
      } else {
        this.yawT -= ((e.clientX - p.x) / r.width) * 1.4;
        this.pitchT += ((e.clientY - p.y) / r.height) * 0.6;
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      touch();
    });
    const up = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      this.pinch = 0;
    };
    on(c, "pointerup", up);
    on(c, "pointercancel", up);
    on(
      c,
      "wheel",
      (e: WheelEvent) => {
        e.preventDefault();
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
        const d = Math.max(-120, Math.min(120, e.deltaY * unit));
        this.zoomT *= Math.exp(d * (e.ctrlKey ? 0.006 : 0.0012));
        touch();
      },
      { passive: false },
    );
    on(c, "keydown", (e: KeyboardEvent) => {
      const k = e.key;
      if (k === "ArrowLeft") this.yawT -= 0.06;
      else if (k === "ArrowRight") this.yawT += 0.06;
      else if (k === "ArrowUp") this.pitchT += 0.03;
      else if (k === "ArrowDown") this.pitchT -= 0.03;
      else if (k === "+" || k === "=") this.zoomT *= 0.92;
      else if (k === "-") this.zoomT *= 1.08;
      else if (k === "0" || k === "Home") this.reset();
      else return;
      e.preventDefault();
      touch();
    });
    on(c, "webglcontextlost", (e: Event) => {
      e.preventDefault();
      this.stop();
      this.o.onLost();
    });
    on(document, "visibilitychange", () => {
      if (document.hidden) this.stop();
      else if (!this.disposed) this.start();
    });
  }

  // ---- public controls ---------------------------------------------------------
  /** The moment the scene shows. It then keeps time by itself until told again. */
  setInstant(date: Date) {
    this.date = date;
    this.dateSet = performance.now();
    this.dirty = true;
  }
  setWeather(w: SceneWeather) {
    this.weather = w;
    this.life?.setWeather(this.settings.effects.precipitation ? w.rain : 0, this.settings.effects.precipitation ? w.snow : 0, w.wind, w.windFromDeg);
    this.dirty = true;
  }
  setSettings(s: EngineSettings) {
    this.settings = s;
    this.life?.setEffects(s.effects);
    this.setWeather(this.weather);
  }
  setView(id: string) {
    const next = viewById(id);
    if (next.id === this.to.id && this.move >= 1) return this.reset();
    this.from = this.snapshot();
    this.to = next;
    this.move = this.o.reducedMotion ? 1 : 0;
    this.yawT = this.pitchT = this.yaw = this.pitch = 0;
    this.zoomT = this.zoom = 1;
    this.dirty = true;
  }
  reset() {
    this.yawT = this.pitchT = 0;
    this.zoomT = 1;
    this.dirty = true;
  }
  resize() {
    const c = this.o.canvas;
    const w = Math.max(1, c.clientWidth),
      h = Math.max(1, c.clientHeight);
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    this.dirty = true;
  }
  start() {
    if (this.running || this.disposed) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const ms = now - this.last;
      this.last = now;
      this.step(Math.min(ms / 1000, 0.05), ms, now);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
  dispose() {
    this.disposed = true;
    this.stop();
    for (const fn of this.cleanup) fn();
    this.life?.dispose();
    this.scene.traverse((ob) => {
      const m = ob as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    this.envTarget?.dispose();
    this.pmrem.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
  }
  /** A PNG of the current frame, for the still-picture fallback. */
  snapshotImage(): string {
    this.draw();
    return this.o.canvas.toDataURL("image/jpeg", 0.9);
  }

  // ---- frame -------------------------------------------------------------------
  private snapshot(): View {
    const k = ease(this.move);
    const a = this.from,
      b = this.to;
    return {
      ...b,
      pos: [lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k)],
      target: [lerp(a.target[0], b.target[0], k), lerp(a.target[1], b.target[1], k), lerp(a.target[2], b.target[2], k)],
      hfov: lerp(a.hfov, b.hfov, k),
    };
  }

  private placeCamera(dt: number) {
    const s = this.settings;
    const still = this.o.reducedMotion;
    if (this.move < 1) {
      this.move = Math.min(1, this.move + (dt * s.cameraSpeed) / 3.4);
      this.dirty = true;
    }
    const lim = Math.min(LIMITS.yaw, this.to.yaw);
    this.yawT = Math.min(lim, Math.max(-lim, this.yawT));
    this.pitchT = Math.min(LIMITS.pitchUp, Math.max(-LIMITS.pitchDown, this.pitchT));
    this.zoomT = Math.min(LIMITS.zoomOut, Math.max(LIMITS.zoomIn, this.zoomT));
    const k = still ? 1 : 1 - Math.exp(-dt * 4.5 * s.cameraSpeed);
    const before = this.yaw + this.pitch + this.zoom;
    this.yaw = lerp(this.yaw, this.yawT, k);
    this.pitch = lerp(this.pitch, this.pitchT, k);
    this.zoom = lerp(this.zoom, this.zoomT, k);
    if (Math.abs(this.yaw + this.pitch + this.zoom - before) > 1e-5) this.dirty = true;
    const v = this.snapshot();
    const idle = !still && s.idle && s.motion > 0 && this.t - this.lastInput > 6 && this.pointers.size === 0;
    const drift = idle ? Math.sin(this.t * 0.045) * 0.07 * s.motion : 0;
    const bob = idle ? Math.sin(this.t * 0.031 + 1.3) * 0.012 * s.motion : 0;
    const par = still ? 0 : 0.035;
    const off = new THREE.Vector3(v.pos[0] - v.target[0], v.pos[1] - v.target[1], v.pos[2] - v.target[2]);
    const sp = new THREE.Spherical().setFromVector3(off);
    sp.theta += this.yaw + drift - this.px * par;
    sp.phi = Math.min(Math.PI / 2 - 0.015, Math.max(0.25, sp.phi - this.pitch - bob + this.py * par * 0.4));
    off.setFromSpherical(sp);
    this.camera.position.set(v.target[0] + off.x, Math.max(LIMITS.minHeight, v.target[1] + off.y), v.target[2] + off.z);
    this.camera.lookAt(v.target[0], v.target[1], v.target[2]);
    this.camera.fov = Math.min(82, Math.max(18, verticalFov(v.hfov, this.camera.aspect) * this.zoom));
    this.camera.updateProjectionMatrix();
    if (idle) this.dirty = true;
  }

  private applyLight(k: number) {
    const now = new Date(this.date.getTime() + (performance.now() - this.dateSet));
    const sun = sunAt(now);
    const target = lightingFor(sun.altDeg, this.weather, sun.moonLit);
    const L = this.lit ?? (this.lit = { ...target, sunColor: [...target.sunColor], zenith: [...target.zenith], horizon: [...target.horizon], fogColor: [...target.fogColor] });
    for (const key of ["night", "sun", "moon", "sky", "fogDensity", "exposure"] as const) L[key] = lerp(L[key], target[key], k);
    for (const key of ["sunColor", "zenith", "horizon", "fogColor"] as const) for (let i = 0; i < 3; i++) L[key][i] = lerp(L[key][i] as number, target[key][i] as number, k);
    const want = new THREE.Vector3(...sun.dir);
    this.sunDir.lerp(want, k).normalize();
    const moon = new THREE.Vector3(...sun.moonDir);
    const lights = this.settings.effects.lights ? 1 : 0;
    const s = this.sky;
    s.uZenith.value.setRGB(...L.zenith);
    s.uHorizon.value.setRGB(...L.horizon);
    s.uSunDir.value.copy(this.sunDir);
    s.uSunColor.value.setRGB(...L.sunColor);
    s.uSun.value = L.sun;
    s.uMoonDir.value.copy(moon);
    s.uMoon.value = sun.moonAltDeg > 0 ? L.moon : 0;
    s.uNight.value = L.night;
    s.uCloud.value = lerp(s.uCloud.value, this.weather.cloud, k);
    const a = ((this.weather.windFromDeg + 180) * Math.PI) / 180;
    s.uWind.value.set(Math.sin(a), -Math.cos(a)).multiplyScalar(0.003 + this.weather.wind * 0.012);
    // one shadow-casting light: the sun by day, the moon (or a faint overhead glow) at night
    const useSun = L.sun > 0.02;
    const dir = useSun ? this.sunDir : sun.moonAltDeg > 3 ? moon : new THREE.Vector3(0.25, 0.9, 0.3).normalize();
    const moved = this.sun.position.distanceTo(dir.clone().multiplyScalar(1800).add(this.sun.target.position));
    this.sun.position.copy(dir).multiplyScalar(1800).add(this.sun.target.position);
    this.sun.color.setRGB(useSun ? L.sunColor[0] : 0.62, useSun ? L.sunColor[1] : 0.72, useSun ? L.sunColor[2] : 1);
    this.sun.intensity = useSun ? L.sun : Math.max(L.moon, 0.05);
    if (moved > 12) this.renderer.shadowMap.needsUpdate = true;
    this.hemi.color.setRGB(lerp(L.zenith[0], 0.5, 0.35) + L.night * 0.16, lerp(L.zenith[1], 0.5, 0.35) + L.night * 0.11, lerp(L.zenith[2], 0.55, 0.35) + L.night * 0.07);
    this.hemi.groundColor.setRGB(0.3 + L.night * 0.2, 0.28 + L.night * 0.13, 0.25 + L.night * 0.06);
    this.hemi.intensity = L.sky * 1.9 + L.night * 0.2 * lights;
    this.fog.color.setRGB(...L.fogColor);
    this.fog.density = L.fogDensity;
    this.renderer.toneMappingExposure = L.exposure;
    this.wet = lerp(this.wet, this.weather.wet, k);
    this.snow = lerp(this.snow, this.weather.snow, k);
    this.facade.uNight.value = L.night;
    this.facade.uLights.value = lights;
    this.facade.uWet.value = this.wet;
    this.facade.uSnow.value = this.snow;
    this.landMat.roughness = lerp(0.92, 0.3, this.wet);
    this.landMat.color.setHex(0xc9c6bd).lerp(new THREE.Color(0xe8ecf0), this.snow * 0.8).multiplyScalar(1 - this.wet * 0.3);
    this.roadMat.roughness = lerp(0.88, 0.16, this.wet);
    this.roadMat.color.setHex(0x8a8b90).lerp(new THREE.Color(0xcfd4d8), this.snow * 0.5).multiplyScalar(1 - this.wet * 0.35);
    this.parkMat.color.lerp(new THREE.Color(0xe6ebee), this.snow * 0.04);
    this.lampMat.opacity = L.night * 0.95 * lights;
    this.tower.dial.emissiveIntensity = L.night * 1.25 * lights;
    this.eye.lights.opacity = L.night * 0.9 * lights;
    this.eye.capsules.emissiveIntensity = L.night * 0.5 * lights;
    if (this.bloom) this.bloom.strength = lerp(0.18, 0.62, L.night);
    if (this.water) {
      const u = this.water.material.uniforms;
      (u["sunDirection"] as { value: THREE.Vector3 }).value.copy(dir);
      (u["sunColor"] as { value: THREE.Color }).value.setRGB(L.sunColor[0], L.sunColor[1], L.sunColor[2]).multiplyScalar(useSun ? Math.min(1, L.sun * 0.5) : 0.08);
      (u["distortionScale"] as { value: number }).value = 1.2 + this.weather.wind * 2.5 + this.weather.rain * 1.5;
    }
    const c = londonClock(now);
    this.tower.clock.draw(c.h, c.m);
    // reflection map: refreshed when the light has moved on
    const nowS = performance.now() / 1000;
    if (nowS - this.envAt > (k >= 1 ? 0 : 5)) {
      this.envAt = nowS;
      const rt = this.pmrem.fromScene(this.envScene, 0, 0.1, 200);
      this.envTarget?.dispose();
      this.envTarget = rt;
      this.scene.environment = rt.texture;
      this.scene.environmentIntensity = 0.55;
    }
  }

  private lightTick = 0;
  private step(dt: number, ms: number, now: number) {
    const still = this.o.reducedMotion;
    const m = still ? 0 : this.settings.motion;
    this.t += dt;
    this.lightTick += Math.min(ms / 1000, 2);
    if (this.lightTick > 0.25) {
      this.applyLight(1 - Math.exp(-this.lightTick * 1.4));
      this.lightTick = 0;
      this.dirty = true;
    }
    this.placeCamera(dt);
    if (m > 0) {
      const ldt = dt * m;
      if (this.settings.effects.clouds) this.sky.uTime.value += ldt;
      if (this.settings.effects.eye) this.eye.wheel.rotation.z -= (ldt * Math.PI * 2) / 1800;
      this.life.update(ldt, this.t, this.lit?.night ?? 0, this.camera);
      if (this.water) (this.water.material.uniforms["time"] as { value: number }).value += ldt * 0.35;
      if (this.plainWater) this.wn.offset.set(this.t * 0.004, this.t * 0.0027);
      this.dirty = true;
    } else {
      this.life.update(0, this.t, this.lit?.night ?? 0, this.camera);
    }
    // with motion off the picture only changes when the visitor or the clock changes it
    if (!this.dirty && now - this.lastDraw < 1000) return;
    this.draw();
    this.lastDraw = now;
    this.dirty = false;
    if (m > 0 && ms < 400) {
      this.frames.push(ms);
      if (this.frames.length >= 150) {
        if (tooSlow(this.frames)) {
          if (this.renderer.getPixelRatio() > 1) {
            this.renderer.setPixelRatio(1);
            this.resize();
          } else this.o.onSlow();
        }
        this.frames.length = 0;
      }
    }
  }

  private v = new THREE.Vector3();
  private frustum = new THREE.Frustum();
  private pm = new THREE.Matrix4();
  private draw() {
    this.skyMesh.position.copy(this.camera.position);
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    this.pm.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.pm);
    const high = this.camera.position.y > 180;
    const c = this.o.canvas;
    this.o.onMarkers(
      this.markerPos.map((mk) => {
        this.v.copy(mk.v);
        const dist = this.v.distanceTo(this.camera.position);
        const inView = this.frustum.containsPoint(this.v) && (mk.far ? high : dist < 3200);
        this.v.project(this.camera);
        return { id: mk.id, x: (this.v.x * 0.5 + 0.5) * c.clientWidth, y: (-this.v.y * 0.5 + 0.5) * c.clientHeight, shown: inView };
      }),
    );
  }
}
