import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb, getStudioSettings, toPlain, type Photo } from "@/lib/db";
import { isAdminAuthenticated, isAlbumUnlocked } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { EventGalleryClient } from "@/components/EventGalleryClient";

async function GalleryPageContent({ params }: { params: Promise<{ shareCode: string }> }) {
  await connection();
  const { shareCode } = await params;
  await ensureSeeded();
  const settings = getStudioSettings();
  const db = getDb();

  const event = db
    .prepare(`
      SELECT e.*, s.name as school_name
      FROM events e
      JOIN schools s ON s.id = e.school_id
      WHERE e.share_code = ?
    `)
    .get(shareCode) as
    | {
        id: number;
        title: string;
        school_name: string;
        share_code: string;
        event_date: string;
        academic_year: string;
        category: string;
        description: string;
        allow_downloads: number;
        watermark_enabled: number;
        password_hash: string | null;
        expires_at: string | null;
      }
    | undefined;

  if (!event) {
    notFound();
  }

  const isAdmin = await isAdminAuthenticated();
  const isUnlocked = await isAlbumUnlocked(event.id);
  const isExpired = Boolean(event.expires_at && new Date(event.expires_at) < new Date());

  if (isExpired && !isAdmin) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar settings={settings} />
        <main className="flex flex-1 items-center justify-center px-4 py-20">
          <div className="max-w-md rounded-2xl border border-[#E5DEC9] bg-white p-8 text-center shadow-sm">
            <h1 className="font-editorial text-3xl font-semibold text-[#121110]">
              Gallery Link Expired
            </h1>
            <p className="mt-3 text-sm text-[#6D675F]">
              This event gallery is no longer active. Please contact {settings.studio_name} for
              archived access.
            </p>
            <Link
              href="/galleries"
              className="mt-6 inline-block rounded-full bg-[#121110] px-6 py-2.5 text-sm font-semibold text-[#FAF8F5]"
            >
              Browse Public Galleries
            </Link>
          </div>
        </main>
        <Footer settings={settings} />
      </div>
    );
  }

  const needsPassword = Boolean(event.password_hash) && !isAdmin && !isUnlocked;

  let photos: Photo[] = [];
  if (!needsPassword) {
    db.prepare("UPDATE events SET view_count = view_count + 1 WHERE id = ?").run(event.id);
    photos = toPlain(
      db
        .prepare("SELECT * FROM photos WHERE event_id = ? ORDER BY sort_order ASC, id ASC")
        .all(event.id) as unknown as Photo[]
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar settings={settings} />
      <main className="flex-1">
        <EventGalleryClient
          event={{
            id: event.id,
            title: event.title,
            school_name: event.school_name,
            share_code: event.share_code,
            event_date: event.event_date,
            academic_year: event.academic_year,
            category: event.category,
            description: event.description,
            allow_downloads: event.allow_downloads,
            watermark_enabled: event.watermark_enabled,
          }}
          photos={photos}
          requiresPassword={needsPassword}
        />
      </main>
      <Footer settings={settings} />
      <FloatingWhatsApp whatsapp={settings.whatsapp} studioName={settings.studio_name} />
    </div>
  );
}

export default function SingleGalleryPage({
  params,
}: {
  params: Promise<{ shareCode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] text-sm text-[#6D675F]">
          Loading event gallery...
        </div>
      }
    >
      <GalleryPageContent params={params} />
    </Suspense>
  );
}
