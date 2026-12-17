import * as THREE from "three";

export interface SkyUniforms {
  uZenith: { value: THREE.Color };
  uHorizon: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uSun: { value: number };
  uMoonDir: { value: THREE.Vector3 };
  uMoon: { value: number };
  uNight: { value: number };
  uCloud: { value: number };
  uTime: { value: number };
  uWind: { value: THREE.Vector2 };
  [k: string]: { value: unknown };
}

const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w; // always behind everything
}`;

const FRAG = /* glsl */ `
uniform vec3 uZenith, uHorizon, uSunDir, uSunColor, uMoonDir;
uniform float uSun, uMoon, uNight, uCloud, uTime;
uniform vec2 uWind;
varying vec3 vDir;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(uHorizon, uZenith, pow(h, 0.42));
  float sd = max(dot(d, uSunDir), 0.0);
  // glow round the sun, strongest near the horizon
  col += uSunColor * uSun * (0.10 * pow(sd, 6.0) + 0.35 * pow(sd, 48.0)) * (1.0 - uCloud * 0.7);
  float disc = smoothstep(0.99975, 0.99990, sd);
  // stars and moon
  vec3 sq = floor(d * 520.0);
  float sh = hash(sq.xy + sq.z * 37.7);
  float star = step(0.9972, sh) * smoothstep(0.03, 0.3, d.y) * fract(sh * 913.0);
  col += vec3(0.8, 0.85, 1.0) * star * uNight * 1.1 * (1.0 - uCloud);
  float md = max(dot(d, uMoonDir), 0.0);
  col += vec3(0.85, 0.9, 1.0) * (smoothstep(0.99985, 0.99993, md) * 2.5 + 0.06 * pow(md, 200.0)) * uMoon * 6.0 * (1.0 - uCloud * 0.9);
  // cloud deck on a plane overhead
  if (d.y > 0.0) {
    vec2 uv = d.xz / (d.y + 0.11);
    float n = fbm(uv * 0.9 + uWind * uTime) * 0.65 + fbm(uv * 2.7 - uWind * uTime * 1.6) * 0.35;
    float edge = 1.02 - uCloud * 0.86;
    float c = smoothstep(edge - 0.16, edge + 0.2, n + uCloud * 0.28);
    c *= smoothstep(0.0, 0.09, d.y);
    float lit = 0.5 + 0.5 * pow(sd, 2.0);
    vec3 dayCloud = mix(uHorizon * 0.55 + 0.1, vec3(1.0, 0.98, 0.95) * (0.55 + 0.6 * lit), 1.0 - c * (0.35 + 0.45 * uCloud));
    dayCloud += uSunColor * uSun * 0.12 * pow(sd, 8.0);
    float dayLum = clamp(dot(uHorizon, vec3(0.333)) * 1.6, 0.0, 1.0);
    vec3 nightCloud = vec3(0.075, 0.062, 0.058) + vec3(0.09, 0.06, 0.035) * (1.0 - h); // lit from below by the city
    vec3 cc = mix(nightCloud, dayCloud * dayLum, 1.0 - uNight);
    col = mix(col, cc, c * 0.95);
    disc *= 1.0 - c;
  }
  col += uSunColor * disc * uSun * 6.0;
  if (d.y < 0.0) col = mix(col, uHorizon * 0.8, smoothstep(0.0, -0.08, d.y));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createSky(): { mesh: THREE.Mesh; uniforms: SkyUniforms; material: THREE.ShaderMaterial } {
  const uniforms: SkyUniforms = {
    uZenith: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color(1, 1, 1) },
    uSun: { value: 1 },
    uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
    uMoon: { value: 0 },
    uNight: { value: 0 },
    uCloud: { value: 0.3 },
    uTime: { value: 0 },
    uWind: { value: new THREE.Vector2(0.004, 0.002) },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms, material };
}

/** Tileable ripple normals for the river, made in code (no image file). */
export function waterNormals(size = 256): THREE.DataTexture {
  const waves: [number, number, number, number][] = [];
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 28; i++) {
    const kx = Math.round((rnd() * 2 - 1) * 14),
      ky = Math.round((rnd() * 2 - 1) * 14);
    const k = Math.hypot(kx, ky) || 1;
    waves.push([kx, ky, rnd() * Math.PI * 2, 1 / k]);
  }
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let dx = 0,
        dy = 0;
      const u = (x / size) * Math.PI * 2,
        v = (y / size) * Math.PI * 2;
      for (const [kx, ky, ph, amp] of waves) {
        const c = Math.cos(kx * u + ky * v + ph) * amp;
        dx += c * kx;
        dy += c * ky;
      }
      const s = 0.09;
      const nx = -dx * s,
        ny = -dy * s;
      const l = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      data[i] = ((nx / l) * 0.5 + 0.5) * 255;
      data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255;
      data[i + 2] = (1 / l) * 255;
      data[i + 3] = 255;
    }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Soft round dot for lamps and headlights. */
export function glowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
