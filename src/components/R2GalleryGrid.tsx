"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, X, ZoomIn, ZoomOut } from "lucide-react";

export interface R2ImageItem {
  key: string;
  url: string;
}

export function R2GalleryGrid({ images }: { images: R2ImageItem[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const activeImage = activeIndex !== null ? images[activeIndex] : null;

  const closeLightbox = useCallback(() => {
    setActiveIndex(null);
    setZoomed(false);
  }, []);

  const showPrev = useCallback(() => {
    setZoomed(false);
    setActiveIndex((prev) => (prev === null ? null : (prev - 1 + images.length) % images.length));
  }, [images.length]);

  const showNext = useCallback(() => {
    setZoomed(false);
    setActiveIndex((prev) => (prev === null ? null : (prev + 1) % images.length));
  }, [images.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") showPrev();
      else if (e.key === "ArrowRight") showNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, closeLightbox, showPrev, showNext]);

  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {images.map((img, idx) => (
          <div
            key={img.key}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <button
              type="button"
              onClick={() => {
                setZoomed(false);
                setActiveIndex(idx);
              }}
              className="block w-full cursor-zoom-in text-left"
            >
              <img
                src={img.url}
                alt={`Studio photo ${idx + 1}`}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </button>
            <a
              href={`/api/r2-photos/download?key=${encodeURIComponent(img.key)}`}
              className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#132247]/90 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#132247]"
            >
              <Download className="h-3 w-3" />
              Download
            </a>
          </div>
        ))}
      </div>

      {/* Full-Screen In-Page Lightbox */}
      {activeImage && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={closeLightbox}
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white"
        >
          {/* Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between px-4 py-3 sm:px-6"
          >
            <span className="text-xs font-medium tracking-wider text-slate-300">
              {activeIndex + 1} / {images.length}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
              >
                {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
                {zoomed ? "Fit" : "Zoom"}
              </button>

              <a
                href={`/api/r2-photos/download?key=${encodeURIComponent(activeImage.key)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C81E2B] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#AE1723]"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>

              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close photo viewer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Image Stage */}
          <div className="relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8">
            {images.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  showPrev();
                }}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85 sm:left-5"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <img
              src={activeImage.url}
              alt={`Studio photo ${activeIndex + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                setZoomed((z) => !z);
              }}
              className={`rounded-lg object-contain transition-transform duration-300 ${
                zoomed
                  ? "max-h-none max-w-none scale-150 cursor-zoom-out"
                  : "max-h-[82vh] max-w-[92vw] cursor-zoom-in"
              }`}
            />

            {images.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  showNext();
                }}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85 sm:right-5"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
