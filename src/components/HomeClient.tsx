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
} from "lucide-react";
import type { EventAlbum, StudioSettings } from "@/lib/db";
import { useLanguage } from "@/components/LanguageProvider";
import { OpeningIntro } from "@/components/OpeningIntro";
import { PageViewTracker } from "@/components/PageViewTracker";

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

const SCROLL_SHOWCASE_CARDS = [
  {
    src: "/samples/hero-studio.jpg",
    badge: "School Photography",
    title: "Capturing Moments, Creating Memories",
    href: "/galleries",
  },
  {
    src: "/samples/stv-nri-guntur.jpg",
    badge: "Campus Fest",
    title: "NRI Junior College, Guntur",
    href: "/gallery",
  },
  {
    src: "/samples/stv-slg-farewell-2.jpg",
    badge: "Celebrations",
    title: "SLG Coaching Centre — Farewell Day",
    href: "/gallery",
  },
  {
    src: "/samples/stv-asn-college-1.jpg",
    badge: "Special Events",
    title: "ASN Degree College, Tenali",
    href: "/galleries",
  },
  {
    src: "/samples/stv-asn-college-2.jpg",
    badge: "Student Interviews",
    title: "ASN Degree College — Awards & Talent",
    href: "/gallery",
  },
  {
    src: "/samples/event-1-cover.jpg",
    badge: "Annual Day",
    title: "Annual Day & Cultural Functions",
    href: "/galleries",
  },
  {
    src: "/samples/event-2-cover.jpg",
    badge: "Graduation",
    title: "Graduation & Convocation Portraits",
    href: "/galleries",
  },
  {
    src: "/samples/event-3-cover.jpg",
    badge: "Cultural Stage",
    title: "Dance, Music & Heritage Festivals",
    href: "/galleries",
  },
];

export interface ScrollShowcaseCard {
  src: string;
  badge: string;
  title: string;
  href: string;
}

