import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb, slugify } from "@/lib/db";
import { hashPassword, isAdminAuthenticated } from "@/lib/auth";
import { saveCoverOrBrandingImage } from "@/lib/storage";
import { ensureSeeded } from "@/lib/seed";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const db = getDb();
  const url = req.nextUrl;
  const schoolId = url.searchParams.get("schoolId");
  const year = url.searchParams.get("year");
  const category = url.searchParams.get("category");
  const q = url.searchParams.get("q")?.trim();
  const includePrivate = url.searchParams.get("includePrivate") === "1";

  const isAdmin = includePrivate ? await isAdminAuthenticated() : false;

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (!isAdmin) {
    conditions.push("e.is_public = 1");
    conditions.push("(e.expires_at IS NULL OR e.expires_at = '' OR date(e.expires_at) >= date('now'))");
  }
  if (schoolId) {
    conditions.push("e.school_id = ?");
    params.push(Number(schoolId));
  }
  if (year) {
    conditions.push("e.academic_year = ?");
    params.push(year);
  }
  if (category) {
    conditions.push("e.category = ?");
    params.push(category);
  }
  if (q) {
    conditions.push("(e.title LIKE ? OR s.name LIKE ? OR e.academic_year LIKE ? OR e.event_date LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const events = db
    .prepare(`
      SELECT
        e.*,
        s.name as school_name,
        s.city as school_city,
        COUNT(p.id) as photo_count,
        CASE WHEN e.password_hash IS NOT NULL AND e.password_hash != '' THEN 1 ELSE 0 END as is_protected
      FROM events e
      JOIN schools s ON s.id = e.school_id
      LEFT JOIN photos p ON p.event_id = e.id
      ${where}
      GROUP BY e.id
      ORDER BY e.created_at DESC, e.id DESC
    `)
    .all(...params)
    .map((row: unknown) => {
      const r = row as Record<string, unknown>;
      delete r.password_hash;
      return r;
    });

  return NextResponse.json(events);
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const formData = await req.formData();

  const schoolId = Number(formData.get("school_id"));
  const title = String(formData.get("title") || "").trim();
  const eventDate = String(formData.get("event_date") || "").trim();
  const academicYear = String(formData.get("academic_year") || "2026-27").trim();
  const category = String(formData.get("category") || "Annual Day Functions").trim();
  const description = String(formData.get("description") || "").trim();
  const isPublic = formData.get("is_public") === "0" ? 0 : 1;
  const allowDownloads = formData.get("allow_downloads") === "0" ? 0 : 1;
  const watermarkEnabled = formData.get("watermark_enabled") === "1" ? 1 : 0;
  const password = String(formData.get("password") || "").trim();
  const expiresAt = String(formData.get("expires_at") || "").trim() || null;

  if (!schoolId || !title || !eventDate) {
    return NextResponse.json(
      { error: "School, event title, and event date are required." },
      { status: 400 }
    );
  }

  const school = db.prepare("SELECT name FROM schools WHERE id = ?").get(schoolId) as
    | { name: string }
    | undefined;
  if (!school) {
    return NextResponse.json({ error: "Selected school not found." }, { status: 404 });
  }

  let coverImageUrl: string | null = null;
  const coverFile = formData.get("cover");
  if (coverFile instanceof File && coverFile.size > 0) {
    const buffer = Buffer.from(await coverFile.arrayBuffer());
    coverImageUrl = await saveCoverOrBrandingImage("covers", buffer, coverFile.name);
  }

  const slug = slugify(title) || "event";
  const shortRand = crypto.randomBytes(3).toString("hex");
  const shareCode = `${slugify(school.name).slice(0, 14)}-${slug.slice(0, 18)}-${shortRand}`;
  const passwordHash = password ? hashPassword(password) : null;

  const res = db
    .prepare(`
      INSERT INTO events (
        school_id, title, slug, share_code, event_date, academic_year,
        category, description, cover_image_url, is_public, allow_downloads,
        watermark_enabled, password_hash, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      schoolId,
      title,
      slug,
      shareCode,
      eventDate,
      academicYear,
      category,
      description,
      coverImageUrl,
      isPublic,
      allowDownloads,
      watermarkEnabled,
      passwordHash,
      expiresAt
    );

  const created = db
    .prepare(`
      SELECT e.*, s.name as school_name, 0 as photo_count
      FROM events e JOIN schools s ON s.id = e.school_id
      WHERE e.id = ?
    `)
    .get(Number(res.lastInsertRowid)) as Record<string, unknown>;
  delete created.password_hash;

  return NextResponse.json(created, { status: 201 });
}
