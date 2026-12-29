"use client";

import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Sparkles,
  GraduationCap,
  Users,
  Music,
  Award,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  Calendar,
  PartyPopper,
  Star,
} from "lucide-react";
import type { EventAlbum, StudioSettings } from "@/lib/db";
import { useLanguage } from "@/components/LanguageProvider";
import { NewYearCelebration } from "@/components/NewYearCelebration";

const SERVICE_ICONS = [Camera, Award, Music, GraduationCap, Users, Sparkles];

const FEATURED_VIDEOS = [
  {
    id: "Kz79qJJ2Eyw",
    title: "School Event & Cultural Coverage I",
    url: "https://www.youtube.com/watch?v=Kz79qJJ2Eyw",
  },
  {
    id: "6uOppjVHe2M",
    title: "School Event & Cultural Coverage II",
    url: "https://www.youtube.com/watch?v=6uOppjVHe2M",
  },
  {
    id: "MWChf-CDBwI",
    title: "Annual Day & Celebration Highlights",
    url: "https://www.youtube.com/watch?v=MWChf-CDBwI",
  },
  {
    id: "sNDZ7QXHdJ8",
    title: "Student Showcase & Special Feature",
    url: "https://www.youtube.com/watch?v=sNDZ7QXHdJ8",
  },
];

