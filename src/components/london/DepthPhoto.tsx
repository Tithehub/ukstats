import { useEffect, useRef, type RefObject } from "react";
import depthWide from "@/assets/westminster-depth-wide-b.webp.asset.json";
import depthTall from "@/assets/westminster-depth-tall-b.webp.asset.json";
import { coverRect, FOCUS, MAX_LOOK, project, type Cover, type Look } from "@/lib/london/depth-photo";

export interface DepthPin {
  id: string;
  label: string;
  /** Position on the wide and the upright crop of the photograph, as fractions. */
  wide: readonly [number, number];
  tall: readonly [number, number];
}

const VERT = `attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = vec2(aPos.x*0.5+0.5, 0.5-aPos.y*0.5); gl_Position = vec4(aPos,0.0,1.0); }`;
// The photograph is re-drawn through its measured depth: each pixel is traced from near to far until it meets the scene.
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uImg; uniform sampler2D uDepth;
uniform vec4 uRect; uniform vec2 uOff; uniform vec2 uC;
uniform float uZoom; uniform float uMag; uniform float uTime; uniform float uWater;
const float F = ${FOCUS.toFixed(2)};
vec2 at(vec2 p, float t){ return uC + (p-uC)*(1.0 - uZoom*(t-F)) - uOff*(t-F); }
void main(){
  vec2 p = uC + (vUv*uRect.xy + uRect.zw - uC)/uMag;
  float stepT = 1.0/32.0; float t = 1.0;
  for(int i=0;i<=32;i++){ t = 1.0 - float(i)*stepT; if(texture2D(uDepth, at(p,t)).r >= t) break; }
  float a = t; float b = min(1.0, t+stepT);
  for(int i=0;i<5;i++){ float m=(a+b)*0.5; if(texture2D(uDepth, at(p,m)).r >= m) a=m; else b=m; }
  vec2 s = at(p,a);
  float w = smoothstep(uWater, uWater+0.07, s.y);
  float ph = 9.0/(s.y - uWater + 0.02);
  s.x += w*(0.0022*sin(ph + uTime*1.4 + s.x*23.0) + 0.0012*sin(ph*0.53 - uTime*0.9 + s.x*41.0));
  s.y += w*0.0010*sin(ph*0.8 + uTime*1.1 + s.x*31.0);
  gl_FragColor = texture2D(uImg, clamp(s, 0.0, 1.0));
}`;

function texture(gl: WebGLRenderingContext, unit: number, src: TexImageSource): WebGLTexture | null {
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  return tex;
}

/** Shrinks a picture that is larger than the device can hold as one texture. */
function fit(img: HTMLImageElement, max: number): TexImageSource {
  if (img.naturalWidth <= max && img.naturalHeight <= max) return img;
  const k = max / Math.max(img.naturalWidth, img.naturalHeight);
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * k);
  c.height = Math.round(img.naturalHeight * k);
  c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

interface Props {
  /** The photograph already on the page; it stays underneath as the picture shown before and without WebGL. */
  photo: RefObject<HTMLImageElement | null>;
  /** Element that receives pointer movement and drags. */
  surface: RefObject<HTMLElement | null>;
  motion: boolean;
  zoom: number;
  pins: readonly DepthPin[];
  showPins: boolean;
  active: string | null;
  onPin: (id: string) => void;
}

/** A real photograph given real depth: drag or move the pointer to look around it, with moving water. No drawn buildings and no map service. */
export function DepthPhoto({ photo, surface, motion, zoom, pins, showPins, active, onPin }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pinEls = useRef<Record<string, HTMLButtonElement | null>>({});
  const live = useRef({ motion, zoom });
  live.current = { motion, zoom };

  useEffect(() => {
    const cv = canvas.current;
    const img = photo.current;
    const area = surface.current;
    if (!cv || !img || !area) return;
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) return;
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, VERT);
    const fs = shader(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = { img: u("uImg"), depth: u("uDepth"), rect: u("uRect"), off: u("uOff"), c: u("uC"), zoom: u("uZoom"), mag: u("uMag"), time: u("uTime"), water: u("uWater") };
    gl.uniform1i(U.img, 0);
    gl.uniform1i(U.depth, 1);

    let dead = false;
    let ready = false;
    let tall = false;
    let token = 0;
    let textures: (WebGLTexture | null)[] = [];
    let pinDepth: Record<string, number> = {};
    let posX = 0.66;
    let cover: Cover = { fx: 1, fy: 1, ox: 0, oy: 0 };
    let boxW = 0;
    let boxH = 0;

    const load = () => {
      if (!img.complete || !img.naturalWidth) return;
      const mine = ++token;
      tall = img.naturalHeight > img.naturalWidth;
      const depth = new Image();
      depth.decoding = "async";
      depth.onload = () => {
        if (dead || mine !== token) return;
        for (const t of textures) gl.deleteTexture(t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        const max = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
        try {
          textures = [texture(gl, 0, fit(img, max)), texture(gl, 1, depth)];
        } catch {
          return; // picture not readable by WebGL: the plain photograph stays
        }
        const probe = document.createElement("canvas");
        probe.width = depth.naturalWidth;
        probe.height = depth.naturalHeight;
        const ctx = probe.getContext("2d", { willReadFrequently: true });
        pinDepth = {};
        if (ctx) {
          ctx.drawImage(depth, 0, 0);
          for (const p of pins) {
            const [x, y] = tall ? p.tall : p.wide;
            pinDepth[p.id] = (ctx.getImageData(Math.round(x * (probe.width - 1)), Math.round(y * (probe.height - 1)), 1, 1).data[0] ?? 51) / 255;
          }
        }
        ready = true;
        dirty = true;
        size();
        cv.dataset["ready"] = "1";
      };
      depth.src = tall ? depthTall.url : depthWide.url;
    };

    const size = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      boxW = r.width;
      boxH = r.height;
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
        gl.viewport(0, 0, w, h);
      }
      posX = (parseFloat(getComputedStyle(img).objectPosition) || 50) / 100;
      if (img.naturalWidth) cover = coverRect(r.width, r.height, img.naturalWidth, img.naturalHeight, posX);
      dirty = true;
    };

    // Looking around: the pointer steers on a mouse, a sideways drag steers on touch, and it drifts gently when left alone.
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0, zoom: 0 };
    let lastInput = -1e9;
    let drag: { id: number; x: number; y: number; tx: number; ty: number } | null = null;
    let dirty = true;
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && !drag) {
        target.x = clamp((e.clientX / window.innerWidth) * 2 - 1);
        target.y = clamp((e.clientY / window.innerHeight) * 2 - 1);
        lastInput = performance.now();
      } else if (drag && drag.id === e.pointerId) {
        target.x = clamp(drag.tx - ((e.clientX - drag.x) / Math.max(200, boxW)) * 3);
        target.y = clamp(drag.ty - ((e.clientY - drag.y) / Math.max(200, boxH)) * 3);
        lastInput = performance.now();
      }
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest("a,button,input,[role=dialog]")) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: target.x, ty: target.y };
    };
    const onUp = (e: PointerEvent) => {
      if (drag?.id === e.pointerId) drag = null;
    };
    area.addEventListener("pointermove", onMove);
    area.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);

    let visible = true;
    const io = new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); });
    io.observe(cv);
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    img.addEventListener("load", load);
    load();

    let raf = 0;
    let clock = 0;
    let prev = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (!ready || !visible || document.hidden) return;
      const moving = live.current.motion;
      if (moving) clock += dt;
      let tx = target.x;
      let ty = target.y;
      if (moving && now - lastInput > 3500 && !drag) {
        tx = Math.sin(clock * 0.22) * 0.75;
        ty = Math.sin(clock * 0.15 + 1) * 0.5;
        target.x = tx;
        target.y = ty;
      }
      const ease = 1 - Math.exp(-dt * 4);
      const nx = cur.x + (tx - cur.x) * ease;
      const ny = cur.y + (ty - cur.y) * ease;
      const nz = cur.zoom + (live.current.zoom - cur.zoom) * ease;
      const still = Math.abs(nx - cur.x) + Math.abs(ny - cur.y) + Math.abs(nz - cur.zoom) < 1e-5;
      cur.x = nx;
      cur.y = ny;
      cur.zoom = nz;
      if (still && !moving && !dirty) return;
      dirty = false;
      const look: Look = { x: cur.x * MAX_LOOK[0], y: cur.y * MAX_LOOK[1], zoom: cur.zoom * 0.35, mag: 1 + cur.zoom * 0.45, cx: tall ? 0.62 : 0.6, cy: 0.42 };
      gl.uniform4f(U.rect, cover.fx, cover.fy, cover.ox, cover.oy);
      gl.uniform2f(U.off, look.x, look.y);
      gl.uniform2f(U.c, look.cx, look.cy);
      gl.uniform1f(U.zoom, look.zoom);
      gl.uniform1f(U.mag, look.mag);
      gl.uniform1f(U.time, clock);
      gl.uniform1f(U.water, tall ? 0.525 : 0.53);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      for (const p of pins) {
        const el = pinEls.current[p.id];
        if (!el) continue;
        const [sx, sy] = tall ? p.tall : p.wide;
        const [fx, fy] = project(sx, sy, pinDepth[p.id] ?? FOCUS, look, cover);
        const on = fx > 0.03 && fx < 0.97 && fy > 0.02 && fy < 0.6;
        el.style.transform = `translate(${(fx * boxW).toFixed(1)}px, ${(fy * boxH).toFixed(1)}px)`;
        el.style.visibility = on ? "visible" : "hidden";
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      img.removeEventListener("load", load);
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      delete cv.dataset["ready"];
    };
  }, [photo, surface, pins]);

  return (
    <>
      <canvas ref={canvas} className="london-depth-canvas absolute inset-0 size-full" aria-hidden="true" data-testid="london-depth" />
      <div className={`london-depth-pins absolute inset-0 ${showPins ? "" : "invisible"}`}>
        {pins.map((p) => (
          <button key={p.id} type="button" ref={(el) => { pinEls.current[p.id] = el; }} onClick={() => onPin(p.id)} aria-pressed={active === p.id} style={{ visibility: "hidden" }} className="london-depth-pin group absolute left-0 top-0 flex items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-electric">
            <span className="london-depth-dot" aria-hidden="true" />
            <span className="rounded-full border border-night-line/50 bg-night/75 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide text-night-fg group-hover:bg-night">{p.label}</span>
          </button>
        ))}
      </div>
    </>
  );
}
