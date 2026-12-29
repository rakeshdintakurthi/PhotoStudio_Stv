"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, Volume2, VolumeX } from "lucide-react";

export function NewYearCelebration({
  studioName = "STV — Student TV",
  logoUrl = "/branding/studio-logo.png",
  exploreLabel = "Explore Galleries",
}: {
  studioName?: string;
  logoUrl?: string | null;
  exploreLabel?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  }

  return (
    <section className="relative flex min-h-[76vh] w-full items-end overflow-hidden bg-[#0B1328] text-white sm:items-center">
      {/* Full-Bleed Seamless Opening Video (No Player Controls/Chrome) */}
      <video
        ref={videoRef}
        src="/branding/new-year-intro.mp4"
        autoPlay
        muted={muted}
        loop
        playsInline
        preload="auto"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />

      {/* Soft Gradient Overlay for Readability */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1328]/85 via-[#0B1328]/40 to-[#0B1328]/25" />

      {/* Subtle Sound Toggle */}
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? "Unmute video" : "Mute video"}
        className="absolute right-5 top-5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/35 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-black/55"
      >
        {muted ? <VolumeX className="h-3.5 w-3.5 text-[#FDE047]" /> : <Volume2 className="h-3.5 w-3.5 text-[#FDE047]" />}
        {muted ? "Sound Off" : "Sound On"}
      </button>

      {/* Centered / Editorial Opening Content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
        {logoUrl && (
          <div className="animate-float-slow mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-white p-1.5 shadow-2xl ring-4 ring-[#FDE047]/80">
            <img
              src={logoUrl}
              alt={studioName}
              className="h-full w-full rounded-full object-cover"
            />
          </div>
        )}

        <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/35 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.22em] text-[#FDE047] backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5" />
          {studioName}
          <Sparkles className="h-3.5 w-3.5" />
        </p>

        <h1 className="font-editorial mt-4 text-4xl font-bold tracking-tight text-white drop-shadow-md sm:text-6xl lg:text-7xl">
          Happy New Year 2026
        </h1>

        <p className="mt-3 text-xl font-bold text-[#FDE047] drop-shadow-md sm:text-3xl">
          మీకు మరియు మీ కుటుంబ సభ్యులకు నూతన సంవత్సర శుభాకాంక్షలు
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/galleries"
            className="inline-flex items-center gap-2.5 rounded-full bg-[#C81E2B] px-8 py-4 text-sm font-semibold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-[#AD1823]"
          >
            {exploreLabel}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/#about"
            className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-7 py-4 text-sm font-medium text-white backdrop-blur-md transition hover:border-white hover:bg-white/20"
          >
            About Studio
          </Link>
        </div>
      </div>
    </section>
  );
}
