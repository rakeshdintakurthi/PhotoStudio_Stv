"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Sparkles, X } from "lucide-react";

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vr: number;
  color: string;
  alpha: number;
}

const COLORS = ["#D4AF37", "#FACC15", "#C81E2B", "#1E3A8A", "#F59E0B"];

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  rotation: number,
  color: string,
  alpha: number
) {
  const spikes = 5;
  const innerR = outerR * 0.44;
  let rot = (Math.PI / 2) * 3 + rotation;
  const step = Math.PI / spikes;

  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function NewYearCelebration({
  studioName = "STV — Student TV",
  logoUrl = "/branding/studio-logo.png",
}: {
  studioName?: string;
  logoUrl?: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    const particles: StarParticle[] = Array.from({ length: 120 }, (_, idx) => {
      if (idx < 60) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.2 + Math.random() * 6.2;
        return {
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          size: 7 + Math.random() * 11,
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.09,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          alpha: 0.95,
        };
      }
      return {
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.4,
        vx: (Math.random() - 0.5) * 1.8,
        vy: 2 + Math.random() * 3.4,
        size: 6 + Math.random() * 10,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.08,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        alpha: 0.9,
      };
    });

    const start = performance.now();
    const duration = 5200;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (elapsed > 4200) {
        setFading(true);
      }

      const fadeProgress = elapsed > 4200 ? (elapsed - 4200) / (duration - 4200) : 0;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.025;
        p.rotation += p.vr;
        drawStar(ctx, p.x, p.y, p.size, p.rotation, p.color, p.alpha * (1 - fadeProgress));
      }

      if (elapsed < duration) {
        rafId = requestAnimationFrame(tick);
      } else {
        setVisible(false);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      onClick={() => setVisible(false)}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-white/90 px-4 backdrop-blur-md transition-opacity duration-700 ${
        fading ? "opacity-0" : "opacity-100"
      }`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-xl rounded-3xl border border-[#D4AF37]/45 bg-gradient-to-b from-white via-slate-50/90 to-amber-50/80 p-8 text-center shadow-2xl sm:p-10"
      >
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Close greeting"
          className="absolute right-4 top-4 rounded-full border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:text-[#132247]"
        >
          <X className="h-4 w-4" />
        </button>

        {logoUrl && (
          <div className="animate-float-slow mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-white p-1.5 shadow-lg ring-4 ring-[#D4AF37]/70">
            <img
              src={logoUrl}
              alt={studioName}
              className="h-full w-full rounded-full object-cover"
            />
          </div>
        )}

        <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-amber-50 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-[#9A7420]">
          <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
          {studioName}
          <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
        </p>

        <h2 className="font-editorial mt-4 text-4xl font-bold tracking-tight text-[#132247] sm:text-5xl">
          Happy New Year 2026
        </h2>
        <p className="mt-3 text-lg font-bold leading-snug text-[#C81E2B] sm:text-2xl">
          మీకు మరియు మీ కుటుంబ సభ్యులకు నూతన సంవత్సర శుభాకాంక్షలు
        </p>

        <button
          type="button"
          onClick={() => setVisible(false)}
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#132247] px-8 py-3.5 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#1E3A8A]"
        >
          Enter Website
          <ArrowRight className="h-4 w-4 text-[#FDE047]" />
        </button>
      </div>
    </div>
  );
}
