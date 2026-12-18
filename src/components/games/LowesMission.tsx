import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Maximize, Minimize, Music2, VolumeX } from "lucide-react";
import collectorAsset from "@/assets/games/dash/licence-collector.webp.asset.json";
import {
  newGame,
  step,
  stageAt,
  progress,
  score,
  bonusSolid,
  W,
  H,
  GROUND,
  PLAYER_X,
  PLAYER_R,
  COL_W,
  STAGES,
  PUNCH_COOLDOWN,
  BONUSES,
  FINISH_TIME,
  ULTRA_TIME,
  ULTRA_BONUS,
  LICENCE_RIP_TIME,
  LICENCE_HIT_POINTS,
  LICENCE_RIP_POINTS,
  PRESENT_POINTS,
  type State,
  type Difficulty,
} from "@/lib/lowes-mission";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { FRAME_SECONDS, MAX_FRAMES, type ArcadeInput } from "@/lib/arcade-replay";
import { startArcadeRun, submitArcadeScore } from "@/lib/arcade.functions";
import { canSubmitArcadeRun, guestArcadeRun, type PlayableArcadeRun } from "@/lib/arcade-access";
import { ArcadeLeaderboard } from "./ArcadeLeaderboard";
import { LiveStatsStrip } from "./LiveStatsStrip";
import { createMusic, type Music } from "@/lib/game-music";
import { SHARE_TARGETS, absoluteUrl } from "@/lib/share";
import { scoreSharePath, scoreShareText, xScoreShareText } from "@/lib/lowes-share";
import rbLogo from "@/assets/games/dash/restore-britain-logo.png.asset.json";
import boss from "@/assets/games/dash/burnham-boss.png";
import polanski from "@/assets/games/dash/polanski.png";
import mastermind from "@/assets/games/dash/mastermind.png";
import hero from "@/assets/games/dash/lowe-hero.png";
import bossRun from "@/assets/games/dash/burnham-run.png";
import mahmood from "@/assets/games/dash/mahmood.png";
import rayner from "@/assets/games/dash/rayner.png";
import khan from "@/assets/games/dash/khan.png";
import badenoch from "@/assets/games/dash/badenoch.png";
import bgLondon from "@/assets/games/dash/bg-london.jpg";
import starmerGhost from "@/assets/games/dash/starmer-ghost.png";
import blairDevil from "@/assets/games/dash/blair-devil.png";
import cameronPig from "@/assets/games/dash/cameron-pig.png";
import bgMid from "@/assets/games/dash/bg-midlands.jpg";
import bgMan from "@/assets/games/dash/bg-manchester.jpg";

