"use client";

import { useEffect, useRef, useState } from "react";
import { SkipForward } from "lucide-react";

type Phase = "idle" | "book" | "letter" | "logo" | "exiting" | "done";

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  isCross: boolean;
}

export function OpeningIntro({
  logoUrl = "/branding/studio-logo.png",
  studioName = "STV — Student TV",
}: {
  logoUrl?: string | null;
  studioName?: string;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const skippedRef = useRef(false);

  function clearAllTimers() {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }

  useEffect(() => {
    const alreadySeen = window.sessionStorage.getItem("stv_intro_seen") === "1";
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const raf = window.requestAnimationFrame(() => {
      if (alreadySeen || reducedMotion || skippedRef.current) {
        setPhase("done");
        return;
      }

      window.sessionStorage.setItem("stv_intro_seen", "1");
      setPhase("book");
      timersRef.current = [
        window.setTimeout(() => {
          if (!skippedRef.current) setPhase("letter");
        }, 2400),
        window.setTimeout(() => {
          if (!skippedRef.current) setPhase("logo");
        }, 5200),
        window.setTimeout(() => {
          if (!skippedRef.current) setPhase("exiting");
        }, 8300),
        window.setTimeout(() => {
          setPhase("done");
        }, 9100),
      ];
    });

    return () => {
      window.cancelAnimationFrame(raf);
      clearAllTimers();
    };
  }, []);

  // 60 FPS Golden Dust & Magical Sparkles Canvas
  useEffect(() => {
    if (phase === "idle" || phase === "done") return;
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

    const particles: Sparkle[] = [];
    let rafId = 0;

    const spawnParticle = (burst: boolean) => {
      const cx = canvas.width / 2;
      const originY = phase === "logo" ? canvas.height * 0.52 : canvas.height * 0.68;
      const spreadX = burst ? (Math.random() - 0.5) * 140 : (Math.random() - 0.5) * canvas.width * 0.7;
      particles.push({
        x: cx + spreadX,
        y: originY + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * (burst ? 1.4 : 0.6),
        vy: -(0.7 + Math.random() * (burst ? 2.4 : 1.3)),
        size: 1.5 + Math.random() * 3.2,
        alpha: 0.7 + Math.random() * 0.3,
        decay: 0.004 + Math.random() * 0.005,
        isCross: Math.random() > 0.72,
      });
    };

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (particles.length < 110) {
        spawnParticle(phase === "book" || phase === "letter");
        if (Math.random() > 0.35) spawnParticle(true);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0 || p.y < -20) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = "#FDE68A";
        ctx.shadowColor = "#F59E0B";
        ctx.shadowBlur = 10;

        if (p.isCross) {
          // 4-point magical sparkle
          ctx.beginPath();
          const s = p.size * 2.1;
          ctx.moveTo(p.x, p.y - s);
          ctx.quadraticCurveTo(p.x, p.y, p.x + s, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + s);
          ctx.quadraticCurveTo(p.x, p.y, p.x - s, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - s);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [phase]);

  function handleSkip() {
    skippedRef.current = true;
    clearAllTimers();
    window.sessionStorage.setItem("stv_intro_seen", "1");
    setPhase("exiting");
    timersRef.current.push(window.setTimeout(() => setPhase("done"), 500));
  }

  if (phase === "idle" || phase === "done") return null;

  return (
    <div
      aria-label="Opening animation"
      className={`fixed inset-0 z-50 overflow-hidden bg-[#0E0A07] text-white transition-opacity duration-700 ${
        phase === "exiting" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Dark Vintage Library Background (Blurred Bookshelves + Warm Vignette) */}
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at 50% 62%, rgba(217, 155, 56, 0.32) 0%, rgba(42, 26, 14, 0.72) 45%, #090604 88%)",
          }}
        />
        {/* Left & Right Library Bookshelf Silhouettes */}
        <div className="absolute inset-y-0 left-0 hidden w-56 bg-gradient-to-r from-[#1A110B]/95 to-transparent opacity-80 blur-[1px] sm:block">
          <div className="h-full w-full bg-[repeating-linear-gradient(180deg,transparent_0px,transparent_92px,rgba(82,53,30,0.45)_94px,rgba(30,18,10,0.9)_102px)]" />
        </div>
        <div className="absolute inset-y-0 right-0 hidden w-56 bg-gradient-to-l from-[#1A110B]/95 to-transparent opacity-80 blur-[1px] sm:block">
          <div className="h-full w-full bg-[repeating-linear-gradient(180deg,transparent_0px,transparent_92px,rgba(82,53,30,0.45)_94px,rgba(30,18,10,0.9)_102px)]" />
        </div>
        {/* Dark Wooden Table Surface */}
        <div
          className="absolute inset-x-0 bottom-0 h-[34%]"
          style={{
            background:
              "linear-gradient(180deg, rgba(28,18,11,0.4) 0%, #1B110A 35%, #0D0704 100%)",
            borderTop: "1px solid rgba(212,175,55,0.12)",
          }}
        />
      </div>

      {/* Volumetric Golden Light Rays Emerging From Book Spine */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-[28%] flex justify-center"
        style={{ transformOrigin: "bottom center", animation: "raysExpand 3.2s ease-out forwards" }}
      >
        <div
          className="h-[72vh] w-[92vw] max-w-4xl opacity-80 blur-[2px]"
          style={{
            background:
              "conic-gradient(from 152deg at 50% 100%, transparent 0deg, rgba(253,224,71,0.34) 10deg, transparent 18deg, rgba(251,191,36,0.45) 26deg, transparent 34deg, rgba(254,240,138,0.5) 42deg, transparent 50deg, rgba(245,158,11,0.3) 56deg, transparent 62deg)",
            maskImage: "linear-gradient(to top, black 15%, transparent 95%)",
            WebkitMaskImage: "linear-gradient(to top, black 15%, transparent 95%)",
          }}
        />
      </div>

      {/* Floating Golden Dust & Sparkles Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full"
      />

      {/* Skip Intro Button */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute right-5 top-5 z-30 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-4 py-2 text-xs font-semibold tracking-wider text-amber-100 backdrop-blur-md transition hover:border-[#FDE047] hover:text-white"
      >
        Skip Intro
        <SkipForward className="h-3.5 w-3.5" />
      </button>

      {/* Center Stage: Open 3D Book -> Rising 3D "S" -> Complete STV Logo */}
      <div className="relative z-20 flex h-full w-full flex-col items-center justify-center px-4">
        {/* Phase 2: Glowing 3D "S" Emerging */}
        {phase === "letter" && (
          <div
            className="pointer-events-none absolute flex items-center justify-center"
            style={{ animation: "letterRise 2.9s cubic-bezier(0.22, 1, 0.36, 1) forwards" }}
          >
            <span
              className="font-editorial select-none text-[120px] font-black leading-none text-white sm:text-[165px]"
              style={{
                textShadow:
                  "0 0 24px rgba(253,224,71,0.95), 0 0 60px rgba(245,158,11,0.85), 4px 6px 0px #B4822C, 7px 10px 0px #5C3D11",
              }}
            >
              S
            </span>
          </div>
        )}

        {/* Phase 3: Complete Original STV Logo + Tagline */}
        {(phase === "logo" || phase === "exiting") && (
          <div
            className="relative flex flex-col items-center text-center"
            style={{ animation: "logoBloom 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards" }}
          >
            <div className="relative">
              {/* Lens Flare Sweep */}
              <div
                className="pointer-events-none absolute -inset-x-24 top-1/2 h-1 -translate-y-1/2 bg-gradient-to-r from-transparent via-[#FEF08A] to-transparent blur-[2px]"
                style={{ animation: "lensSweep 1.8s ease-out forwards" }}
              />
              {logoUrl && (
                <div className="flex h-44 w-44 items-center justify-center overflow-hidden rounded-full bg-white p-2 shadow-[0_0_60px_rgba(253,224,71,0.45)] ring-4 ring-[#FDE047]/70 sm:h-56 sm:w-56">
                  <img
                    src={logoUrl}
                    alt={studioName}
                    className="h-full w-full rounded-full object-cover"
                  />
                </div>
              )}
            </div>

            <p className="font-editorial mt-7 text-2xl font-medium tracking-[0.22em] text-amber-100 drop-shadow-[0_2px_12px_rgba(253,224,71,0.45)] sm:text-3xl">
              student telugu tv
            </p>
          </div>
        )}

        {/* Realistic 3D Open Ancient Book on Wooden Table */}
        <div
          className={`absolute bottom-[13%] flex items-end justify-center transition-all duration-1000 ${
            phase === "logo" || phase === "exiting" ? "translate-y-8 opacity-25" : "opacity-100"
          }`}
          style={{ perspective: "1400px" }}
        >
          <div className="relative flex h-32 w-[300px] items-stretch justify-center sm:h-40 sm:w-[460px]">
            {/* Book Leather Cover Base */}
            <div className="absolute -inset-x-3 -bottom-2.5 top-2 rounded-lg border-2 border-[#B8863B]/60 bg-gradient-to-b from-[#3B2112] to-[#1E0F08] shadow-[0_24px_45px_rgba(0,0,0,0.85)]" />

            {/* Left Page Stack */}
            <div className="relative z-10 flex-1 rounded-l-md border-r border-amber-900/40 bg-gradient-to-r from-[#D6BE96] via-[#EFE0C2] to-[#F7ECD6] p-3 shadow-inner">
              <div className="h-full w-full space-y-2 opacity-30">
                <div className="h-1.5 w-4/5 rounded bg-[#5C4024]" />
                <div className="h-1.5 w-full rounded bg-[#5C4024]" />
                <div className="h-1.5 w-3/4 rounded bg-[#5C4024]" />
                <div className="h-1.5 w-5/6 rounded bg-[#5C4024]" />
              </div>
            </div>

            {/* Glowing Center Spine */}
            <div className="relative z-20 w-3 bg-gradient-to-b from-[#FEF08A] via-[#F59E0B] to-[#78350F] shadow-[0_0_40px_14px_rgba(253,224,71,0.75)]" />

            {/* Right Page Stack */}
            <div className="relative z-10 flex-1 rounded-r-md border-l border-amber-900/40 bg-gradient-to-l from-[#D6BE96] via-[#EFE0C2] to-[#F7ECD6] p-3 shadow-inner">
              <div className="h-full w-full space-y-2 opacity-30">
                <div className="h-1.5 w-4/5 rounded bg-[#5C4024]" />
                <div className="h-1.5 w-full rounded bg-[#5C4024]" />
                <div className="h-1.5 w-3/4 rounded bg-[#5C4024]" />
                <div className="h-1.5 w-5/6 rounded bg-[#5C4024]" />
              </div>
            </div>

            {/* Animated 3D Turning Pages */}
            <div
              className="pointer-events-none absolute right-0 top-0 z-20 h-full w-1/2 origin-left rounded-r-md border border-amber-800/20 bg-gradient-to-l from-[#E8D5B2] to-[#FAF0DC]"
              style={{ animation: "pageFlip1 1.4s ease-in-out 0.15s forwards" }}
            />
            <div
              className="pointer-events-none absolute right-0 top-0 z-20 h-full w-1/2 origin-left rounded-r-md border border-amber-800/20 bg-gradient-to-l from-[#E2CCA5] to-[#FAF0DC]"
              style={{ animation: "pageFlip2 1.6s ease-in-out 0.7s forwards" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
