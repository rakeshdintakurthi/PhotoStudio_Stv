import { Suspense } from "react";
import { connection } from "next/server";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { getDb, getStudioSettings, toPlain, type EventAlbum } from "@/lib/db";
import { getR2Client, getR2Config } from "@/lib/r2";
import { getR2PhotoMetaMap } from "@/lib/r2-meta";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { HomeClient } from "@/components/HomeClient";

async function getScrollingShowcaseCards() {
  try {
    const { bucket, publicUrl } = getR2Config();
    if (!publicUrl) return [];
    const r2 = getR2Client();
    const res = await r2.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: "scrolling/",
        MaxKeys: 20,
      })
    );
    const items = (res.Contents ?? []).filter(
      (obj) => Boolean(obj.Key) && !obj.Key!.endsWith("/")
    );
    if (items.length === 0) return [];
    const metaMap = await getR2PhotoMetaMap(items.map((o) => o.Key!));
    return items.map((obj) => {
      const meta = metaMap[obj.Key!];
      return {
        src: `${publicUrl}/${obj.Key}`,
        badge: "STV Highlights",
        title: meta?.eventName || "STV — Student TV Event Coverage",
        href: "/gallery",
      };
    });
  } catch {
    return [];
  }
}

async function HomeContent() {
  await connection();
  const settings = await getStudioSettings();
  const db = getDb();

  const [featuredAlbumsRaw, scrollingCards] = await Promise.all([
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
          AND (e.expires_at IS NULL OR e.expires_at = '' OR CAST(e.expires_at AS date) >= CURRENT_DATE)
        GROUP BY e.id, s.name
        ORDER BY e.created_at DESC, e.id DESC
        LIMIT 4
      `)
      .all(),
    getScrollingShowcaseCards(),
  ]);

  const featuredAlbums = toPlain(featuredAlbumsRaw as unknown as EventAlbum[]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar settings={settings} />
      <HomeClient
        settings={settings}
        featuredAlbums={featuredAlbums}
        scrollingCards={scrollingCards}
      />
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