/** The one level every run is played on; difficulty rises with distance inside the engine. */
const LEVEL: Difficulty = "journey";
const BEST_KEY = "lowes-mission-best-journey";
const DOUBLE_TAP_MS = 280;
type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void | Promise<void>;
};
type FullscreenElement = HTMLDivElement & {
  webkitRequestFullscreen?: () => void | Promise<void>;
};
type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: "landscape") => Promise<void>;
};
function drawPoppy(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 2 + x / 50) * 0.2);
  ctx.fillStyle = "#4d6b2e";
  ctx.beginPath();
  ctx.ellipse(10, -10, 5, 11, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d4111a";
  for (const [px, py] of [
    [-6, -5],
    [6, -5],
    [-5, 6],
    [5, 6],
  ] as const) {
    ctx.beginPath();
    ctx.arc(px, py, 8.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
const GIFT_COLOURS = [
  ["#c8102e", "#f5c518"],
  ["#1f8a4c", "#ffffff"],
  ["#1d4ed8", "#f5c518"],
  ["#7c3aed", "#ffffff"],
] as const;
function drawPresent(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const [boxC, ribbon] =
    GIFT_COLOURS[Math.abs(Math.floor(x / 37)) % GIFT_COLOURS.length] ?? GIFT_COLOURS[0];
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 4 + x / 60) * 4);
  ctx.fillStyle = "rgba(245,197,24,0.25)";
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = boxC;
  ctx.fillRect(-15, -9, 30, 24);
  ctx.fillRect(-17, -14, 34, 8);
  ctx.fillStyle = ribbon;
  ctx.fillRect(-3, -14, 6, 29);
  ctx.fillRect(-15, 1, 30, 4);
  ctx.beginPath();
  ctx.ellipse(-7, -18, 7, 4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(7, -18, 7, 4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#051D3F";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-15, -9, 30, 24);
  ctx.strokeRect(-17, -14, 34, 8);
  ctx.restore();
}
function drawTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  base: number,
  h: number,
  t: number,
  seed: number,
) {
  ctx.fillStyle = "#5b3a1e";
  ctx.fillRect(x - 6, base - 16, 12, 16);
  for (let k = 0; k < 3; k++) {
    const top = base - h + k * h * 0.24,
      bottom = base - 14 - (2 - k) * h * 0.2,
      half = h * (0.2 + k * 0.09);
    ctx.fillStyle = k % 2 ? "#17703c" : "#1f8a4c";
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + half, bottom);
    ctx.lineTo(x - half, bottom);
    ctx.closePath();
    ctx.fill();
    // snow on each tier
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + half * 0.35, top + (bottom - top) * 0.35);
    ctx.lineTo(x, top + (bottom - top) * 0.25);
    ctx.lineTo(x - half * 0.35, top + (bottom - top) * 0.35);
    ctx.closePath();
    ctx.fill();
  }
  const bulbs = ["#f5c518", "#c8102e", "#38bdf8", "#ffffff", "#f472b6"];
  for (let j = 0; j < 9; j++) {
    const fy = 0.25 + (j / 9) * 0.65,
      spread = h * 0.3 * fy,
      bxp = x + Math.sin(j * 2.4 + seed) * spread,
      byp = base - h + fy * (h - 20);
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 5 + j * 1.7 + seed);
    ctx.fillStyle = bulbs[j % bulbs.length] ?? "#fff";
    ctx.beginPath();
    ctx.arc(bxp, byp, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // star
  ctx.fillStyle = "#f5c518";
  ctx.beginPath();
  for (let j = 0; j < 10; j++) {
    const a = (j / 10) * Math.PI * 2 - Math.PI / 2,
      rr = j % 2 ? 4 : 10;
    ctx.lineTo(x + Math.cos(a) * rr, base - h - 2 + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}
function drawSnowman(ctx: CanvasRenderingContext2D, x: number, base: number) {
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#9db4cc";
  ctx.lineWidth = 1.5;
  for (const [cy, r] of [
    [base - 20, 22],
    [base - 52, 16],
    [base - 76, 11],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(x - 13, base - 68, 26, 6);
  ctx.fillRect(x + 6, base - 66, 6, 18); // scarf
  ctx.fillStyle = "#111";
  ctx.fillRect(x - 13, base - 88, 26, 4);
  ctx.fillRect(x - 8, base - 104, 16, 17); // top hat
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(x - 8, base - 92, 16, 4);
  ctx.fillStyle = "#111";
  for (const ex of [-4, 4]) {
    ctx.beginPath();
    ctx.arc(x + ex, base - 79, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const by of [base - 56, base - 47, base - 26]) {
    ctx.beginPath();
    ctx.arc(x, by, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ff7a00";
  ctx.beginPath();
  ctx.moveTo(x, base - 77);
  ctx.lineTo(x + 12, base - 74);
  ctx.lineTo(x, base - 72);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#5b3a1e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 15, base - 54);
  ctx.lineTo(x - 30, base - 66);
  ctx.moveTo(x + 15, base - 54);
  ctx.lineTo(x + 30, base - 66);
  ctx.stroke();
  ctx.lineWidth = 1;
}
function drawSantaHat(ctx: CanvasRenderingContext2D, x: number, y: number, k: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.rotate(-0.12);
  ctx.fillStyle = "#c8102e";
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.quadraticCurveTo(-6, -24, -26, -18);
  ctx.quadraticCurveTo(-2, -34, 15, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(-18, -3, 36, 8, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-27, -17, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
type Art = HTMLImageElement | (HTMLCanvasElement & { complete: boolean });
/** Christmas edition: a Grinch-green copy of a sprite, recolouring only its skin tones. */
function grinchCopy(im: HTMLImageElement): Art {
  try {
    const c = Object.assign(document.createElement("canvas"), { complete: true });
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const g = c.getContext("2d");
    if (!g) return im;
    g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height),
      p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i] ?? 0,
        gr = p[i + 1] ?? 0,
        b = p[i + 2] ?? 0;
      // skin: warm (red above green above blue) and reasonably bright
      if (r > 110 && r > gr * 1.12 && gr > b * 1.08 && r - b > 40) {
        const l = (r + gr + b) / 3;
        p[i] = l * 0.5;
        p[i + 1] = Math.min(255, l * 1.2 + 25);
        p[i + 2] = l * 0.3;
      }
    }
    g.putImageData(d, 0, 0);
    return c;
  } catch {
    return im;
  }
}
function load(src: string) {
  const i = new Image();
  i.src = src;
  return i;
}

export function LowesMission({ festive = false }: { festive?: boolean }) {
  const festiveRef = useRef(festive);
  festiveRef.current = festive;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"ready" | "play" | "over">("ready");
  const [result, setResult] = useState<State | null>(null);
  const [best, setBest] = useState(0);
  const [signedIn, setSignedIn] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [boardTick, setBoardTick] = useState(0);
  const save = useServerFn(submitArcadeScore);
  const saveRef = useRef(save);
  saveRef.current = save;
  const startRun = useServerFn(startArcadeRun);
  /** The server-timed run this play belongs to; a score is only saved against it. */
  const runRef = useRef<PlayableArcadeRun | null>(null);
  const proofRef = useRef<{ frames: number; inputs: ArcadeInput[] }>({ frames: 0, inputs: [] });
  const startingRef = useRef(false);
  const [starting, setStarting] = useState(false);
  const signedRef = useRef(false);
  signedRef.current = signedIn;
  const flapRef = useRef(false);
  const punchRef = useRef(false);
  const lastTap = useRef(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const box = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [native, setNative] = useState(false);
  const [portraitTouch, setPortraitTouch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(orientation: portrait)");
    const on = () =>
      setPortraitTouch(
        window.innerHeight > window.innerWidth &&
          (navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches),
      );
    on();
    mq.addEventListener("change", on);
    window.addEventListener("resize", on);
    window.addEventListener("orientationchange", on);
    return () => {
      mq.removeEventListener("change", on);
      window.removeEventListener("resize", on);
      window.removeEventListener("orientationchange", on);
    };
  }, []);
  useEffect(() => {
    if (!full) return;
    document.documentElement.classList.add("game-fullscreen");
    return () => document.documentElement.classList.remove("game-fullscreen");
  }, [full]);
  const rotated = full && portraitTouch;
  useEffect(() => {
    const on = () => {
      const el =
        document.fullscreenElement ?? (document as FullscreenDocument).webkitFullscreenElement;
      setNative(!!el);
      if (!el) setFull((f) => (f && native ? false : f));
    };
    document.addEventListener("fullscreenchange", on);
    document.addEventListener("webkitfullscreenchange", on);
    return () => {
      document.removeEventListener("fullscreenchange", on);
      document.removeEventListener("webkitfullscreenchange", on);
    };
  }, [native]);
  useEffect(() => {
    if (!full) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
    };
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", esc);
    };
  }, [full]);
  const toggleFull = async () => {
    const d = document as FullscreenDocument;
    if (full) {
      setFull(false);
      if (d.fullscreenElement || d.webkitFullscreenElement)
        await Promise.resolve((d.exitFullscreen ?? d.webkitExitFullscreen)?.call(d)).catch(
          () => {},
        );
      return;
    }
    setFull(true);
    const el = box.current as FullscreenElement | null;
    const req = el?.requestFullscreen ?? el?.webkitRequestFullscreen;
    try {
      if (req) {
        await req.call(el);
        await (screen.orientation as LockableOrientation)?.lock?.("landscape").catch(() => {});
      }
    } catch {
      /* CSS fallback stays on */
    }
  };

  const music = useRef<Music | null>(null);
  const [musicOn, setMusicOn] = useState(false);
  useEffect(() => {
    setMusicOn(localStorage.getItem("lowe-music") === "on");
    return () => music.current?.dispose();
  }, []);
  useEffect(() => {
    const playing = musicOn && phase === "play";
    if (playing) (music.current ??= createMusic(festive)).start();
    else music.current?.stop();
    const vis = () => {
      if (document.hidden) music.current?.stop();
      else if (musicOn && phase === "play") music.current?.start();
    };
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, [musicOn, phase, festive]);
  // A different edition has a different playlist, so the player is rebuilt.
  useEffect(
    () => () => {
      music.current?.dispose();
      music.current = null;
    },
    [festive],
  );
  const toggleMusic = () =>
    setMusicOn((v) => {
      localStorage.setItem("lowe-music", v ? "off" : "on");
      return !v;
    });

  useEffect(() => {
    setBest(Number(localStorage.getItem(BEST_KEY) ?? 0) || 0);
  }, []);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);

  useEffect(() => {
    const imgs = {
      collector: load(collectorAsset.url),
      boss: load(boss),
      polanski: load(polanski),
      mastermind: load(mastermind),
      hero: load(hero),
      badenoch: load(badenoch),
      mahmood: load(mahmood),
      rayner: load(rayner),
      khan: load(khan),
      bossRun: load(bossRun),
      bonus: { starmer: load(starmerGhost), blair: load(blairDevil), cameron: load(cameronPig) },
      logo: load(rbLogo.url),
      bg: [load(bgLondon), load(bgMid), load(bgMan)],
    };
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const tokens = getComputedStyle(document.documentElement);
    const ink =
      tokens.getPropertyValue("--night").trim() || tokens.getPropertyValue("--background").trim();
    const paper =
      tokens.getPropertyValue("--night-fg").trim() ||
      tokens.getPropertyValue("--foreground").trim();
    const highlight =
      tokens.getPropertyValue("--electric").trim() || tokens.getPropertyValue("--primary").trim();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let s = newGame(Date.now() % 100000, LEVEL, festiveRef.current);
    let accumulator = 0;
    let activeRun: string | null = null;
    const green = new Map<HTMLImageElement, Art>();
    /** The boss sprite, turned Grinch-green in the Christmas edition. */
    const art = (im: HTMLImageElement): Art => {
      if (!s.festive || !im.complete || !im.naturalWidth) return im;
      let c = green.get(im);
      if (!c) {
        c = grinchCopy(im);
        green.set(im, c);
      }
      return c;
    };
    let last = performance.now(),
      raf = 0,
      t = 0;

    const draw = () => {
      const st = stageAt(s.dist);
      const bg = imgs.bg[st.bg];
      const off = (s.dist * (reduce ? 0.05 : 0.25)) % W;
      if (bg?.complete && bg.naturalWidth) {
        ctx.drawImage(bg, -off, 0, W, H);
        ctx.drawImage(bg, W - off, 0, W, H);
      } else {
        ctx.fillStyle = "#051D3F";
        ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = "rgba(5,29,63,0.25)";
      ctx.fillRect(0, 0, W, H);
      // Restore Britain flags and banners (slow parallax layer)
      const span = 420,
        boff = (s.dist * 0.5) % span;
      for (let i = -1; i < W / span + 1; i++) {
        const bx = i * span - boff + 60;
        ctx.fillStyle = "#cfd6e0";
        ctx.fillRect(bx, GROUND - 240, 4, 240);
        const wave = Math.sin(t * 3 + i) * 4;
        // white flag with the Restore Britain mark
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.moveTo(bx + 4, GROUND - 238);
        ctx.quadraticCurveTo(bx + 60, GROUND - 246 + wave, bx + 124, GROUND - 238 + wave);
        ctx.lineTo(bx + 124, GROUND - 176 + wave);
        ctx.quadraticCurveTo(bx + 60, GROUND - 184 + wave, bx + 4, GROUND - 176);
        ctx.closePath();
        ctx.fill();
        if (imgs.logo.complete && imgs.logo.naturalWidth)
          ctx.drawImage(imgs.logo, bx + 10, GROUND - 232 + wave * 0.6, 108, 56);
        // hanging banner
        const hx = bx + 200;
        ctx.strokeStyle = "#cfd6e0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hx - 6, GROUND - 160);
        ctx.lineTo(hx + 186, GROUND - 160);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.fillStyle = "#fff";
        ctx.fillRect(hx, GROUND - 160, 180, 34);
        ctx.fillStyle = s.festive ? "#a30d24" : "#081F40";
        ctx.fillRect(hx + 3, GROUND - 157, 174, 28);
        ctx.fillStyle = s.festive ? "#1f8a4c" : "#c8102e";
        ctx.fillRect(hx + 3, GROUND - 133, 174, 4);
        ctx.fillStyle = "#fff";
        ctx.font = "900 13px Georgia, 'Times New Roman', serif";
        ctx.textAlign = "center";
        ctx.fillText(
          s.festive ? "★ MERRY CHRISTMAS ★" : "AIM HIGH, VOTE LOWE",
          hx + 90,
          GROUND - 138,
        );
        if (s.festive) {
          // fairy lights strung from flagpole to flagpole
          const bulbs = ["#f5c518", "#c8102e", "#38bdf8", "#22c55e", "#f472b6"];
          ctx.strokeStyle = "rgba(20,30,20,0.8)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bx + 2, GROUND - 240);
          ctx.quadraticCurveTo(bx + span / 2, GROUND - 180, bx + span + 2, GROUND - 240);
          ctx.stroke();
          ctx.lineWidth = 1;
          for (let j = 1; j < 14; j++) {
            const u = j / 14,
              lx = bx + 2 + u * span,
              ly = GROUND - 240 + 4 * u * (1 - u) * 30 + 4;
            ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6 + j * 1.3 + i);
            ctx.fillStyle = bulbs[j % bulbs.length] ?? "#fff";
            ctx.beginPath();
            ctx.arc(lx, ly, 4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          drawTree(ctx, bx + 162, GROUND + 2, 150, t, i);
          drawSnowman(ctx, bx + 400, GROUND + 2);
          drawTree(ctx, bx + 300, GROUND + 2, 84, t, i + 3);
        }
      }
      // ground
      if (s.festive) {
        ctx.fillStyle = "#eef4fb";
        ctx.fillRect(0, GROUND, W, H - GROUND);
        ctx.fillStyle = "#fff";
        for (let x = -(s.dist % 90) - 45; x < W + 45; x += 90) {
          ctx.beginPath();
          ctx.ellipse(x + 45, GROUND + 2, 52, 9, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#c9d8ea";
        for (let x = -(s.dist % 60); x < W; x += 60) ctx.fillRect(x, GROUND + 22, 30, 3);
      } else {
        ctx.fillStyle = "#3a3a3a";
        ctx.fillRect(0, GROUND, W, H - GROUND);
        ctx.fillStyle = "#f5c518";
        for (let x = -(s.dist % 60); x < W; x += 60) ctx.fillRect(x, GROUND + 18, 30, 4);
      }
      // scandal columns
      for (const c of s.columns) {
        for (const [y, h] of [
          [0, c.gapY],
          [c.gapY + c.gap, GROUND - c.gapY - c.gap],
        ] as const) {
          ctx.fillStyle = "#efe9dc";
          ctx.fillRect(c.x, y, COL_W, h);
          ctx.strokeStyle = "#999";
          for (let ly = y + 8; ly < y + h; ly += 10) {
            ctx.beginPath();
            ctx.moveTo(c.x + 4, ly);
            ctx.lineTo(c.x + COL_W - 4, ly);
            ctx.stroke();
          }
          ctx.fillStyle = "#c8102e";
          ctx.fillRect(c.x - 4, y + h / 2 - 6, COL_W + 8, 12);
        }
        if (s.festive) {
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.roundRect(c.x - 5, c.gapY + c.gap - 6, COL_W + 10, 12, 6);
          ctx.fill();
          // icicles under the top piece
          for (let k = 0; k < 5; k++) {
            const ix = c.x + 7 + k * 14;
            ctx.beginPath();
            ctx.moveTo(ix - 5, c.gapY);
            ctx.lineTo(ix, c.gapY + 8 + (k % 2) * 6);
            ctx.lineTo(ix + 5, c.gapY);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.save();
        ctx.fillStyle = "#111";
        ctx.font = "bold 11px Archivo, sans-serif";
        ctx.textAlign = "center";
        ctx.fillRect(c.x - 6, c.gapY - 22, COL_W + 12, 18);
        ctx.fillStyle = "#fff";
        ctx.fillText(c.headline, c.x + COL_W / 2, c.gapY - 9);
        ctx.restore();
      }
      // riots: cones + tape
      for (const r of s.riots) {
        ctx.fillStyle = "#ff6b00";
        for (const cx of [r.x + 8, r.x + 52]) {
          ctx.beginPath();
          ctx.moveTo(cx - 10, GROUND);
          ctx.lineTo(cx, GROUND - r.h);
          ctx.lineTo(cx + 10, GROUND);
          ctx.fill();
        }
        ctx.fillStyle = "#f5c518";
        ctx.fillRect(r.x, GROUND - r.h * 0.6, 60, 8);
        ctx.fillStyle = "#111";
        for (let x = r.x; x < r.x + 60; x += 12) ctx.fillRect(x, GROUND - r.h * 0.6, 6, 8);
      }
      // coins
      for (const c of s.voteList) if (!c.taken && c.poppy) drawPoppy(ctx, c.x, c.y, t);
      for (const c of s.voteList) if (!c.taken && c.gift) drawPresent(ctx, c.x, c.y, t);
      for (const c of s.voteList)
        if (!c.taken && !c.poppy && !c.gift) {
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(Math.sin(t * 3 + c.x / 40) * 0.25);
          ctx.fillStyle = "#fff";
          ctx.fillRect(-14, -10, 28, 20);
          ctx.strokeStyle = "#051D3F";
          ctx.lineWidth = 2;
          ctx.strokeRect(-14, -10, 28, 20);
          ctx.fillStyle = "#051D3F";
          ctx.font = "bold 8px Archivo, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("VOTE", 0, -1);
          ctx.strokeStyle = "#c8102e";
          ctx.beginPath();
          ctx.moveTo(-5, 3);
          ctx.lineTo(-1, 7);
          ctx.lineTo(6, 0);
          ctx.stroke();
          ctx.restore();
        }
      for (const f of s.flyers) {
        const im = imgs[f.who];
        if (!im.complete) continue;
        if (f.smashed)
          for (let k = 1; k <= 5; k++) {
            ctx.fillStyle = `rgba(220,220,220,${0.5 - k * 0.08})`;
            ctx.beginPath();
            ctx.arc(f.x - k * 14, f.y + k * 20, 8 + k * 3, 0, Math.PI * 2);
            ctx.fill();
          }
        ctx.save();
        ctx.translate(f.x, f.y);
        if (f.smashed) {
          ctx.rotate(f.smashed * 12);
          ctx.globalAlpha = Math.max(0, 1 - f.smashed);
        }
        ctx.drawImage(im, -34, -34, 68, 68);
        ctx.restore();
        if (f.smashed && f.smashed < 0.6) {
          ctx.save();
          ctx.fillStyle = "#f5c518";
          ctx.strokeStyle = "#c8102e";
          ctx.lineWidth = 3;
          ctx.font = "900 26px Archivo, sans-serif";
          ctx.textAlign = "center";
          ctx.strokeText("SMASH!", f.x, f.y - 30);
          ctx.fillText("SMASH!", f.x, f.y - 30);
          ctx.restore();
        }
      }
      for (const r of s.runners) {
        ctx.save();
        ctx.translate(r.x, r.y - (r.ultra ? 0 : Math.abs(Math.sin(r.t * 18)) * 8));
        if (r.ultra) ctx.rotate(r.t * 14);
        ctx.scale(-1, 1);
        {
          const ri = r.mastermind ? imgs.mastermind : art(imgs.bossRun);
          if (ri.complete) ctx.drawImage(ri, -45, -70, 70, 140);
        }
        ctx.restore();
        if (r.t < 1.5) {
          ctx.save();
          ctx.fillStyle = "#f5c518";
          ctx.strokeStyle = "#051D3F";
          ctx.lineWidth = 4;
          ctx.font = "900 34px Archivo, sans-serif";
          ctx.textAlign = "center";
          {
            const msg = r.ultra
              ? `ULTRA FINISH! +${ULTRA_BONUS}`
              : r.mastermind
                ? "MASTERMIND DEFEATED!"
                : "BIRDMAN DEFEATED!";
            ctx.strokeText(msg, W / 2, H / 2 - 60);
            ctx.fillText(msg, W / 2, H / 2 - 60);
          }
          ctx.restore();
        }
      }
      if (s.bonus) {
        const b = s.bonus,
          def = BONUSES[b.who],
          im = imgs.bonus[b.who],
          size = b.who === "cameron" ? 96 : 132;
        if (im.complete && im.naturalWidth) {
          ctx.save();
          ctx.translate(b.x, b.y);
          if (b.hit) {
            ctx.rotate(b.hit * 12);
            ctx.globalAlpha = Math.max(0, 1 - b.hit);
          } else if (!bonusSolid(b))
            ctx.globalAlpha = 0.22; // faded: can't be hit
          else if (b.who === "starmer") ctx.globalAlpha = 0.92;
          const w = size * (im.naturalWidth / im.naturalHeight);
          ctx.drawImage(im, -w / 2, -size / 2, w, size);
          ctx.restore();
        }
        ctx.save();
        ctx.textAlign = "center";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#051D3F";
        if (b.hit) {
          ctx.fillStyle = "#f5c518";
          ctx.font = "900 34px Archivo, sans-serif";
          ctx.strokeText(`+${def.points}`, PLAYER_X + 90, s.y - 40 - b.hit * 40);
          ctx.fillText(`+${def.points}`, PLAYER_X + 90, s.y - 40 - b.hit * 40);
        } else {
          ctx.fillStyle = "rgba(5,29,63,0.85)";
          ctx.fillRect(W / 2 - 170, 70, 340, 24);
          ctx.fillStyle = "#f5c518";
          ctx.font = "900 13px Archivo, sans-serif";
          ctx.fillText(`★ BONUS! ${def.name} · ${def.points} POINTS ★`, W / 2, 87);
        }
        ctx.restore();
      }
      for (const p of s.tapes) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(t * 8);
        ctx.fillStyle = "#c8102e";
        ctx.fillRect(-12, -6, 24, 12);
        ctx.fillStyle = "#efe9dc";
        ctx.fillRect(-12, -2, 24, 4);
        ctx.restore();
      }
      if (s.boss) {
        const b = s.boss,
          bw = 110,
          bh = 140;
        const finishing = b.finish !== undefined,
          ultraLeft = b.ultra ?? 0;
        ctx.save();
        if (b.invuln > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.4;
        if (finishing) {
          // dazed and wobbling; sent spinning once the ultra move lands
          const k = ultraLeft > 0 ? 1 - ultraLeft / ULTRA_TIME : 0,
            hitK = Math.max(0, (k - 0.45) / 0.55);
          ctx.translate(b.x + hitK * 260, b.y - hitK * 200);
          ctx.rotate(hitK > 0 ? hitK * 10 : Math.sin(t * 9) * 0.18);
          const bi = b.mastermind ? imgs.mastermind : art(imgs.boss);
          if (bi.complete)
            ctx.drawImage(bi, b.mastermind ? -35 : -bw / 2, -bh / 2, b.mastermind ? 70 : bw, bh);
          if (!hitK) {
            ctx.fillStyle = "#f5c518";
            ctx.font = "20px sans-serif";
            ctx.textAlign = "center";
            for (let i = 0; i < 3; i++)
              ctx.fillText(
                "★",
                Math.cos(t * 5 + i * 2.1) * 34,
                -bh / 2 - 6 + Math.sin(t * 5 + i * 2.1) * 8,
              );
          }
        } else if (b.flee > 0) {
          const bob = Math.abs(Math.sin(t * 18)) * 8;
          ctx.translate(b.x, b.y - bob);
          ctx.scale(-1, 1);
          const ri = b.mastermind ? imgs.mastermind : art(imgs.bossRun);
          if (ri.complete) ctx.drawImage(ri, -45, -70, b.mastermind ? 70 : 90, 140);
        } else {
          const bi = b.mastermind ? imgs.mastermind : art(imgs.boss);
          if (bi.complete)
            ctx.drawImage(
              bi,
              b.x - (b.mastermind ? 35 : bw / 2),
              b.y - bh / 2 + b.enter * -300,
              b.mastermind ? 70 : bw,
              bh,
            );
        }
        ctx.restore();
        ctx.fillStyle = "rgba(5,29,63,0.85)";
        ctx.fillRect(W / 2 - 160, 42, 320, 26);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 12px Archivo, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          b.mastermind
            ? "FINAL BOSS · MASTERMIND"
            : s.festive
              ? "BOSS · ANDY BIRDMAN THE GRINCH"
              : "BOSS · PRIME MINISTER ANDY BIRDMAN",
          W / 2,
          54,
        );
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.fillRect(W / 2 - 150, 58, 300, 6);
        ctx.fillStyle = "#c8102e";
        ctx.fillRect(W / 2 - 150, 58, 300 * (b.hp / (b.max ?? 3)), 6);
      }
      if (s.licence) {
        const c = s.licence,
          tearing = c.rip !== undefined;
        const k = tearing ? 1 - (c.rip ?? 0) / LICENCE_RIP_TIME : 0;
        if (imgs.collector.complete && imgs.collector.naturalWidth) {
          ctx.save();
          ctx.translate(c.x + (tearing ? k * 450 : 0), c.y);
          if (tearing) {
            ctx.rotate(k * 3);
            ctx.globalAlpha = 1 - k;
          }
          ctx.drawImage(imgs.collector, -54, -70, 108, 140);
          ctx.restore();
        }
        ctx.save();
        ctx.textAlign = "center";
        ctx.strokeStyle = ink;
        ctx.lineWidth = 5;
        ctx.fillStyle = highlight;
        ctx.font = "900 25px Archivo, sans-serif";
        const message =
          c.finish !== undefined
            ? tearing
              ? `LICENCE RIPPED! +${LICENCE_RIP_POINTS}`
              : `RIP THE LICENCE! +${LICENCE_HIT_POINTS}`
            : "TV LICENCE BONUS";
        ctx.strokeText(message, W / 2, 100);
        ctx.fillText(message, W / 2, 100);
        if (c.finish !== undefined) {
          const split = Math.min(1, k * 3),
            px = PLAYER_X + 80,
            py = H / 2;
          // The hero's two hands pull the paper apart; the halves become confetti.
          for (const side of [-1, 1]) {
            ctx.save();
            ctx.translate(px + side * split * 65, py - split * 30);
            ctx.rotate(side * split * 0.8);
            ctx.fillStyle = paper;
            ctx.fillRect(side < 0 ? -48 : 0, -34, 48, 68);
            ctx.fillStyle = ink;
            ctx.font = "900 12px Archivo, sans-serif";
            ctx.fillText(side < 0 ? "TV" : "LICENCE", side < 0 ? -24 : 24, -10);
            for (let j = 0; j < 4; j++) ctx.fillRect(side < 0 ? -40 : 8, j * 8, 32, 2);
            ctx.restore();
            ctx.save();
            ctx.translate(px + side * (48 + split * 65), py - split * 30 + 15);
            ctx.fillStyle = highlight;
            ctx.strokeStyle = ink;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(-12, -12, 24, 24, 6);
            ctx.fill();
            ctx.stroke();
            for (let finger = 0; finger < 3; finger++) {
              ctx.beginPath();
              ctx.moveTo(-8, -6 + finger * 6);
              ctx.lineTo(5, -6 + finger * 6);
              ctx.stroke();
            }
            ctx.restore();
          }
          if (tearing)
            for (let j = 0; j < 22; j++) {
              ctx.fillStyle = j % 2 ? paper : highlight;
              ctx.fillRect(
                px + Math.sin(j * 12.3) * k * 200,
                py + Math.cos(j * 5.1) * k * 130 + k * 40,
                6,
                4,
              );
            }
          else {
            ctx.fillStyle = paper;
            ctx.font = "900 15px Archivo, sans-serif";
            ctx.strokeText("TAP TO RIP!", W / 2, 300);
            ctx.fillText("TAP TO RIP!", W / 2, 300);
          }
        }
        ctx.restore();
      }
      // player
      const fin = s.boss && s.boss.finish !== undefined ? s.boss : null;
      const ultraK = fin && (fin.ultra ?? 0) > 0 ? 1 - (fin.ultra ?? 0) / ULTRA_TIME : 0;
      // ultra move: wind back, then dash across to the boss
      const dash =
        fin && ultraK > 0
          ? ultraK < 0.3
            ? -40 * (ultraK / 0.3)
            : ultraK < 0.5
              ? -40 + ((ultraK - 0.3) / 0.2) * (fin.x - PLAYER_X - 20)
              : (fin.x - PLAYER_X - 60) * Math.max(0, 1 - (ultraK - 0.5) / 0.5)
          : 0;
      const charge = fin?.charge ?? 0;
      if (fin && charge > 0) {
        ctx.save();
        ctx.globalAlpha = 0.35 + charge * 0.4;
        ctx.fillStyle = "#f5c518";
        ctx.beginPath();
        ctx.arc(PLAYER_X + dash, s.y, 30 + charge * 34 + Math.sin(t * 30) * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      if (s.protection > 0) ctx.globalAlpha = Math.floor(t * 12) % 2 ? 0.45 : 1;
      ctx.translate(PLAYER_X + dash, s.y);
      ctx.rotate(Math.max(-0.4, Math.min(0.6, s.vy / 900)));
      const lunge = s.punch > 0 ? 26 : 0,
        hs = 80 * (1 + charge * 0.25);
      if (imgs.hero.complete) ctx.drawImage(imgs.hero, -hs / 2 + lunge, -hs / 2, hs, hs);
      if (s.festive) drawSantaHat(ctx, lunge + hs * 0.16, -hs * 0.4, hs / 80);
      ctx.restore();
      if (fin) {
        ctx.save();
        ctx.textAlign = "center";
        if (ultraK > 0) {
          if (ultraK > 0.45 && ultraK < 0.6) {
            ctx.fillStyle = "rgba(255,255,255,0.75)";
            ctx.fillRect(0, 0, W, H);
          }
          ctx.fillStyle = "#f5c518";
          ctx.strokeStyle = "#c8102e";
          ctx.lineWidth = 6;
          ctx.font = "900 54px Impact, 'Arial Black', Archivo, sans-serif";
          ctx.strokeText("ULTRA FINISH!", W / 2, 150);
          ctx.fillText("ULTRA FINISH!", W / 2, 150);
        } else {
          ctx.fillStyle = "rgba(0,0,0,0.45)";
          ctx.fillRect(0, 34, W, H - 34);
          const pulse = 1 + Math.sin(t * 10) * 0.05;
          ctx.translate(W / 2, 150);
          ctx.scale(pulse, pulse);
          ctx.fillStyle = "#c8102e";
          ctx.strokeStyle = "#f5c518";
          ctx.lineWidth = 6;
          ctx.font = "900 72px Impact, 'Arial Black', Archivo, sans-serif";
          ctx.strokeText("FINISH THEM!", 0, 0);
          ctx.fillText("FINISH THEM!", 0, 0);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.fillStyle = "#fff";
          ctx.font = "900 18px Archivo, sans-serif";
          ctx.fillText("TAP FAST TO POWER UP THE ULTRA MOVE", W / 2, 300);
          ctx.fillStyle = "rgba(255,255,255,0.25)";
          ctx.fillRect(W / 2 - 160, 312, 320, 16);
          ctx.fillStyle = "#f5c518";
          ctx.fillRect(W / 2 - 160, 312, 320 * charge, 16);
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2;
          ctx.strokeRect(W / 2 - 160, 312, 320, 16);
          ctx.fillStyle = "#c8102e";
          ctx.fillRect(W / 2 - 160, 334, 320 * Math.max(0, (fin.finish ?? 0) / FINISH_TIME), 4);
        }
        ctx.restore();
      }
      if (s.punch > 0) {
        ctx.save();
        ctx.fillStyle = "#f5c518";
        ctx.strokeStyle = "#c8102e";
        ctx.lineWidth = 3;
        ctx.font = "900 24px Archivo, sans-serif";
        ctx.textAlign = "center";
        ctx.strokeText("POW!", PLAYER_X + 70, s.y - 26);
        ctx.fillText("POW!", PLAYER_X + 70, s.y - 26);
        ctx.restore();
      }
      if (s.festive) {
        // snowfall: in front of the scene, behind the score bar; still for visitors who prefer reduced motion
        const ft = reduce ? 0 : t;
        ctx.fillStyle = "#fff";
        for (let i = 0; i < (reduce ? 45 : 90); i++) {
          const fx =
            (((i * 97.3 - ft * (18 + (i % 5) * 9) - s.dist * 0.3 + Math.sin(ft * 1.3 + i) * 12) %
              W) +
              W) %
            W;
          const fy = (i * 53.7 + ft * (45 + (i % 7) * 14)) % GROUND;
          // keep the hero's flight path readable
          ctx.globalAlpha =
            Math.hypot(fx - PLAYER_X, fy - s.y) < PLAYER_R + 26 ? 0.25 : 0.55 + (i % 4) * 0.12;
          ctx.beginPath();
          ctx.arc(fx, fy, 1.2 + (i % 3) * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      // HUD
      ctx.fillStyle = "rgba(5,29,63,0.85)";
      ctx.fillRect(0, 0, W, 34);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 14px Archivo, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        `♥ ${s.lives}   🗳 ${s.votes}  🌺 ${s.poppies}  💥 ${s.smashed}${s.festive ? `  🎁 ${s.presents}` : ""}  Score ${score(s)}`,
        12,
        22,
      );
      // power punch meter
      const ready = 1 - s.punchCd / PUNCH_COOLDOWN;
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fillRect(12, 40, 80, 6);
      ctx.fillStyle = ready >= 1 ? "#f5c518" : "#9aa7b8";
      ctx.fillRect(12, 40, 80 * ready, 6);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 10px Archivo, sans-serif";
      ctx.fillText(ready >= 1 ? "👊 PUNCH READY" : "👊 charging", 12, 58);
      ctx.textAlign = "right";
      ctx.fillText(st.name, W - 12, 22);
      const p = progress(s.dist),
        bx = 350,
        bw = 230;
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fillRect(bx, 14, bw, 8);
      ctx.fillStyle = "#c8102e";
      ctx.fillRect(bx, 14, bw * p, 8);
      ctx.fillStyle = "#fff";
      for (const sg of STAGES) ctx.fillRect(bx + bw * sg.at, 11, 2, 14);
    };

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      t += dt;
      if (phaseRef.current === "play") {
        const runSpec = runRef.current;
        if (!runSpec) {
          phaseRef.current = "ready";
          setPhase("ready");
          raf = requestAnimationFrame(loop);
          return;
        }
        if (activeRun !== runSpec.runId) {
          s = newGame(runSpec.seed, LEVEL, runSpec.festive);
          activeRun = runSpec.runId;
          accumulator = 0;
        }
        accumulator += dt;
        while (accumulator >= FRAME_SECONDS && !s.over && proofRef.current.frames < MAX_FRAMES) {
          const proof = proofRef.current;
          const mask = (flapRef.current ? 1 : 0) | (punchRef.current ? 2 : 0);
          if (mask) proof.inputs.push([proof.frames, mask]);
          s = step(s, FRAME_SECONDS, !!(mask & 1), !!(mask & 2));
          proof.frames++;
          accumulator -= FRAME_SECONDS;
          flapRef.current = false;
          punchRef.current = false;
        }
        if (s.over) {
          const sc = score(s),
            key = BEST_KEY;
          const prev = Number(localStorage.getItem(key) ?? 0) || 0;
          if (sc > prev) {
            localStorage.setItem(key, String(sc));
            setBest(sc);
          }
          setSaveMsg("");
          const run = runRef.current;
          runRef.current = null;
          const proof = { frames: proofRef.current.frames, inputs: [...proofRef.current.inputs] };
          phaseRef.current = "over";
          if (canSubmitArcadeRun(signedRef.current, run) && sc > 0)
            void (async () => {
              try {
                const runId = run?.runId ?? null;
                if (!runId) {
                  setSaveMsg(
                    "Couldn't reach the leaderboard for this run, so the score wasn't saved.",
                  );
                  return;
                }
                const r = await saveRef.current({ data: { runId, ...proof } });
                setSaveMsg(
                  r.ok
                    ? r.improved
                      ? `New best saved: ${r.best}`
                      : `Your best today is still ${r.best}`
                    : r.error,
                );
                if (r.ok && r.improved) setBoardTick((n) => n + 1);
              } catch {
                setSaveMsg("Couldn't save your score.");
              }
            })();
          accumulator = 0;
          setResult(s);
          setPhase("over");
        }
      } else if (phaseRef.current === "ready" && s.dist > 0)
        s = newGame(Date.now() % 100000, LEVEL, festiveRef.current);
      else if (
        phaseRef.current === "ready" &&
        (s.difficulty !== LEVEL || s.festive !== festiveRef.current)
      )
        s = newGame(Date.now() % 100000, LEVEL, festiveRef.current);
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onVis = () => {
      last = performance.now();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const flap = useCallback(async () => {
    const now = performance.now();
    if (phaseRef.current === "play") {
      flapRef.current = true;
      if (now - lastTap.current < DOUBLE_TAP_MS) {
        punchRef.current = true;
        lastTap.current = 0;
      } else lastTap.current = now;
    } else if (phaseRef.current === "ready") {
      if (startingRef.current) return;
      startingRef.current = true;
      setStarting(true);
      setSaveMsg("");
      try {
        // Guests play locally; authenticated leaderboard runs retain server verification.
        runRef.current = guestArcadeRun(Date.now() % 2147483648, festiveRef.current);
        if (signedRef.current) {
          const r = await startRun({ data: { difficulty: LEVEL } });
          if (r.ok) {
            runRef.current = { runId: r.runId, seed: r.seed, festive: r.festive };
          }
        }
      } catch {
        // A leaderboard outage must not prevent local play.
      } finally {
        proofRef.current = { frames: 0, inputs: [] };
        phaseRef.current = "play";
        setPhase("play");
        flapRef.current = true;
        startingRef.current = false;
        setStarting(false);
      }
    }
  }, [startRun]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [flap]);

  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const shareRun = result
    ? { score: score(result), won: result.won, stage: stageAt(result.dist).name, festive }
    : null;
  const shareText = shareRun ? scoreShareText(shareRun) : "";
  const xShareText = shareRun ? xScoreShareText(shareRun) : "";
  const shareUrl = absoluteUrl(scoreSharePath(festive));
  const copyScore = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      setCopied(true);
      setCopyError(false);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopyError(true);
    }
  };

  return (
    <>
      <div
        ref={box}
        className={
          full
            ? "game-fs-layer fixed inset-0 z-[2147483000] select-none overflow-hidden bg-night touch-none"
            : "relative mt-4 select-none overflow-hidden rounded-lg border border-night-line"
        }
      >
        <div
          style={
            rotated
              ? {
                  position: "fixed",
                  top: 0,
                  left: 0,
                  width: "100dvh",
                  height: "100dvw",
                  transform: "rotate(90deg) translateY(-100%)",
                  transformOrigin: "top left",
                }
              : undefined
          }
          className={
            full ? "relative flex h-full w-full flex-col items-center justify-center" : "relative"
          }
        >
          <Button
            type="button"
            size="icon"
            variant="ghost"
            title={musicOn ? "Turn music off" : "Turn music on"}
            onClick={toggleMusic}
            aria-pressed={musicOn}
            aria-label={musicOn ? "Turn music off" : "Turn music on"}
            className="absolute right-12 top-1 z-20 size-8 min-h-0 bg-night-panel/60 text-night-fg backdrop-blur"
          >
            {musicOn ? <Music2 /> : <VolumeX />}
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            title={full ? "Exit full screen" : "Full screen"}
            onClick={toggleFull}
            aria-label={full ? "Exit full screen" : "Full screen"}
            className="absolute right-2 top-1 z-20 size-8 min-h-0 bg-night-panel/60 text-night-fg backdrop-blur"
          >
            {full ? <Minimize /> : <Maximize />}
          </Button>
          <canvas
            ref={canvas}
            width={W}
            height={H}
            onPointerDown={(e) => {
              e.preventDefault();
              flap();
            }}
            className={
              full
                ? "block aspect-[16/9] max-h-full max-w-full w-auto h-auto touch-none bg-night"
                : "block aspect-[16/9] w-full touch-none bg-night"
            }
            style={
              full
                ? {
                    width: rotated
                      ? "min(100dvh, calc(100dvw * 16 / 9))"
                      : "min(100vw, calc(100dvh * 16 / 9))",
                  }
                : undefined
            }
            aria-label="Aim High, Vote Lowe game area. Press space or tap to fly."
          />
          <LiveStatsStrip overlay interactive={phase !== "play"} />
          {phase !== "play" && (
            <div className="absolute inset-0 flex items-center justify-center bg-night/70 p-4 text-center">
              <div className="max-h-full max-w-sm overflow-y-auto rounded-lg bg-night-panel p-5">
                {phase === "ready" ? (
                  <>
                    <h2 className="text-2xl font-semibold">
                      {festive
                        ? "🎄 Christmas edition: London → Manchester"
                        : "London → Manchester"}
                    </h2>
                    {festive && (
                      <p className="mt-2 text-sm font-medium">
                        Merry Christmas! Grab the presents for {PRESENT_POINTS} extra points each —
                        and watch out for Andy Birdman, who has gone Grinch-green.
                      </p>
                    )}
                    <p className="mt-2 text-sm text-night-muted">
                      One game for everyone: it starts nice and easy with three lives, then gets
                      harder the further you fly. Tap, click or press space to fly as RUPERT AIM
                      HIGH VOTE LOWE. Collect votes, blast Kemi Had Enough, Banana Mahmood, Angela
                      Raver, Sadiq Can't and Zack Boobanski off the screen, grab poppies for bonus
                      points, dodge scandals and riot barricades, ram Prime Minister Andy Birdman to
                      send him running, then take down the MASTERMIND behind it all. Catch the two
                      TV Licence men in London for 100 points each, then tap to rip their licence
                      for 200 more. Double-tap for a power punch that smashes through a scandal.
                      Catch the bonus characters for big points — Little Pig Cameron (150), Tony the
                      Devil (250) and the Ghost of Starmer (500, only while he's solid). When a boss
                      is beaten and FINISH THEM appears, tap fast to power up an ultra finishing
                      move for {ULTRA_BONUS} extra points.
                    </p>
                    <Button
                      onClick={flap}
                      disabled={starting}
                      className="mt-4 rounded-md bg-primary px-5 py-2 font-medium text-primary-foreground"
                    >
                      {starting ? "Starting…" : "Start"}
                    </Button>
                    {saveMsg ? (
                      <p role="alert" className="mt-2 text-sm text-night-muted">
                        {saveMsg}
                      </p>
                    ) : null}
                  </>
                ) : (
                  result && (
                    <>
                      <h2 className="text-2xl font-semibold">
                        {result.won ? "Mission complete!" : "Mission failed"}
                      </h2>
                      <p className="mt-1 text-sm text-night-muted">{result.cause}</p>
                      <p className="mt-3 text-3xl font-semibold">{score(result)}</p>
                      <p className="text-sm text-night-muted">
                        {result.votes} votes · {result.poppies} poppies · {result.smashed} MPs
                        smashed · {result.bossesBeaten} boss wins · {result.ultras} ultra finishes ·{" "}
                        {result.licenceHits} licence men · {result.licenceRips} licences ripped ·{" "}
                        {result.festive ? `${result.presents} presents · ` : ""}
                        {result.bonusHits} bonus characters ({result.bonusPoints} points) ·{" "}
                        {Math.round(progress(result.dist) * 100)}% of the way · Best {best}
                      </p>
                      <p className="mt-2 text-xs text-night-muted">
                        {signedIn ? (
                          saveMsg
                        ) : (
                          <>
                            <a href="/auth" className="underline">
                              Sign in
                            </a>{" "}
                            to save your score to the leaderboard.
                          </>
                        )}
                      </p>
                      <div className="mt-4 flex justify-center gap-2">
                        <Button
                          onClick={() => {
                            setResult(null);
                            setPhase("ready");
                          }}
                          className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground"
                        >
                          Play again
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={copyScore}
                          className="rounded-md border border-night-line px-4 py-2"
                        >
                          {copied ? "Copied!" : "Copy score"}
                        </Button>
                      </div>
                      <div
                        className="mt-3 flex flex-wrap justify-center gap-1.5"
                        aria-label="Share your score"
                      >
                        {SHARE_TARGETS.map((t) => (
                          <a
                            key={t.key}
                            href={t.href(shareUrl, t.key === "x" ? xShareText : shareText)}
                            target="_blank"
                            rel="noreferrer noopener"
                            title={`Share on ${t.label}`}
                            aria-label={`Share on ${t.label}`}
                            className="inline-flex items-center gap-1 rounded-md border border-night-line px-2 py-1 text-xs"
                          >
                            <t.icon className="size-3.5" aria-hidden="true" />
                            {t.label}
                          </a>
                        ))}
                      </div>
                      {copyError && (
                        <p role="alert" className="mt-2 break-all text-xs text-night-muted">
                          Couldn't copy. Your score: {score(result)} — {shareUrl}
                        </p>
                      )}
                    </>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="mt-6">
        <ArcadeLeaderboard refresh={boardTick} />
      </div>
    </>
  );
}
