import { Suspense } from "react";
import { connection } from "next/server";
import { getDb, getStudioSettings, toPlain } from "@/lib/db";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import {
  GalleriesExplorer,
  type PublicEventCard,
  type PublicEventPhoto,
  type SchoolOption,
} from "@/components/GalleriesExplorer";

async function GalleriesContent() {
  await connection();
  const settings = await getStudioSettings();
  const db = getDb();

  const events = toPlain(
    (await db
      .prepare(`
        SELECT
          e.id, e.school_id, s.name as school_name, e.title, e.share_code,
          e.event_date, e.academic_year, e.category, e.description, e.cover_image_url,
          COUNT(p.id) as photo_count,
          CASE WHEN e.password_hash IS NOT NULL AND e.password_hash != '' THEN 1 ELSE 0 END as is_protected
        FROM events e
        JOIN schools s ON s.id = e.school_id
        LEFT JOIN photos p ON p.event_id = e.id
        WHERE e.is_public = 1
          AND (e.expires_at IS NULL OR e.expires_at = '' OR CAST(e.expires_at AS date) >= CURRENT_DATE)
        GROUP BY e.id, s.name
        ORDER BY e.created_at DESC, e.id DESC
      `)
      .all()) as unknown as PublicEventCard[]
  );

  const openEventIds = events.filter((e) => e.is_protected === 0).map((e) => e.id);
  let photosByEvent: Record<number, PublicEventPhoto[]> = {};

  if (openEventIds.length > 0) {
    const placeholders = openEventIds.map(() => "?").join(", ");
    const rows = toPlain(
      (await db
        .prepare(
          `SELECT id, event_id, url, thumb_url, original_name FROM photos WHERE event_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`
        )
        .all(...openEventIds)) as unknown as (PublicEventPhoto & { event_id: number })[]
    );
    for (const r of rows) {
      if (!photosByEvent[r.event_id]) photosByEvent[r.event_id] = [];
      photosByEvent[r.event_id].push({
        id: r.id,
        url: r.url,
        thumb_url: r.thumb_url,
        original_name: r.original_name,
      });
    }
  }

  const schools = toPlain(
    (await db.prepare("SELECT id, name FROM schools ORDER BY name ASC").all()) as unknown as SchoolOption[]
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar settings={settings} />

      <main className="flex-1 bg-white">
        <section className="border-b border-slate-200 bg-slate-50 py-14 sm:py-16">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-end sm:px-6 lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C81E2B]">
                Photography Archives
              </p>
              <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#132247] sm:text-5xl">
                School &amp; Event Galleries
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Select a school or college, browse month-wise archives, and unfold event photos.
              </p>
              <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#132247] to-[#C81E2B] px-4 py-1.5 text-xs font-semibold text-white shadow-xs">
                ✨ Happy New Year 2027! •{" "}
                <span className="text-[#FDE047]">
                  మీకు మరియు మీ కుటుంబ సభ్యులకు నూతన సంవత్సర శుభాకాంక్షలు
                </span>
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <GalleriesExplorer
            events={events}
            schools={schools}
            photosByEvent={photosByEvent}
          />
        </section>
      </main>

      <Footer settings={settings} />
      <FloatingWhatsApp whatsapp={settings.whatsapp} studioName={settings.studio_name} />
    </div>
  );
}

export default function GalleriesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm text-slate-500">
          Loading galleries...
        </div>
      }
    >
      <GalleriesContent />
    </Suspense>
  );
}
