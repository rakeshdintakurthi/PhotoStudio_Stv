import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getDb, getStudioSettings, toPlain, type School } from "@/lib/db";
import { getAnalyticsSummary } from "@/lib/analytics";
import { isAdminAuthenticated } from "@/lib/auth";
import { AdminDashboardClient, type AdminEventRow } from "@/components/AdminDashboardClient";

async function AdminDashboardContent() {
  await connection();
  const authed = await isAdminAuthenticated();
  if (!authed) {
    redirect("/admin/login");
  }

  const settings = await getStudioSettings();
  const db = getDb();

  const schools = toPlain(
    (await db
      .prepare(`
        SELECT s.*, COUNT(e.id) as event_count
        FROM schools s
        LEFT JOIN events e ON e.school_id = s.id
        GROUP BY s.id
        ORDER BY s.name ASC
      `)
      .all()) as unknown as School[]
  );

  const events = toPlain(
    (await db
      .prepare(`
        SELECT
          e.id, e.school_id, s.name as school_name, e.title, e.share_code,
          e.event_date, e.academic_year, e.category, e.description,
          e.cover_image_url, e.is_public, e.allow_downloads, e.watermark_enabled,
          CASE WHEN e.password_hash IS NOT NULL AND e.password_hash != '' THEN 1 ELSE 0 END as is_protected,
          e.expires_at, e.view_count, e.created_at,
          COUNT(p.id) as photo_count
        FROM events e
        JOIN schools s ON s.id = e.school_id
        LEFT JOIN photos p ON p.event_id = e.id
        GROUP BY e.id, s.name
        ORDER BY e.created_at DESC, e.id DESC
      `)
      .all()) as unknown as AdminEventRow[]
  );

  const analytics = await getAnalyticsSummary();

  return (
    <AdminDashboardClient
      initialSettings={settings}
      initialSchools={schools}
      initialEvents={events}
      initialAnalytics={analytics}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] text-sm text-[#6D675F]">
          Loading studio admin...
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