export function HomeClient({
  settings,
  featuredAlbums,
}: {
  settings: StudioSettings;
  featuredAlbums: EventAlbum[];
}) {
  const { t } = useLanguage();

  const whatsappUrl = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(
    `Hello ${settings.studio_name}, I would like to connect regarding school/event photography.`
  )}`;

  return (
    <main className="flex-1">
      <NewYearCelebration studioName={settings.studio_name} logoUrl={settings.logo_url} />
      {/* BRIGHT EDITORIAL NEW YEAR 2026 CELEBRATION SECTION */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-white via-slate-50/70 to-amber-50/50">
        <div className="pointer-events-none absolute -left-16 top-0 h-56 w-56 rounded-full bg-[#FDE047]/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-56 w-56 rounded-full bg-[#C81E2B]/8 blur-3xl" />
        <Star className="animate-twinkle pointer-events-none absolute left-[6%] top-6 h-4 w-4 fill-[#D4AF37]/60 text-[#D4AF37]" />
        <Sparkles className="animate-float-slow pointer-events-none absolute right-[8%] top-7 h-5 w-5 text-[#D4AF37]" />

        <div className="relative mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 px-4 py-10 text-center sm:px-6 md:flex-row md:py-12 md:text-left lg:px-8">
          <div className="flex flex-col items-center gap-6 md:flex-row">
            {settings.logo_url && (
              <div className="animate-float-slow flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-1.5 shadow-md ring-2 ring-[#D4AF37]/70">
                <img
                  src={settings.logo_url}
                  alt={settings.studio_name}
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
            )}
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-amber-50/80 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-[#9A7420]">
                <PartyPopper className="h-3.5 w-3.5 text-[#C81E2B]" />
                Season&apos;s Greetings • 2026
                <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
              </p>
              <h2 className="font-editorial mt-2.5 text-3xl font-bold tracking-tight text-[#132247] sm:text-5xl">
                Happy New Year 2026
              </h2>
              <p className="mt-1 text-lg font-bold text-[#C81E2B] sm:text-2xl">
                మీకు మరియు మీ కుటుంబ సభ్యులకు నూతన సంవత్సర శుభాకాంక్షలు
              </p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Wishing all students, parents, educators, and families a bright, joyful, and
                unforgettable year ahead.
              </p>
            </div>
          </div>

          <Link
            href="/galleries"
            className="inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[#132247] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#1E3A8A]"
          >
            {t.hero.exploreBtn}
            <ArrowRight className="h-4 w-4 text-[#FDE047]" />
          </Link>
        </div>
      </section>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#0B1328] text-white">
        <div className="absolute inset-0">
          <img
            src="/samples/hero-studio.jpg"
            alt="School and event photography showcase"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F1A36]/80 via-[#0F1A36]/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F1A36]/55 via-transparent to-transparent" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-28 sm:px-6 sm:py-36 lg:px-8 lg:py-44">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-black/30 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F3D28C] backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
              {settings.tagline}
            </div>

            <h1 className="font-editorial mt-6 text-4xl font-semibold leading-[1.12] tracking-tight text-white sm:text-6xl">
              {t.hero.titleLine1}
              <br />
              <span className="italic font-normal text-[#F3D28C]">{t.hero.titleLine2}</span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-slate-200/95 sm:text-lg">
              {t.hero.subtitle}
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/galleries"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#C81E2B] px-8 py-4 text-sm font-semibold tracking-wide text-white shadow-xl transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#AD1823]"
              >
                {t.hero.exploreBtn}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/#contact"
                className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-7 py-4 text-sm font-medium text-white backdrop-blur-md transition-all duration-300 hover:border-white hover:bg-white/20"
              >
                {t.hero.bookBtn}
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="relative border-t border-white/15 bg-[#0B1328]/70 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-xs uppercase tracking-[0.18em] text-slate-300 sm:px-6 lg:px-8">
            {t.hero.strip.map((item, idx) => (
              <span key={item} className="flex items-center gap-4">
                {idx > 0 && (
                  <span className="hidden h-1 w-1 rounded-full bg-[#E2B76B] sm:inline-block" />
                )}
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT THE STUDIO */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
        <div className="grid items-center gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="relative">
              <div className="overflow-hidden rounded-2xl shadow-xl">
                <img
                  src="/samples/about-studio.jpg"
                  alt="Students and teachers captured by STV Studio"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <div className="absolute -bottom-5 -right-4 hidden rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-lg sm:block">
                <p className="font-editorial text-3xl font-bold text-[#132247]">
                  {t.about.badgeYears}
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {t.about.badgeSub}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 lg:pl-8">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#C81E2B]">
              {t.about.eyebrow}
            </p>
            <h2 className="font-editorial mt-3 text-3xl font-semibold leading-tight text-[#132247] sm:text-5xl">
              {t.about.heading}
            </h2>
            <p className="mt-6 text-base leading-relaxed text-slate-600 sm:text-lg">
              {t.about.p1Prefix ? `${t.about.p1Prefix} ` : ""}
              <strong className="font-semibold text-[#132247]">{settings.studio_name}</strong>
              {t.about.p1Suffix}
            </p>
            <p className="mt-4 text-base leading-relaxed text-slate-600">{t.about.p2}</p>

            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-slate-200 pt-8">
              <div>
                <p className="font-editorial text-3xl font-bold text-[#132247] sm:text-4xl">80+</p>
                <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                  {t.about.statSchools}
                </p>
              </div>
              <div>
                <p className="font-editorial text-3xl font-bold text-[#132247] sm:text-4xl">450+</p>
                <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                  {t.about.statEvents}
                </p>
              </div>
              <div>
                <p className="font-editorial text-3xl font-bold text-[#132247] sm:text-4xl">50k+</p>
                <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                  {t.about.statPhotos}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* OUR SERVICES */}
      <section className="border-y border-slate-200/80 bg-white py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#C81E2B]">
                {t.services.eyebrow}
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#132247] sm:text-5xl">
                {t.services.heading}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-600">
              {t.services.subtitle}
            </p>
          </div>

          <div className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {t.services.items.map((service, idx) => {
              const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
              return (
                <div
                  key={service.title}
                  className="group border-t-2 border-slate-200 pt-6 transition-colors duration-300 hover:border-[#C81E2B]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-editorial text-2xl font-semibold text-slate-300 transition-colors group-hover:text-[#C81E2B]">
                      {`0${idx + 1}`}
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#132247] shadow-xs ring-1 ring-slate-200/80 transition-colors group-hover:bg-[#132247] group-hover:text-white">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="font-editorial mt-4 text-2xl font-semibold text-[#132247]">
                    {service.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {service.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED GALLERIES */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#C81E2B]">
              {t.featured.eyebrow}
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#132247] sm:text-5xl">
              {t.featured.heading}
            </h2>
          </div>
          <Link
            href="/galleries"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#132247] transition hover:border-[#132247] hover:bg-[#132247] hover:text-white"
          >
            {t.featured.viewAll}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {featuredAlbums.map((album) => (
            <Link
              key={album.id}
              href={`/gallery/${album.share_code}`}
              className="group flex flex-col"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100 shadow-sm">
                <img
                  src={album.cover_image_url || "/samples/hero-studio.jpg"}
                  alt={album.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>

              <div className="pt-4">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#C81E2B]">
                  <span className="truncate">{album.school_name}</span>
                  <span className="shrink-0 text-slate-400">
                    {album.photo_count ?? 0} {t.featured.photosLabel}
                  </span>
                </div>
                <h3 className="font-editorial mt-1.5 text-2xl font-semibold text-[#132247] transition-colors group-hover:text-[#C81E2B]">
                  {album.title}
                </h3>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {album.event_date} • {album.academic_year}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED VIDEOS */}
      <section id="videos" className="border-t border-slate-200 bg-white py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#C81E2B]">
                {t.videos.eyebrow}
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#132247] sm:text-5xl">
                {t.videos.heading}
              </h2>
            </div>
            <a
              href={settings.youtube_url || "https://www.youtube.com"}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#132247] transition hover:border-[#C81E2B] hover:text-[#C81E2B]"
            >
              {t.videos.watchYoutube}
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2">
            {FEATURED_VIDEOS.map((video) => (
              <div
                key={video.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-xs transition hover:border-[#132247]/30 hover:shadow-md"
              >
                <div className="aspect-video w-full bg-[#0B1328]">
                  <iframe
                    src={`https://www.youtube.com/embed/${video.id}`}
                    title={video.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    loading="lazy"
                    className="h-full w-full border-0"
                  />
                </div>
                <div className="flex items-center justify-between px-5 py-4">
                  <h3 className="font-editorial text-lg font-semibold text-[#132247]">
                    {video.title}
                  </h3>
                  <a
                    href={video.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#C81E2B] hover:underline"
                  >
                    {t.videos.openVideo}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section id="contact" className="border-t border-slate-200 bg-slate-50/80 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#C81E2B]">
                {t.contact.eyebrow}
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#132247] sm:text-5xl">
                {t.contact.heading}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                {t.contact.subtitle}
              </p>

              <div className="mt-8 space-y-3.5">
                <a
                  href={`tel:${settings.phone}`}
                  className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#132247]"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-[#132247]">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-500">
                      {t.contact.phone}
                    </p>
                    <p className="text-sm font-semibold text-[#132247]">{settings.phone}</p>
                  </div>
                </a>

                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#132247]"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-[#132247]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-500">
                      {t.contact.email}
                    </p>
                    <p className="text-sm font-semibold text-[#132247]">{settings.email}</p>
                  </div>
                </a>

                <div className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#132247]">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-500">
                      {t.contact.address}
                    </p>
                    <p className="text-sm font-medium text-[#132247]">{settings.address}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#0F1A36] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#192B57] sm:w-auto"
                >
                  <MessageCircle className="h-4 w-4 text-[#25D366]" />
                  {t.contact.whatsappBtn}
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="h-full min-h-[380px] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
                <iframe
                  title="Studio Location Map"
                  src={settings.maps_embed_url}
                  className="h-full min-h-[364px] w-full rounded-xl border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
