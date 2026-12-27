"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Lock } from "lucide-react";
import type { StudioSettings } from "@/lib/db";

export function Navbar({ settings }: { settings: StudioSettings }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "About Us", href: "/#about" },
    { label: "Galleries", href: "/galleries" },
    { label: "Contact", href: "/#contact" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3.5 group">
          {settings.logo_url ? (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-slate-200/80 transition-transform duration-300 group-hover:scale-105">
              <img
                src={settings.logo_url}
                alt={settings.studio_name}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#132247] text-sm font-semibold text-white">
              {settings.studio_name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="hidden sm:block border-l border-slate-200 pl-3.5">
            <p className="font-editorial text-xl font-bold leading-tight tracking-wide text-[#132247]">
              {settings.studio_name}
            </p>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
              {settings.tagline}
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/galleries" && pathname.startsWith("/galleries");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium tracking-wide transition-colors duration-200 ${
                  active
                    ? "text-[#C81E2B]"
                    : "text-slate-700 hover:text-[#132247]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-[#132247] transition-all hover:border-[#132247] hover:bg-[#132247] hover:text-white"
          >
            <Lock className="h-3 w-3" />
            Studio Admin
          </Link>
        </nav>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#132247] md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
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
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-[#132247]"
            >
              <Lock className="h-3.5 w-3.5 text-[#C81E2B]" />
              Studio Admin
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
