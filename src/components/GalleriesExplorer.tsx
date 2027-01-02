"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Images,
  Lock,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export interface PublicEventPhoto {
  id: number;
  url: string;
  thumb_url: string;
  original_name: string;
}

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

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function extractYearAndMonth(rawDate: string, academicYear: string): { year: string; month: string } {
  const firstPart = rawDate.split(/[–,]/)[0]?.trim() || "";
  const parsed = Date.parse(firstPart);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    return {
      year: String(d.getFullYear()),
      month: MONTH_NAMES[d.getMonth()] || "General",
    };
  }
  const yearMatch = rawDate.match(/\b(20\d{2})\b/) || academicYear.match(/\b(20\d{2})\b/);
  const monthMatch = MONTH_NAMES.find((m) =>
    rawDate.toLowerCase().includes(m.slice(0, 3).toLowerCase())
  );
  return {
    year: yearMatch ? yearMatch[1] : "Other",
    month: monthMatch || "General",
  };
}

export function GalleriesExplorer({
  events,
  schools,
  photosByEvent = {},
}: {
  events: PublicEventCard[];
  schools: SchoolOption[];
  photosByEvent?: Record<number, PublicEventPhoto[]>;
}) {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [schoolId, setSchoolId] = useState<string>("all");
  const [year, setYear] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");

  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [expandedYears, setExpandedYears] = useState<Record<string, boolean>>({});
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});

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

  // Build Year -> Month -> Events archive tree from filtered events
  const archiveTree = useMemo(() => {
    const tree: Record<string, Record<string, PublicEventCard[]>> = {};
    for (const ev of filtered) {
      const { year: y, month: m } = extractYearAndMonth(ev.event_date, ev.academic_year);
      if (!tree[y]) tree[y] = {};
      if (!tree[y][m]) tree[y][m] = [];
      tree[y][m].push(ev);
    }
    return Object.entries(tree)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([y, monthsObj]) => {
        const months = Object.entries(monthsObj).sort(([ma], [mb]) => {
          const ia = MONTH_NAMES.indexOf(ma);
          const ib = MONTH_NAMES.indexOf(mb);
          return ib - ia;
        });
        const totalInYear = months.reduce((acc, [, list]) => acc + list.length, 0);
        return { year: y, total: totalInYear, months };
      });
  }, [filtered]);

  const activeEvent = useMemo(() => {
    if (selectedEventId !== null) {
      return filtered.find((e) => e.id === selectedEventId) || null;
    }
    return null;
  }, [filtered, selectedEventId]);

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
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedEventId(null);
              }}
              placeholder={t.galleries.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-[#132247] placeholder:text-slate-400 focus:border-[#132247] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={schoolId}
              onChange={(e) => {
                setSchoolId(e.target.value);
                setSelectedEventId(null);
              }}
              aria-label="Filter by School or College"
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
              onChange={(e) => {
                setYear(e.target.value);
                setSelectedEventId(null);
              }}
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

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {t.galleries.categoryLabel}
          </span>
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setSelectedEventId(null);
            }}
            className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
              category === "all"
                ? "bg-[#132247] text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:border-[#132247]"
            }`}
          >
            {t.galleries.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setSelectedEventId(null);
              }}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                category === cat
                  ? "bg-[#132247] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-[#132247]"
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
                setSelectedEventId(null);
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
      <div className="mt-7 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-widest text-slate-500">
          {t.galleries.showing} {filtered.length}{" "}
          {filtered.length === 1 ? t.galleries.gallerySingular : t.galleries.galleryPlural}
        </p>
        {activeEvent && (
          <button
            type="button"
            onClick={() => setSelectedEventId(null)}
            className="text-xs font-semibold text-[#C81E2B] hover:underline"
          >
            ← Back to All Events
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-14 text-center">
          <p className="font-editorial text-2xl font-semibold text-[#132247]">
            {t.galleries.emptyTitle}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Try clearing your filters or searching with a different school or event name.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* LEFT / MAIN COLUMN: Unfolded Event Photos OR Month-Wise Event Cards */}
          <div className="lg:col-span-8">
            {activeEvent ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#C81E2B]">
                      {activeEvent.event_date} • {activeEvent.school_name}
                    </p>
                    <h2 className="font-editorial mt-1 text-3xl font-semibold text-[#132247]">
                      {activeEvent.title}
                    </h2>
                    {activeEvent.description && (
                      <p className="mt-2 text-sm text-slate-600">{activeEvent.description}</p>
                    )}
                  </div>
                  <Link
                    href={`/gallery/${activeEvent.share_code}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#132247] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1e3368]"
                  >
                    Open Full Album
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {activeEvent.is_protected === 1 ? (
                  <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
                    <Lock className="mx-auto h-7 w-7 text-[#C81E2B]" />
                    <p className="mt-3 text-sm font-semibold text-[#132247]">
                      This event album is password protected.
                    </p>
                    <Link
                      href={`/gallery/${activeEvent.share_code}`}
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#C81E2B] px-5 py-2.5 text-xs font-semibold text-white"
                    >
                      Enter Password to View Photos
                    </Link>
                  </div>
                ) : (photosByEvent[activeEvent.id] || []).length === 0 ? (
                  <div className="mt-8 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                    No photos uploaded to this event yet.
                  </div>
                ) : (
                  /* Vertical Unfolded Photos (matching reference layout) */
                  <div className="mt-8 flex flex-col items-center space-y-6">
                    {(photosByEvent[activeEvent.id] || []).map((photo) => (
                      <a
                        key={photo.id}
                        href={`/gallery/${activeEvent.share_code}`}
                        className="block w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm transition hover:shadow-md"
                      >
                        <img
                          src={photo.url || photo.thumb_url}
                          alt={photo.original_name || activeEvent.title}
                          loading="lazy"
                          className="h-auto w-full object-contain"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-8">
                {archiveTree.map((yearGroup) =>
                  yearGroup.months.map(([monthName, monthEvents]) => (
                    <div key={`${yearGroup.year}-${monthName}`}>
                      <h2 className="font-editorial border-b border-slate-200 pb-2 text-2xl font-semibold text-[#132247]">
                        {monthName} {yearGroup.year}
                      </h2>
                      <div className="mt-5 grid gap-6 sm:grid-cols-2">
                        {monthEvents.map((album) => (
                          <div
                            key={album.id}
                            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[#132247]/40 hover:shadow-md"
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedEventId(album.id)}
                              className="relative aspect-[16/11] w-full overflow-hidden bg-[#0F1A36] text-left"
                            >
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
                            </button>

                            <div className="flex flex-1 flex-col p-5">
                              <p className="text-xs font-bold uppercase tracking-wider text-[#C81E2B]">
                                {album.school_name}
                              </p>
                              <button
                                type="button"
                                onClick={() => setSelectedEventId(album.id)}
                                className="font-editorial mt-1 text-left text-xl font-semibold text-[#132247] transition-colors group-hover:text-[#C81E2B]"
                              >
                                {album.title}
                              </button>
                              <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500">
                                <span className="inline-flex items-center gap-1.5">
                                  <Calendar className="h-3.5 w-3.5 text-[#132247]" />
                                  {album.event_date}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedEventId(album.id)}
                                  className="font-semibold text-[#132247] hover:text-[#C81E2B]"
                                >
                                  Unfold Photos →
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* RIGHT SIDEBAR: Year -> Month -> Event Archive Tree */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-xs">
              <h3 className="font-editorial border-b border-slate-200 pb-3 text-xl font-semibold text-[#132247]">
                Event Archive
              </h3>
              <p className="mt-1.5 text-xs text-slate-500">
                Browse events month-wise and click any event to unfold its photos.
              </p>

              <div className="mt-4 space-y-2 text-sm">
                {archiveTree.map((yg) => {
                  const isYearOpen = expandedYears[yg.year] ?? true;
                  return (
                    <div key={yg.year} className="border-b border-slate-200/70 pb-2 last:border-b-0">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedYears((prev) => ({ ...prev, [yg.year]: !isYearOpen }))
                        }
                        className="flex w-full items-center gap-1.5 py-1 text-left font-semibold text-[#132247] hover:text-[#C81E2B]"
                      >
                        {isYearOpen ? (
                          <ChevronDown className="h-4 w-4 shrink-0" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0" />
                        )}
                        <span>
                          {yg.year} ({yg.total})
                        </span>
                      </button>

                      {isYearOpen && (
                        <div className="ml-4 mt-1 space-y-1.5 border-l border-slate-200 pl-3">
                          {yg.months.map(([mName, mEvents]) => {
                            const mKey = `${yg.year}-${mName}`;
                            const isMonthOpen = expandedMonths[mKey] ?? true;
                            return (
                              <div key={mKey}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedMonths((prev) => ({
                                      ...prev,
                                      [mKey]: !isMonthOpen,
                                    }))
                                  }
                                  className="flex w-full items-center gap-1 py-0.5 text-left text-xs font-semibold text-slate-700 hover:text-[#132247]"
                                >
                                  {isMonthOpen ? (
                                    <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                                  ) : (
                                    <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                                  )}
                                  <span>
                                    {mName} ({mEvents.length})
                                  </span>
                                </button>

                                {isMonthOpen && (
                                  <ul className="ml-4 mt-1 space-y-1">
                                    {mEvents.map((ev) => (
                                      <li key={ev.id}>
                                        <button
                                          type="button"
                                          onClick={() => setSelectedEventId(ev.id)}
                                          className={`w-full truncate text-left text-xs transition ${
                                            selectedEventId === ev.id
                                              ? "font-semibold text-[#C81E2B]"
                                              : "text-slate-600 hover:text-[#132247] hover:underline"
                                          }`}
                                        >
                                          • {ev.title}
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
