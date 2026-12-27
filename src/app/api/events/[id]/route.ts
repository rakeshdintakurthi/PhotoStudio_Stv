import { NextRequest, NextResponse } from "next/server";
import { getDb, slugify } from "@/lib/db";
import { hashPassword, isAdminAuthenticated } from "@/lib/auth";
import { deletePublicFile, saveCoverOrBrandingImage } from "@/lib/storage";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const event = db
    .prepare(`
      SELECT e.*, s.name as school_name, s.city as school_city,
      CASE WHEN e.password_hash IS NOT NULL AND e.password_hash != '' THEN 1 ELSE 0 END as is_protected
      FROM events e JOIN schools s ON s.id = e.school_id
      WHERE e.id = ?
    `)
    .get(Number(id)) as Record<string, unknown> | undefined;

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  delete event.password_hash;
  return NextResponse.json(event);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const eventId = Number(id);
  const db = getDb();
  const existing = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId) as
    | Record<string, unknown>
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    let coverUrl = existing.cover_image_url as string | null;
    const coverFile = formData.get("cover");
    if (coverFile instanceof File && coverFile.size > 0) {
      const buffer = Buffer.from(await coverFile.arrayBuffer());
      const nextCover = await saveCoverOrBrandingImage("covers", buffer, coverFile.name);
      await deletePublicFile(coverUrl);
      coverUrl = nextCover;
    }

    const title = String(formData.get("title") || existing.title).trim();
    const schoolId = Number(formData.get("school_id") || existing.school_id);
    const eventDate = String(formData.get("event_date") || existing.event_date).trim();
    const academicYear = String(formData.get("academic_year") || existing.academic_year).trim();
    const category = String(formData.get("category") || existing.category).trim();
    const description = String(formData.get("description") ?? existing.description).trim();
    const isPublic = formData.has("is_public")
      ? formData.get("is_public") === "1"
        ? 1
        : 0
      : (existing.is_public as number);
    const allowDownloads = formData.has("allow_downloads")
      ? formData.get("allow_downloads") === "1"
        ? 1
        : 0
      : (existing.allow_downloads as number);
    const watermarkEnabled = formData.has("watermark_enabled")
      ? formData.get("watermark_enabled") === "1"
        ? 1
        : 0
      : (existing.watermark_enabled as number);
    const expiresAt = formData.has("expires_at")
      ? String(formData.get("expires_at") || "").trim() || null
      : (existing.expires_at as string | null);

    let passwordHash = existing.password_hash as string | null;
    if (formData.get("clear_password") === "1") {
      passwordHash = null;
    } else {
      const newPass = String(formData.get("password") || "").trim();
      if (newPass) {
        passwordHash = hashPassword(newPass);
      }
    }

    db.prepare(`
      UPDATE events SET
        school_id = ?, title = ?, slug = ?, event_date = ?, academic_year = ?,
        category = ?, description = ?, cover_image_url = ?, is_public = ?,
        allow_downloads = ?, watermark_enabled = ?, password_hash = ?, expires_at = ?
      WHERE id = ?
    `).run(
      schoolId,
      title,
      slugify(title) || "event",
      eventDate,
      academicYear,
      category,
      description,
      coverUrl,
      isPublic,
      allowDownloads,
      watermarkEnabled,
      passwordHash,
      expiresAt,
      eventId
    );
  } else {
    const body = await req.json();
    const updates: string[] = [];
    const values: (string | number | null)[] = [];

    const fields = [
      "is_public",
      "allow_downloads",
      "watermark_enabled",
      "cover_image_url",
      "title",
      "event_date",
      "academic_year",
      "category",
      "description",
      "expires_at",
    ];
    for (const f of fields) {
      if (f in body) {
        updates.push(`${f} = ?`);
        values.push(body[f]);
      }
    }
    if ("password" in body) {
      updates.push("password_hash = ?");
      values.push(body.password ? hashPassword(String(body.password)) : null);
    }

    if (updates.length > 0) {
      values.push(eventId);
      db.prepare(`UPDATE events SET ${updates.join(", ")} WHERE id = ?`).run(...values);
    }
  }

  const updated = db
    .prepare(`
      SELECT e.*, s.name as school_name,
      CASE WHEN e.password_hash IS NOT NULL AND e.password_hash != '' THEN 1 ELSE 0 END as is_protected
      FROM events e JOIN schools s ON s.id = e.school_id WHERE e.id = ?
    `)
    .get(eventId) as Record<string, unknown>;
  delete updated.password_hash;

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const eventId = Number(id);
  const db = getDb();

  const event = db.prepare("SELECT cover_image_url FROM events WHERE id = ?").get(eventId) as
    | { cover_image_url: string | null }
    | undefined;
  const photos = db.prepare("SELECT url, thumb_url FROM photos WHERE event_id = ?").all(eventId) as {
    url: string;
    thumb_url: string;
  }[];

  if (event?.cover_image_url) {
    await deletePublicFile(event.cover_image_url);
  }
  for (const p of photos) {
    await deletePublicFile(p.url);
    await deletePublicFile(p.thumb_url);
  }

  db.prepare("DELETE FROM events WHERE id = ?").run(eventId);
  return NextResponse.json({ ok: true });
}