export function HomeClient({
  settings,
  featuredAlbums,
  scrollingCards = [],
}: {
  settings: StudioSettings;
  featuredAlbums: EventAlbum[];
  scrollingCards?: ScrollShowcaseCard[];
}) {
  const { t } = useLanguage();
  const activeScrollCards =
    scrollingCards.length > 0 ? scrollingCards : SCROLL_SHOWCASE_CARDS;

  const whatsappUrl = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(
    `Hello ${settings.studio_name}, I would like to connect regarding school/event photography.`
  )}`;

  return (
    <main className="flex-1">
      <PageViewTracker />
      <OpeningIntro logoUrl={settings.logo_url} studioName={settings.studio_name} />

      {/* TOP LEFT-TO-RIGHT SCROLLING PHOTO SHOWCASE */}
      <section className="overflow-hidden border-b border-slate-200 bg-slate-50 pt-6">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 pb-6 sm:flex-row sm:items-end sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C81E2B]">
              {settings.tagline}
            </p>
            <h1 className="font-editorial mt-1.5 text-3xl font-bold tracking-tight text-[#132247] sm:text-4xl lg:text-5xl">
              {t.hero.titleLine1}{" "}
              <span className="italic font-normal text-[#C81E2B]">{t.hero.titleLine2}</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#132247] transition hover:border-[#132247]"
            >
              Photo Gallery
            </Link>
            <Link
              href="/galleries"
              className="inline-flex items-center gap-2 rounded-full bg-[#C81E2B] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#AE1723]"
            >
              {t.hero.exploreBtn}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/#contact"
              className="inline-flex items-center rounded-full border border-[#132247] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#132247] transition hover:bg-[#132247] hover:text-white"
            >
              {t.hero.bookBtn}
            </Link>
          </div>
        </div>

        {/* Continuous Left-to-Right Scrolling Strip */}
        <div className="relative w-full overflow-hidden py-3">
          <div className="animate-scroll-ltr flex w-max gap-5 px-3">
            {[...activeScrollCards, ...activeScrollCards].map((card, idx) => (
              <Link
                key={`${card.src}-${idx}`}
                href={card.href}
                className="group relative w-[330px] shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-[#0B1328] shadow-md sm:w-[440px] lg:w-[520px]"
              >
                <img
                  src={card.src}
                  alt={card.title}
                  className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                <span className="absolute left-3.5 top-3.5 rounded bg-[#C81E2B] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  {card.badge}
                </span>
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                  <p className="text-base font-semibold leading-snug text-white group-hover:text-[#FDE047] sm:text-lg">
                    {card.title}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="mt-5 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 text-xs font-medium uppercase tracking-[0.16em] text-slate-600 sm:px-6 lg:px-8">
            {t.hero.strip.map((item, idx) => (
              <span key={item} className="flex items-center gap-4">
                {idx > 0 && (
                  <span className="hidden h-1 w-1 rounded-full bg-[#C81E2B] sm:inline-block" />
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
                  src="/samples/stv-nri-guntur.jpg"
                  alt="Students and faculty captured by STV Studio at NRI Junior College, Guntur"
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
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/samples/hero-studio.jpg";
                  }}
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

        {/* Real Campus & Event Coverage Showcase */}
        <div className="mt-16 border-t border-slate-200 pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C81E2B]">
                Trusted By Colleges &amp; Schools
              </p>
              <h3 className="font-editorial mt-1.5 text-2xl font-semibold text-[#132247] sm:text-3xl">
                Recent Campus &amp; Event Coverage
              </h3>
            </div>
            <Link
              href="/gallery"
              className="text-xs font-semibold uppercase tracking-wider text-[#C81E2B] hover:underline"
            >
              Open Photo Gallery →
            </Link>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                src: "/samples/stv-nri-guntur.jpg",
                title: "NRI Junior College, Guntur",
                sub: "Fest Celebrations & Stage Coverage",
              },
              {
                src: "/samples/stv-slg-farewell-2.jpg",
                title: "SLG Coaching Centre",
                sub: "Farewell Day Celebrations",
              },
              {
                src: "/samples/stv-asn-college-1.jpg",
                title: "ASN Degree College, Tenali",
                sub: "Life Skills & World Food Day",
              },
              {
                src: "/samples/stv-asn-college-2.jpg",
                title: "ASN Degree College, Tenali",
                sub: "Student Interviews & Awards",
              },
            ].map((item) => (
              <div
                key={item.src}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src={item.src}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <p className="font-editorial text-base font-semibold text-[#132247]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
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
              <div className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-[#0F1A36] p-6 text-white shadow-sm sm:p-8">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E2B76B]">
                    <MapPin className="h-3.5 w-3.5" />
                    Vijayawada • Guntur • AP &amp; Telangana
                  </div>
                  <h3 className="font-editorial mt-4 text-2xl font-semibold leading-snug text-white sm:text-3xl">
                    Complete School &amp; Institutional Event Coverage
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                    Serving schools, colleges, and cultural stages across Vijayawada, Guntur, and
                    surrounding districts with same-week private gallery delivery.
                  </p>

                  <div className="mt-6 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#E2B76B]">
                        Private Links
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        Shareable school albums with optional passcode protection.
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#E2B76B]">
                        Fast Delivery
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        High-resolution mobile downloads &amp; bulk ZIP archives.
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#E2B76B]">
                        Full Coverage
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        Annual days, graduations, cultural fests &amp; group portraits.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
                  <div className="flex flex-wrap gap-2 text-xs text-slate-200">
                    <span className="rounded-full bg-white/10 px-3 py-1">Vijayawada</span>
                    <span className="rounded-full bg-white/10 px-3 py-1">Guntur</span>
                    <span className="rounded-full bg-white/10 px-3 py-1">Andhra Pradesh</span>
                    <span className="rounded-full bg-white/10 px-3 py-1">Telangana</span>
                  </div>
                  <Link
                    href="/galleries"
                    className="inline-flex items-center gap-2 rounded-full bg-[#C81E2B] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#AE1723]"
                  >
                    Explore Galleries
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
