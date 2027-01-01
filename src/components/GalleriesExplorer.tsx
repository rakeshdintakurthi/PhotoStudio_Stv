"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Images, Lock, Search, SlidersHorizontal, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export interface PublicEventCard {
  id: number;
  school_id: number;
  school_name: string;
  title: string;
  share_code: string;
  event_date: string;
  academic_year: string;
  category: string;
  description: string;
  cover_image_url: string | null;
  photo_count: number;
  is_protected: number;
}

export interface SchoolOption {
  id: number;
  name: string;
}

export function GalleriesExplorer({
  events,
  schools,
}: {
  events: PublicEventCard[];
  schools: SchoolOption[];
}) {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [schoolId, setSchoolId] = useState<string>("all");
  const [year, setYear] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");

  const years = useMemo(() => {
    const set = new Set(events.map((e) => e.academic_year).filter(Boolean));
    return Array.from(set).sort().reverse();
  }, [events]);

  const categories = useMemo(() => {
    const set = new Set(events.map((e) => e.category).filter(Boolean));
    return Array.from(set);
  }, [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      if (schoolId !== "all" && String(e.school_id) !== schoolId) return false;
      if (year !== "all" && e.academic_year !== year) return false;
      if (category !== "all" && e.category !== category) return false;
      if (q) {
        const hay = `${e.title} ${e.school_name} ${e.academic_year} ${e.event_date} ${e.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, query, schoolId, year, category]);

  const hasFilters = query || schoolId !== "all" || year !== "all" || category !== "all";

  return (
    <div>
      {/* Search & Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 shadow-xs sm:p-6">
        <div className="grid gap-3.5 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.galleries.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-[#132247] placeholder:text-slate-400 focus:border-[#132247] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={schoolId}
              onChange={(e) => setSchoolId(e.target.value)}
              aria-label="Filter by School"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#132247] focus:border-[#132247] focus:outline-none"
            >
              <option value="all">{t.galleries.allSchools}</option>
              {schools.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              aria-label="Filter by Academic Year"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#132247] focus:border-[#132247] focus:outline-none"
            >
              <option value="all">{t.galleries.allYears}</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {t.galleries.categoryLabel}
          </span>
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
              category === "all"
                ? "bg-[#132247] text-white"
                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
            }`}
          >
            {t.galleries.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                category === cat
                  ? "bg-[#132247] text-white"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
              }`}
            >
              {cat}
            </button>
          ))}

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSchoolId("all");
                setYear("all");
                setCategory("all");
              }}
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#C81E2B] hover:underline"
            >
              <X className="h-3.5 w-3.5" />
              {t.galleries.clearFilters}
            </button>
          )}
        </div>
      </div>

      {/* Results Count */}
      <p className="mt-6 text-xs uppercase tracking-[0.16em] text-[#6D675F]">
        {t.galleries.showing} {filtered.length}{" "}
        {filtered.length === 1 ? t.galleries.gallerySingular : t.galleries.galleryPlural}
      </p>

      {/* Albums Grid */}
      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#D8CEBE] bg-[#F1ECE3]/40 p-12 text-center">
          <p className="font-editorial text-2xl font-medium text-[#121110]">
            {t.galleries.emptyTitle}
          </p>
          <p className="mt-2 text-sm text-[#6D675F]">{t.galleries.emptySub}</p>
        </div>
      ) : (
        <div className="mt-5 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((album) => (
            <Link
              key={album.id}
              href={`/gallery/${album.share_code}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#132247]/40 hover:shadow-lg"
            >
              <div className="relative aspect-[16/11] overflow-hidden bg-[#0F1A36]">
                <img
                  src={album.cover_image_url || "/samples/hero-studio.jpg"}
                  alt={album.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/samples/hero-studio.jpg";
                  }}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
                  <span className="rounded-full bg-[#0F1A36]/80 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                    {album.academic_year}
                  </span>
                  {album.is_protected === 1 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#C81E2B] px-2.5 py-1 text-[11px] font-semibold text-white">
                      <Lock className="h-3 w-3" />
                      {t.galleries.protected}
                    </span>
                  )}
                </div>
                <span className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#0F1A36]/80 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  <Images className="h-3.5 w-3.5 text-[#E2B76B]" />
                  {album.photo_count} {t.featured.photosLabel}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-[#C81E2B]">
                  {album.school_name}
                </p>
                <h2 className="font-editorial mt-1.5 text-2xl font-semibold text-[#132247] transition-colors group-hover:text-[#C81E2B]">
                  {album.title}
                </h2>
                {album.description && (
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {album.description}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#132247]" />
                    {album.event_date}
                  </span>
                  <span className="font-semibold text-[#132247] group-hover:text-[#C81E2B]">
                    {t.galleries.openAlbum}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
