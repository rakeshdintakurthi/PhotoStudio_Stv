import { Suspense } from "react";
import { connection } from "next/server";
import { getDb, getStudioSettings, toPlain, type EventAlbum } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { HomeClient } from "@/components/HomeClient";

async function HomeContent() {
  await connection();
  await ensureSeeded();
  const settings = getStudioSettings();
  const db = getDb();

  const featuredAlbums = toPlain(
    db
      .prepare(`
      SELECT
        e.*,
        s.name as school_name,
        COUNT(p.id) as photo_count
      FROM events e
      JOIN schools s ON s.id = e.school_id
      LEFT JOIN photos p ON p.event_id = e.id
      WHERE e.is_public = 1
        AND (e.expires_at IS NULL OR e.expires_at = '' OR date(e.expires_at) >= date('now'))
      GROUP BY e.id
      ORDER BY e.created_at DESC, e.id DESC
      LIMIT 4
    `)
      .all() as unknown as EventAlbum[]
  );

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar settings={settings} />
      <HomeClient settings={settings} featuredAlbums={featuredAlbums} />
      <Footer settings={settings} />
      <FloatingWhatsApp whatsapp={settings.whatsapp} studioName={settings.studio_name} />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm text-slate-500">
          Loading studio showcase...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
