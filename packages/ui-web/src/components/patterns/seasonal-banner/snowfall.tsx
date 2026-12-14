"use client";

import { useEffect, useRef } from "react";
import { cn } from "../../../lib/cn";

type Flake = { x: number; y: number; z: number; r: number; vy: number; sway: number; freq: number; phase: number };

// Soft flakes gain nothing from retina density; 1x keeps the per-frame redraw cheap on phones.
const MAX_DPR = 1;
// Depth-of-field sprites: far flakes are small and crisp, near flakes larger and softer.
const SPRITES = [
  { size: 8, core: 0.55, alpha: 0.55 },
  { size: 14, core: 0.4, alpha: 0.8 },
  { size: 32, core: 0.08, alpha: 0.7 },
];

function sprite({ size, core, alpha }: (typeof SPRITES)[number], dpr: number) {
  const px = Math.ceil(size * dpr);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
  g.addColorStop(0, `rgb(255 255 255 / ${alpha})`);
  g.addColorStop(core, `rgb(255 255 255 / ${alpha * 0.85})`);
  g.addColorStop(1, "rgb(255 255 255 / 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, px, px);
  return canvas;
}

function spawn(w: number, h: number, y?: number): Flake {
  const z = Math.random() ** 1.7; // most flakes sit far away
  return {
    x: Math.random() * w,
    y: y ?? Math.random() * h,
    z,
    r: 1.7 + z * z * 8, // squared: only the nearest few become large, soft foreground flakes
    vy: 16 + z * 58,
    sway: 4 + z * 22,
    freq: 0.25 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
  };
}

/** Decorative canvas snowfall for dark imagery; pauses offscreen and draws one still frame under reduced motion. */
export function Snowfall({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(devicePixelRatio || 1, MAX_DPR);
    const sprites = SPRITES.map((s) => sprite(s, dpr));
    let w = 0, h = 0, flakes: Flake[] = [], frame = 0, last = 0, visible = true;

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(150, Math.max(36, (w * h) / 6500)) * (still ? 0.5 : 1));
      flakes = Array.from({ length: count }, (_, i) => flakes[i] ?? spawn(w, h));
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        const s = sprites[f.z < 0.35 ? 0 : f.z < 0.75 ? 1 : 2];
        const d = f.r * (s === sprites[2] ? 3.2 : 3);
        const x = f.x + Math.sin(t * f.freq + f.phase) * f.sway;
        ctx.globalAlpha = f.z > 0.75 ? 0.55 : 0.5 + f.z * 0.5;
        ctx.drawImage(s, x - d / 2, f.y - d / 2, d, d);
      }
    };

    const tick = (now: number) => {
      const t = now / 1000;
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      // Two slow sine waves make gusts; near flakes catch more wind (parallax).
      const wind = Math.sin(t * 0.13) * 10 + Math.sin(t * 0.041 + 1.3) * 16;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy * dt;
        f.x += wind * (0.3 + f.z) * dt;
        if (f.y - f.r * 3 > h) flakes[i] = spawn(w, h, -f.r * 3);
        else if (f.x < -40) f.x += w + 80;
        else if (f.x > w + 40) f.x -= w + 80;
      }
      draw(t);
      frame = visible ? requestAnimationFrame(tick) : 0;
    };

    const ro = new ResizeObserver(() => {
      resize();
      if (still) draw(0);
    });
    ro.observe(canvas);
    resize();
    canvas.dataset.ready = "";
    if (still) {
      draw(0);
      return () => ro.disconnect();
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    });
    io.observe(canvas);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={cn(
        "opacity-0 transition-opacity duration-1000 ease-standard data-ready:opacity-100", className)}
    />
  );
}
