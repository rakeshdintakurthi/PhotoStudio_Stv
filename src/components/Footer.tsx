"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { StudioSettings } from "@/lib/db";
import { useLanguage } from "@/components/LanguageProvider";

export function Footer({ settings }: { settings: StudioSettings }) {
  const { t } = useLanguage();

  return (
    <footer className="mt-auto bg-[#0F1A36] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          {/* Branding */}
          <div>
            <div className="flex items-center gap-3.5">
              {settings.logo_url && (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 shadow-sm">
                  <img
                    src={settings.logo_url}
                    alt={settings.studio_name}
                    className="h-full w-full rounded-full object-cover"
                  />
                </div>
              )}
              <div>
                <h3 className="font-editorial text-xl font-semibold tracking-wide text-white">
                  {settings.studio_name}
                </h3>
                <p className="text-[11px] uppercase tracking-[0.15em] text-[#E2B76B]">
                  {settings.tagline}
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-300">
              {t.footer.blurb}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E2B76B]">
              {t.footer.navTitle}
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li>
                <Link href="/" className="transition hover:text-white">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link href="/#about" className="transition hover:text-white">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link href="/galleries" className="transition hover:text-white">
                  {t.nav.galleries}
                </Link>
              </li>
              <li>
                <Link href="/#contact" className="transition hover:text-white">
                  {t.nav.contact}
                </Link>
              </li>
              <li>
                <Link href="/admin" className="transition hover:text-white">
                  {t.nav.admin}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E2B76B]">
              {t.footer.touchTitle}
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="font-semibold text-white">
                Chandra Sekhar kanaparthi
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#E2B76B]" />
                <a href="tel:8985800176" className="transition hover:text-white">
                  8985800176
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#E2B76B]" />
                <a href="mailto:stelugutv@gmail.com" className="transition hover:text-white">
                  stelugutv@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E2B76B]" />
                <span>{settings.address}</span>
              </li>
            </ul>

            <div className="mt-5 flex items-center gap-3">
              {settings.instagram_url && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-slate-300 transition hover:border-[#E2B76B] hover:text-white"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                </a>
              )}
              {settings.facebook_url && (
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-slate-300 transition hover:border-[#E2B76B] hover:text-white"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
                </a>
              )}
              {settings.youtube_url && (
                <a
                  href={settings.youtube_url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="YouTube"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-slate-300 transition hover:border-[#E2B76B] hover:text-white"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3v6Z"/></svg>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.studio_name}. {t.footer.rights}
          </p>
          <p className="text-center text-slate-300">
            Chandra Sekhar kanaparthi •{" "}
            <a href="mailto:stelugutv@gmail.com" className="hover:text-white">
              stelugutv@gmail.com
            </a>{" "}
            •{" "}
            <a href="tel:8985800176" className="hover:text-white">
              8985800176
            </a>
          </p>
          <p>{t.footer.bottomTag}</p>
        </div>
      </div>
    </footer>
  );
}
