import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb, slugify } from "@/lib/db";
import { hashPassword, isAdminAuthenticated } from "@/lib/auth";
import { processUploadedCoverOrBranding } from "@/lib/storage";

export async function GET(req: NextRequest) {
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
    conditions.push(
      "(e.expires_at IS NULL OR e.expires_at = '' OR CAST(e.expires_at AS date) >= CURRENT_DATE)"
    );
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
    conditions.push("(e.title ILIKE ? OR s.name ILIKE ? OR e.academic_year ILIKE ? OR e.event_date ILIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const events = (
    await db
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
        GROUP BY e.id, s.name, s.city
        ORDER BY e.created_at DESC, e.id DESC
      `)
      .all(...params)
  ).map((row: unknown) => {
    const r = { ...(row as Record<string, unknown>) };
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
  const body = await req.json();

  let schoolId = Number(body.school_id) || 0;
  const title = String(body.title || "").trim();
  const eventDate = String(body.event_date || "").trim();
  const academicYear = String(body.academic_year || "2026-27").trim();
  const category = String(body.category || "Annual Day Functions").trim();
  const description = String(body.description || "").trim();
  const isPublic = body.is_public === 0 || body.is_public === false || body.is_public === "0" ? 0 : 1;
  const allowDownloads =
    body.allow_downloads === 0 || body.allow_downloads === false || body.allow_downloads === "0"
      ? 0
      : 1;
  const watermarkEnabled =
    body.watermark_enabled === 1 || body.watermark_enabled === true || body.watermark_enabled === "1"
      ? 1
      : 0;
  const password = String(body.password || "").trim();
  const expiresAt = String(body.expires_at || "").trim() || null;

  if (!title || !eventDate) {
    return NextResponse.json(
      { error: "Event title and event date are required." },
      { status: 400 }
    );
  }

  let school = schoolId
    ? ((await db.prepare("SELECT id, name FROM schools WHERE id = ?").get(schoolId)) as
        | { id: number; name: string }
        | undefined)
    : undefined;

  if (!school) {
    school = (await db.prepare("SELECT id, name FROM schools ORDER BY id ASC LIMIT 1").get()) as
      | { id: number; name: string }
      | undefined;
    if (!school) {
      const inserted = (await db
        .prepare("INSERT INTO schools (name, slug) VALUES (?, ?) RETURNING id, name")
        .get("STV — Student TV", "stv-student-tv")) as { id: number; name: string };
      school = inserted;
    }
    schoolId = school.id;
  }

  let coverImageUrl: string | null = null;
  if (typeof body.cover_path === "string" && body.cover_path.trim()) {
    coverImageUrl = await processUploadedCoverOrBranding(
      "covers",
      body.cover_path.trim(),
      typeof body.cover_name === "string" ? body.cover_name : "cover.jpg"
    );
  }

  const slug = slugify(title) || "event";
  const shortRand = crypto.randomBytes(3).toString("hex");
  const shareCode = `${slugify(school.name).slice(0, 14)}-${slug.slice(0, 18)}-${shortRand}`;
  const passwordHash = password ? hashPassword(password) : null;

  const res = await db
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

  const created = {
    ...((await db
      .prepare(`
        SELECT e.*, s.name as school_name, 0 as photo_count
        FROM events e JOIN schools s ON s.id = e.school_id
        WHERE e.id = ?
      `)
      .get(Number(res.lastInsertRowid))) as Record<string, unknown>),
  };
  delete created.password_hash;

  return NextResponse.json(created, { status: 201 });
}
