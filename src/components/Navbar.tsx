"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Lock, Globe } from "lucide-react";
import type { StudioSettings } from "@/lib/db";
import { useLanguage } from "@/components/LanguageProvider";

export function Navbar({ settings }: { settings: StudioSettings }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { lang, setLang, t } = useLanguage();

  const navLinks = [
    { label: t.nav.home, href: "/" },
    { label: t.nav.about, href: "/#about" },
    { label: lang === "te" ? "ఫోటో గ్యాలరీ" : "Photo Gallery", href: "/gallery" },
    { label: t.nav.galleries, href: "/galleries" },
    { label: t.nav.contact, href: "/#contact" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-2xs">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-3 py-2.5 sm:px-6 lg:px-8">
        <div className="flex shrink-0 items-center gap-3">
          <a
            href={settings.youtube_url || "https://www.youtube.com/@stelugutv7329"}
            target="_blank"
            rel="noreferrer"
            title="Visit STV YouTube Channel"
            className="shrink-0 transition-transform duration-200 hover:scale-105"
          >
            <img
              src={settings.logo_url || "/branding/studio-logo.png"}
              alt={settings.studio_name}
              width={63}
              height={60}
              className="h-[52px] w-auto max-w-none shrink-0 object-contain sm:h-[60px]"
            />
          </a>
          <Link href="/" className="hidden border-l border-slate-200 pl-3 xl:block">
            <p className="font-editorial whitespace-nowrap text-lg font-bold leading-tight tracking-wide text-[#132247]">
              {settings.studio_name}
            </p>
            <p className="max-w-[230px] truncate whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.15em] text-slate-500">
              {settings.tagline}
            </p>
          </Link>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-5 lg:flex">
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
                className={`whitespace-nowrap text-sm font-medium tracking-wide transition-colors duration-200 ${
                  active ? "text-[#C81E2B]" : "text-slate-700 hover:text-[#132247]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {/* Language Switcher */}
          <div
            className="inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold"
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

          <a
            href={settings.youtube_url || "https://www.youtube.com/@stelugutv7329"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#C81E2B]/30 bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#C81E2B] transition-all hover:bg-[#C81E2B] hover:text-white"
          >
            <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            YouTube
          </a>

          <Link
            href="/admin"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-[#132247] transition-all hover:border-[#132247] hover:bg-[#132247] hover:text-white"
          >
            <Lock className="h-3 w-3 shrink-0" />
            {t.nav.admin}
          </Link>
        </nav>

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

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-2.5">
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
            <a
              href={settings.youtube_url || "https://www.youtube.com/@stelugutv7329"}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#C81E2B]/25 bg-red-50 px-3 py-2.5 text-sm font-semibold text-[#C81E2B]"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              YouTube Channel
            </a>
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
