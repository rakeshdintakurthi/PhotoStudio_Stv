"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  FolderDown,
  Lock,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from "lucide-react";
import type { Photo } from "@/lib/db";
import { useLanguage } from "@/components/LanguageProvider";

interface EventDetails {
  id: number;
  title: string;
  school_name: string;
  share_code: string;
  event_date: string;
  academic_year: string;
  category: string;
  description: string;
  allow_downloads: number;
  watermark_enabled: number;
}

export function EventGalleryClient({
  event,
  photos,
  requiresPassword,
}: {
  event: EventDetails;
  photos: Photo[];
  requiresPassword: boolean;
}) {
  const { t } = useLanguage();
  const [unlocked, setUnlocked] = useState(!requiresPassword);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [unlocking, setUnlocking] = useState(false);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    setZoom(1);
  }, []);

  const showPrev = useCallback(() => {
    setZoom(1);
    setLightboxIndex((idx) => (idx === null ? null : (idx - 1 + photos.length) % photos.length));
  }, [photos.length]);

  const showNext = useCallback(() => {
    setZoom(1);
    setLightboxIndex((idx) => (idx === null ? null : (idx + 1) % photos.length));
  }, [photos.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex, closeLightbox, showPrev, showNext]);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setUnlocking(true);
    try {
      const res = await fetch(`/api/galleries/${event.share_code}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Incorrect password.");
        setUnlocking(false);
        return;
      }
      setUnlocked(true);
      window.location.reload();
    } catch {
      setError("Network error. Please try again.");
      setUnlocking(false);
    }
  }

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <div className="rounded-2xl border border-[#E5DEC9] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F1ECE3] text-[#B8924A]">
            <Lock className="h-6 w-6" />
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#B8924A]">
            {event.school_name}
          </p>
          <h1 className="font-editorial mt-1.5 text-3xl font-semibold text-[#121110]">
            {event.title}
          </h1>
          <p className="mt-2 text-sm text-[#6D675F]">{t.album.unlockTitle}</p>

          <form onSubmit={handleUnlock} className="mt-6 space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.album.passwordPlaceholder}
              required
              className="w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-4 py-3 text-center text-sm focus:border-[#B8924A] focus:outline-none"
            />
            {error && <p className="text-xs font-medium text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={unlocking}
              className="w-full rounded-full bg-[#121110] px-6 py-3 text-sm font-semibold text-[#FAF8F5] transition hover:bg-[#272420] disabled:opacity-60"
            >
              {unlocking ? t.album.verifying : t.album.unlockBtn}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;

  return (
    <div>
      {/* Album Header */}
      <section className="border-b border-slate-200 bg-slate-50 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/galleries"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 transition hover:text-[#132247]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.album.backAll}
          </Link>

          <div className="mt-5 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C81E2B]">
                {event.school_name} • {event.academic_year}
              </p>
              <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#132247] sm:text-5xl">
                {event.title}
              </h1>
              {event.description && (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  {event.description}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#132247]" />
                  {event.event_date}
                </span>
                <span>•</span>
                <span>{photos.length} {t.album.photographs}</span>
                {event.watermark_enabled === 1 && event.allow_downloads === 1 && (
                  <>
                    <span>•</span>
                    <span>{t.album.watermarked}</span>
                  </>
                )}
              </div>
            </div>

            {event.allow_downloads === 1 && photos.length > 0 && (
              <a
                href={`/api/galleries/${event.share_code}/download-all`}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#0F1A36] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#162447]"
              >
                <FolderDown className="h-4 w-4 text-[#E2B76B]" />
                {t.album.downloadZip}
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Photo Grid */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {photos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8CEBE] bg-[#F1ECE3]/40 p-14 text-center">
            <p className="font-editorial text-2xl font-medium text-[#121110]">
              Photographs are being curated
            </p>
            <p className="mt-2 text-sm text-[#6D675F]">
              Please check back shortly — new photographs will appear here soon.
            </p>
          </div>
        ) : (
          <div className="columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3 xl:columns-4">
            {photos.map((photo, index) => (
              <div
                key={photo.id}
                className="group relative break-inside-avoid overflow-hidden rounded-xl border border-[#E5DEC9] bg-[#1C1A17] shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setLightboxIndex(index);
                  }}
                  className="block w-full cursor-zoom-in focus:outline-none"
                >
                  <img
                    src={photo.thumb_url || photo.url}
                    alt={`${event.title} photo ${index + 1}`}
                    loading="lazy"
                    className="w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </button>

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                <div className="absolute bottom-3 right-3 flex items-center gap-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setLightboxIndex(index);
                    }}
                    aria-label="View full screen"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-sm transition hover:bg-[#B8924A] hover:text-[#121110]"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                  {event.allow_downloads === 1 && (
                    <a
                      href={`/api/photos/${photo.id}/download`}
                      aria-label="Download photo"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-sm transition hover:bg-[#B8924A] hover:text-[#121110]"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Fullscreen Lightbox */}
      {activePhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
            <div className="text-xs sm:text-sm">
              <span className="font-semibold text-[#C9A45C]">
                {lightboxIndex + 1} / {photos.length}
              </span>
              <span className="ml-3 hidden text-white/70 sm:inline">{event.title}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                aria-label="Zoom out"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[44px] text-center text-xs text-white/80">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
                aria-label="Zoom in"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              {zoom > 1 && (
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  aria-label="Reset zoom"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}

              {event.allow_downloads === 1 && (
                <a
                  href={`/api/photos/${activePhoto.id}/download`}
                  className="ml-2 inline-flex items-center gap-1.5 rounded-full bg-[#B8924A] px-4 py-2 text-xs font-semibold text-[#121110] transition hover:bg-[#C9A45C]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.album.downloadBtn}</span>
                </a>
              )}

              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close lightbox"
                className="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/25"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Image Canvas */}
          <div className="relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8">
            {photos.length > 1 && (
              <button
                type="button"
                onClick={showPrev}
                aria-label="Previous photo"
                className="fixed left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/20 transition hover:bg-[#B8924A] hover:text-[#121110] sm:left-6"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <img
              src={activePhoto.url}
              alt={`${event.title} full view`}
              onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
              style={{ transform: `scale(${zoom})` }}
              className="max-h-[82vh] max-w-full rounded-lg object-contain transition-transform duration-200 select-none"
            />

            {photos.length > 1 && (
              <button
                type="button"
                onClick={showNext}
                aria-label="Next photo"
                className="fixed right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/20 transition hover:bg-[#B8924A] hover:text-[#121110] sm:right-6"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
