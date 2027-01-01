"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Download, Search, X, ZoomIn, ZoomOut } from "lucide-react";

export interface R2ImageItem {
  key: string;
  url: string;
  eventName?: string;
  eventDate?: string;
}

function formatIsoDate(isoDate?: string): string {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function R2GalleryGrid({ images }: { images: R2ImageItem[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const filteredImages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return images.filter((img) => {
      if (q) {
        const hay = `${img.eventName || ""} ${img.eventDate || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (monthFilter) {
        if (!img.eventDate || !img.eventDate.startsWith(monthFilter)) return false;
      }
      if (dateFilter) {
        if (img.eventDate !== dateFilter) return false;
      }
      return true;
    });
  }, [images, searchQuery, monthFilter, dateFilter]);

  const hasFilters = Boolean(searchQuery.trim() || monthFilter || dateFilter);
  const activeImage = activeIndex !== null ? filteredImages[activeIndex] : null;

  const closeLightbox = useCallback(() => {
    setActiveIndex(null);
    setZoomed(false);
  }, []);

  const showPrev = useCallback(() => {
    setZoomed(false);
    setActiveIndex((prev) =>
      prev === null ? null : (prev - 1 + filteredImages.length) % filteredImages.length
    );
  }, [filteredImages.length]);

  const showNext = useCallback(() => {
    setZoomed(false);
    setActiveIndex((prev) => (prev === null ? null : (prev + 1) % filteredImages.length));
  }, [filteredImages.length]);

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
      {/* Search & Filter Bar (Event Name, Month, Exact Date) */}
      <div className="mb-8 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by event name..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-[#132247] outline-none focus:border-[#132247]"
            />
          </div>

          <div>
            <input
              type="month"
              aria-label="Filter by month"
              value={monthFilter}
              onChange={(e) => {
                setMonthFilter(e.target.value);
                if (e.target.value) setDateFilter("");
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#132247] outline-none focus:border-[#132247]"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                if (e.target.value) setMonthFilter("");
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#132247] outline-none focus:border-[#132247]"
            />
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setMonthFilter("");
                  setDateFilter("");
                }}
                className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#C81E2B] hover:border-[#C81E2B]"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {filteredImages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
          <p className="font-editorial text-2xl font-semibold text-[#132247]">
            No matching photos found
          </p>
          <p className="mt-2 text-sm text-slate-600">
            Try clearing your search or selecting a different month or date.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredImages.map((img, idx) => (
            <div
              key={img.key}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative bg-slate-100">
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
                    alt={img.eventName || `Studio photo ${idx + 1}`}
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

              {(img.eventName || img.eventDate) && (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                  <span className="truncate font-semibold text-[#132247]">
                    {img.eventName || "Studio Event"}
                  </span>
                  {img.eventDate && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-slate-500">
                      <Calendar className="h-3 w-3 text-[#C81E2B]" />
                      {formatIsoDate(img.eventDate)}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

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
            <div className="flex items-center gap-3 text-xs font-medium tracking-wider text-slate-300">
              <span>
                {activeIndex + 1} / {filteredImages.length}
              </span>
              {activeImage.eventName && (
                <span className="text-white">• {activeImage.eventName}</span>
              )}
              {activeImage.eventDate && (
                <span className="text-slate-400">({formatIsoDate(activeImage.eventDate)})</span>
              )}
            </div>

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
            {filteredImages.length > 1 && (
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
              alt={activeImage.eventName || `Studio photo ${activeIndex + 1}`}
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

            {filteredImages.length > 1 && (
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
