import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import panoMedium from "@/assets/westminster-bridge-pano-4096.webp.asset.json";
import panoLarge from "@/assets/westminster-bridge-pano-8192.webp.asset.json";
import {
  clampView,
  projectDir,
  rectsOverlap,
  shortestTurn,
  startView,
  zoomFov,
  type ScreenRect,
  type View,
} from "@/lib/london/panorama";

export interface PanoPin {
  id: string;
  label: string;
  yaw: number;
  pitch: number;
}
export interface PanoHandle {
  lookAt: (yaw: number, pitch: number) => void;
  zoomBy: (factor: number) => void;
  reset: () => void;
}

const VERT = `attribute vec2 aPos; varying vec2 vP; void main(){ vP = aPos; gl_Position = vec4(aPos,0.0,1.0); }`;
// Every screen pixel is a direction from the spot on the bridge; the photograph is looked up along that direction.
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vP;
uniform sampler2D uImg; uniform vec4 uRot; uniform vec2 uLens;
void main(){
  vec3 d = vec3(vP.x*uLens.x, vP.y*uLens.y, -1.0);
  float y1 = d.y*uRot.y - d.z*uRot.x;
  float z1 = d.y*uRot.x + d.z*uRot.y;
  vec3 n = normalize(vec3(d.x*uRot.w - z1*uRot.z, y1, d.x*uRot.z + z1*uRot.w));
  gl_FragColor = texture2D(uImg, vec2(0.5 + atan(n.x, -n.z)/6.28318530718, 0.5 - asin(clamp(n.y,-1.0,1.0))/3.14159265359));
}`;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image"));
    img.src = url;
  });
}

/** Shrinks the photograph when a device cannot hold it as one texture (sizes stay powers of two so it wraps cleanly). */
function fit(img: HTMLImageElement, max: number): TexImageSource {
  if (img.naturalWidth <= max) return img;
  const c = document.createElement("canvas");
  c.width = max;
  c.height = max / 2;
  c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** A real 360° photograph you stand inside: drag to turn all the way round, pinch or scroll to zoom. */
export function Pano360({
  ref,
  motion,
  pins,
  showPins,
  active,
  onPin,
}: {
  ref?: Ref<PanoHandle>;
  motion: boolean;
  pins: readonly PanoPin[];
  showPins: boolean;
  active: string | null;
  onPin: (id: string, element: HTMLButtonElement) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pinEls = useRef<Record<string, HTMLButtonElement | null>>({});
  const motionRef = useRef(motion);
  const pinsRef = useRef(pins);
  const api = useRef<PanoHandle | null>(null);
  motionRef.current = motion;
  pinsRef.current = pins;
  useImperativeHandle(
    ref,
    () => ({
      lookAt: (yaw, pitch) => api.current?.lookAt(yaw, pitch),
      zoomBy: (factor) => api.current?.zoomBy(factor),
      reset: () => api.current?.reset(),
    }),
    [],
  );

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const gl = cv.getContext("webgl", {
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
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
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const uRot = gl.getUniformLocation(prog, "uRot");
    const uLens = gl.getUniformLocation(prog, "uLens");
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let alive = true;
    let ready = false;
    let dirty = true;
    let view: View = startView(cv.clientHeight > cv.clientWidth);
    let target: View | null = null;
    let vel = { yaw: 0, pitch: 0 };
    let lastTouch = -1e9;
    let sway: { base: View; t: number } | null = null;
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const upload = (img: HTMLImageElement) => {
      if (!alive) return;
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        fit(img, maxTex >= 8192 ? 8192 : maxTex >= 4096 ? 4096 : 2048),
      );
      ready = true;
      dirty = true;
    };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const saver =
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ===
      true;
    loadImage(panoMedium.url)
      .then((img) => {
        upload(img);
        // The sharper copy only where the screen can show it and the device can hold it.
        const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
        if (
          maxTex >= 8192 &&
          !saver &&
          memory >= 4 &&
          window.innerWidth * (window.devicePixelRatio || 1) >= 1000
        ) {
          return loadImage(panoLarge.url).then((big) => {
            upload(big);
            cv.dataset["sharp"] = "true";
          });
        }
        return undefined;
      })
      .catch(() => undefined);

    const draw = () => {
      const w = Math.max(1, Math.round(cv.clientWidth * dpr));
      const h = Math.max(1, Math.round(cv.clientHeight * dpr));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
        gl.viewport(0, 0, w, h);
      }
      const aspect = w / h;
      const t = Math.tan((view.fov * Math.PI) / 360);
      const p = (view.pitch * Math.PI) / 180;
      const y = (view.yaw * Math.PI) / 180;
      gl.uniform4f(uRot, Math.sin(p), Math.cos(p), Math.sin(y), Math.cos(y));
      gl.uniform2f(uLens, aspect * t, t);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      cv.dataset["ready"] = "true";
      cv.dataset["sceneReady"] = "true";
      cv.dataset["yaw"] = String(Math.round(view.yaw));
      cv.dataset["fov"] = String(Math.round(view.fov));
      const canvasBox = cv.getBoundingClientRect();
      const protectedBoxes = Array.from(
        document.querySelectorAll<HTMLElement>("[data-london-protected]"),
      )
        .filter((el) => el.offsetParent !== null)
        .map((el) => el.getBoundingClientRect());
      for (const pin of pinsRef.current) {
        const el = pinEls.current[pin.id];
        if (!el) continue;
        const at = projectDir(pin.yaw, pin.pitch, view, aspect);
        const onScreen =
          at !== null && at[0] > 0.02 && at[0] < 0.98 && at[1] > 0.02 && at[1] < 0.98;
        let blocked = false;
        if (onScreen && at) {
          const x = canvasBox.left + at[0] * cv.clientWidth;
          const yPos = canvasBox.top + at[1] * cv.clientHeight;
          const markerBox: ScreenRect = {
            left: x - 22,
            top: yPos - 22,
            right: x + 150,
            bottom: yPos + 22,
          };
          blocked = protectedBoxes.some((box) => rectsOverlap(markerBox, box));
        }
        el.style.visibility = onScreen && !blocked ? "visible" : "hidden";
        if (onScreen && at)
          el.style.transform = `translate(${(at[0] * cv.clientWidth).toFixed(1)}px, ${(at[1] * cv.clientHeight).toFixed(1)}px)`;
      }
    };

    let last = performance.now();
    let frame = 0;
    const held = new Map<number, { x: number; y: number }>();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (target) {
        const k = 1 - Math.exp(-dt * 4.5);
        const turn = shortestTurn(view.yaw, target.yaw);
        view = clampView({
          yaw: view.yaw + turn * k,
          pitch: view.pitch + (target.pitch - view.pitch) * k,
          fov: view.fov + (target.fov - view.fov) * k,
        });
        if (
          Math.abs(turn) < 0.05 &&
          Math.abs(target.pitch - view.pitch) < 0.05 &&
          Math.abs(target.fov - view.fov) < 0.05
        )
          target = null;
        sway = null;
        dirty = true;
      } else if (held.size === 0 && Math.abs(vel.yaw) + Math.abs(vel.pitch) > 0.5) {
        view = clampView({
          ...view,
          yaw: view.yaw + vel.yaw * dt,
          pitch: view.pitch + vel.pitch * dt,
        });
        const decay = Math.exp(-dt * 4);
        vel = { yaw: vel.yaw * decay, pitch: vel.pitch * decay };
        dirty = true;
      } else if (held.size === 0 && motionRef.current && now - lastTouch > 3000) {
        // A slow sway so the scene reads as a place, never a spin away from what the visitor chose to look at.
        if (!sway) sway = { base: view, t: 0 };
        sway.t += dt;
        view = clampView({
          ...sway.base,
          yaw: sway.base.yaw + 6 * Math.sin(sway.t * 0.3),
          pitch: sway.base.pitch + Math.sin(sway.t * 0.21),
        });
        dirty = true;
      }
      if (ready && dirty) {
        draw();
        dirty = false;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const touched = () => {
      lastTouch = performance.now();
      sway = null;
      target = null;
    };
    let pinch: { dist: number; fov: number } | null = null;
    let moved = performance.now();
    const spread = () => {
      const [a, b] = [...held.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    const down = (e: PointerEvent) => {
      held.set(e.pointerId, { x: e.clientX, y: e.clientY });
      cv.setPointerCapture(e.pointerId);
      vel = { yaw: 0, pitch: 0 };
      pinch = held.size === 2 ? { dist: spread(), fov: view.fov } : null;
      moved = performance.now();
      touched();
    };
    const move = (e: PointerEvent) => {
      const was = held.get(e.pointerId);
      if (!was) return;
      held.set(e.pointerId, { x: e.clientX, y: e.clientY });
      touched();
      if (pinch && held.size === 2) {
        const d = spread();
        if (d > 0 && pinch.dist > 0)
          view = clampView({ ...view, fov: (pinch.fov * pinch.dist) / d });
      } else if (held.size === 1) {
        const perPx = view.fov / Math.max(1, cv.clientHeight);
        const dy = -(e.clientX - was.x) * perPx;
        const dp = (e.clientY - was.y) * perPx;
        view = clampView({ ...view, yaw: view.yaw + dy, pitch: view.pitch + dp });
        const now = performance.now();
        const dt = Math.max(0.008, (now - moved) / 1000);
        moved = now;
        vel = { yaw: vel.yaw * 0.5 + (dy / dt) * 0.5, pitch: vel.pitch * 0.5 + (dp / dt) * 0.5 };
      }
      dirty = true;
    };
    const up = (e: PointerEvent) => {
      held.delete(e.pointerId);
      pinch = null;
      if (cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId);
      if (performance.now() - moved > 120) vel = { yaw: 0, pitch: 0 };
      lastTouch = performance.now();
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      touched();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      view = clampView({ ...view, fov: zoomFov(view.fov, e.ctrlKey ? dy * 4 : dy) });
      dirty = true;
    };
    const key = (e: KeyboardEvent) => {
      const turn: Record<string, [number, number, number]> = {
        ArrowLeft: [-8, 0, 1],
        ArrowRight: [8, 0, 1],
        ArrowUp: [0, 5, 1],
        ArrowDown: [0, -5, 1],
        "+": [0, 0, 0.85],
        "=": [0, 0, 0.85],
        "-": [0, 0, 1.18],
      };
      const step = turn[e.key];
      if (!step) return;
      e.preventDefault();
      const from = target ?? view;
      lastTouch = performance.now();
      sway = null;
      target = clampView({
        yaw: from.yaw + step[0],
        pitch: from.pitch + step[1],
        fov: from.fov * step[2],
      });
    };
    // If the device drops the scene, fall back to the still photograph rather than a blank screen.
    const lost = (e: Event) => {
      e.preventDefault();
      ready = false;
      delete cv.dataset["ready"];
      delete cv.dataset["sceneReady"];
      delete cv.dataset["sharp"];
    };
    cv.addEventListener("webglcontextlost", lost);
    const resize = new ResizeObserver(() => {
      dirty = true;
    });
    resize.observe(cv);
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", wheel, { passive: false });
    cv.addEventListener("keydown", key);
    api.current = {
      lookAt: (yaw, pitch) => {
        lastTouch = performance.now();
        sway = null;
        vel = { yaw: 0, pitch: 0 };
        target = clampView({ yaw, pitch, fov: Math.min(view.fov, 70) });
      },
      zoomBy: (factor) => {
        lastTouch = performance.now();
        sway = null;
        target = clampView({ ...(target ?? view), fov: (target ?? view).fov * factor });
      },
      reset: () => {
        lastTouch = performance.now();
        sway = null;
        vel = { yaw: 0, pitch: 0 };
        target = startView(cv.clientHeight > cv.clientWidth);
      },
    };
    return () => {
      alive = false;
      api.current = null;
      cancelAnimationFrame(frame);
      resize.disconnect();
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("wheel", wheel);
      cv.removeEventListener("webglcontextlost", lost);
      cv.removeEventListener("keydown", key);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="360 degree photograph from Westminster Bridge. Drag or use the arrow keys to look around; plus and minus zoom."
        className="london-pano-canvas absolute inset-0 size-full cursor-grab focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-electric active:cursor-grabbing"
        data-testid="london-pano"
      />
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden ${showPins ? "" : "hidden"}`}
      >
        {pins.map((p) => (
          <button
            key={p.id}
            type="button"
            ref={(el) => {
              pinEls.current[p.id] = el;
            }}
            onClick={(event) => onPin(p.id, event.currentTarget)}
            aria-pressed={active === p.id}
            style={{ visibility: "hidden" }}
            className="london-pano-pin group pointer-events-auto absolute left-0 top-0 flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-electric"
          >
            <span className="london-pano-dot" aria-hidden="true" />
            <span className="rounded-md border border-night-line/60 bg-night/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide text-night-fg group-hover:bg-night">
              {p.label}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
