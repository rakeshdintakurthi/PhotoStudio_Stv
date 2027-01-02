"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ExternalLink, Globe, Lock, Menu, MessageCircle, X } from "lucide-react";
import type { StudioSettings } from "@/lib/db";
import { useLanguage } from "@/components/LanguageProvider";

const YOUTUBE_CHANNELS = [
  {
    name: "s telugu tv",
    handle: "@stelugutv7329",
    url: "https://www.youtube.com/@stelugutv7329",
    logo: "/branding/studio-logo.png",
  },
  {
    name: "s telugu tv — Songs",
    handle: "@stelugutvsongs6445",
    url: "https://www.youtube.com/@stelugutvsongs6445",
    logo: "/branding/studio-logo.png",
  },
  {
    name: "s telugu tv — Parisuddalayam",
    handle: "@parisuddalayam2042",
    url: "https://www.youtube.com/@parisuddalayam2042",
    logo: "/branding/studio-logo.png",
  },
];

function YouTubeIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

export function Navbar({ settings }: { settings: StudioSettings }) {
  const [open, setOpen] = useState(false);
  const [channelsOpen, setChannelsOpen] = useState(false);
  const channelsRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const { lang, setLang, t } = useLanguage();

  const youtubeUrl = settings.youtube_url || YOUTUBE_CHANNELS[0].url;
  const whatsappUrl = settings.whatsapp
    ? `https://wa.me/${settings.whatsapp}`
    : "https://wa.me/918985800176";

  useEffect(() => {
    if (!channelsOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (channelsRef.current && !channelsRef.current.contains(e.target as Node)) {
        setChannelsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setChannelsOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [channelsOpen]);

  const navLinks = [
    { label: t.nav.home, href: "/" },
    { label: t.nav.about, href: "/#about" },
    { label: lang === "te" ? "ఫోటో గ్యాలరీ" : "Photo Gallery", href: "/gallery" },
    { label: t.nav.galleries, href: "/galleries" },
    { label: t.nav.contact, href: "/#contact" },
  ];

  const logoSrc =
    settings.logo_url && settings.logo_url !== "/branding/logo-placeholder.svg"
      ? settings.logo_url
      : "/branding/studio-logo.png";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-2xs">
      {/* Top Tier: Logo (Left) + Happy New Year 2027 Banner (Center) + Social & Channel CTA (Right) */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-3 py-2.5 sm:px-6 lg:px-8">
        {/* Left: Original STV Logo */}
        <div className="flex shrink-0 items-center gap-2.5">
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noreferrer"
            title="Visit STV YouTube Channel"
            className="shrink-0 transition-transform duration-200 hover:scale-105"
          >
            <img
              src={logoSrc}
              alt={settings.studio_name}
              width={66}
              height={62}
              className="h-[54px] w-auto max-w-none shrink-0 object-contain sm:h-[62px]"
            />
          </a>
          <Link href="/" className="hidden sm:block">
            <p className="font-editorial whitespace-nowrap text-base font-bold leading-tight text-[#132247]">
              S TELUGU TV
            </p>
            <p className="whitespace-nowrap text-[10px] font-semibold tracking-[0.12em] text-[#C81E2B]">
              student telugu tv
            </p>
          </Link>
        </div>

        {/* Center: Wide Happy New Year 2027 Banner Strip (Desktop & Tablet) */}
        <Link
          href="/gallery"
          className="hidden max-w-2xl flex-1 overflow-hidden rounded-lg border border-slate-200 shadow-xs md:block"
        >
          <img
            src="/branding/new-year-2027-banner.jpg"
            alt="Happy New Year 2027 — STV Student TV"
            className="h-[68px] w-full object-cover object-center lg:h-[80px]"
          />
        </Link>

        {/* Right: Social Icons + Channel Button (Desktop) */}
        <div className="hidden shrink-0 flex-col items-end gap-1.5 lg:flex">
          <div className="flex items-center gap-3 text-slate-700">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="transition hover:text-[#25D366]"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
            {settings.facebook_url && (
              <a
                href={settings.facebook_url}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="transition hover:text-[#1877F2]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
            )}
            {settings.instagram_url && (
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="transition hover:text-[#E1306C]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
            )}
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
              className="transition hover:text-[#C81E2B]"
            >
              <YouTubeIcon className="h-4 w-4" />
            </a>
          </div>

          <a
            href={youtubeUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#C81E2B] px-3.5 py-1 text-[11px] font-semibold text-white shadow-xs transition hover:bg-[#AE1723]"
          >
            <YouTubeIcon className="h-3 w-3 shrink-0" />
            Watch STV Channel
          </a>
        </div>

        {/* Mobile Controls */}
        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "te" : "en")}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#132247]"
          >
            <Globe className="h-3.5 w-3.5 text-[#C81E2B]" />
            {lang === "en" ? "తెలుగు" : "EN"}
          </button>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle navigation"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#132247]"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Bottom Tier: Horizontal Navigation Strip (Desktop) */}
      <div ref={channelsRef} className="relative hidden border-t border-slate-100 bg-slate-50/70 lg:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-2 lg:px-8">
          <nav className="flex items-center gap-6">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : item.href === "/gallery"
                    ? pathname === "/gallery"
                    : item.href === "/galleries" && pathname.startsWith("/galleries");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap text-sm font-medium transition-colors duration-200 ${
                    active ? "text-[#C81E2B]" : "text-slate-700 hover:text-[#132247]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            {/* Language Switcher */}
            <div
              className="inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-white p-0.5 text-xs font-semibold"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`rounded-full px-2.5 py-1 transition ${
                  lang === "en"
                    ? "bg-[#132247] text-white"
                    : "text-slate-600 hover:text-[#132247]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("te")}
                className={`rounded-full px-2.5 py-1 transition ${
                  lang === "te"
                    ? "bg-[#C81E2B] text-white"
                    : "text-slate-600 hover:text-[#132247]"
                }`}
              >
                తెలుగు
              </button>
            </div>

            {/* YouTube Channels Button */}
            <button
              type="button"
              onClick={() => setChannelsOpen((v) => !v)}
              aria-expanded={channelsOpen}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-[#C81E2B] hover:text-[#C81E2B]"
            >
              <YouTubeIcon className="h-3.5 w-3.5 text-[#C81E2B]" />
              Channels
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  channelsOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <Link
              href="/admin"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#132247] transition-all hover:border-[#132247] hover:bg-[#132247] hover:text-white"
            >
              <Lock className="h-3 w-3 shrink-0" />
              {t.nav.admin}
            </Link>
          </div>
        </div>

        {/* Full-Width "Our YouTube Channels" Showcase Panel */}
        {channelsOpen && (
          <div className="absolute inset-x-0 top-full z-50 border-y border-slate-200 bg-white shadow-2xl">
            <div className="mx-auto max-w-5xl px-6 py-7">
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-xl font-bold text-[#202124]">
                  Our YouTube Channels
                </h3>
                <button
                  type="button"
                  onClick={() => setChannelsOpen(false)}
                  aria-label="Close channels panel"
                  className="rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-8">
                {YOUTUBE_CHANNELS.map((ch) => (
                  <a
                    key={ch.url}
                    href={ch.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setChannelsOpen(false)}
                    className="group flex flex-col items-center text-center"
                  >
                    <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm transition-transform duration-200 group-hover:-translate-y-1 group-hover:border-[#C81E2B]/50 group-hover:shadow-md">
                      <img
                        src={ch.logo}
                        alt={ch.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-[#132247] group-hover:text-[#C81E2B]">
                      {ch.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{ch.handle}</p>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-2">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                {item.label}
              </Link>
            ))}

            <div className="rounded-xl border border-red-100 bg-red-50/60 p-2.5">
              <p className="px-1.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#C81E2B]">
                YouTube Channels
              </p>
              <div className="space-y-1">
                {YOUTUBE_CHANNELS.map((ch) => (
                  <a
                    key={ch.url}
                    href={ch.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs font-semibold text-[#132247] hover:bg-white"
                  >
                    <span className="inline-flex items-center gap-2">
                      <YouTubeIcon className="h-3.5 w-3.5 text-[#C81E2B]" />
                      {ch.name}
                    </span>
                    <ExternalLink className="h-3 w-3 text-slate-400" />
                  </a>
                ))}
              </div>
            </div>

            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-[#132247]"
            >
              <Lock className="h-3.5 w-3.5 text-[#C81E2B]" />
              {t.nav.admin}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
