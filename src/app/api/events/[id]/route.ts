import { NextRequest, NextResponse } from "next/server";
import { getDb, slugify } from "@/lib/db";
import { hashPassword, isAdminAuthenticated } from "@/lib/auth";
import { deletePublicFile, processUploadedCoverOrBranding } from "@/lib/storage";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const row = (await db
    .prepare(`
      SELECT e.*, s.name as school_name, s.city as school_city,
      CASE WHEN e.password_hash IS NOT NULL AND e.password_hash != '' THEN 1 ELSE 0 END as is_protected
      FROM events e JOIN schools s ON s.id = e.school_id
      WHERE e.id = ?
    `)
    .get(Number(id))) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  const event = { ...row };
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
  const existing = (await db.prepare("SELECT * FROM events WHERE id = ?").get(eventId)) as
    | Record<string, unknown>
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const body = await req.json();

  if (typeof body.cover_path === "string" && body.cover_path.trim()) {
    const nextCover = await processUploadedCoverOrBranding(
      "covers",
      body.cover_path.trim(),
      typeof body.cover_name === "string" ? body.cover_name : "cover.jpg"
    );
    await deletePublicFile(existing.cover_image_url as string | null);
    body.cover_image_url = nextCover;
  }

  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  if ("school_id" in body) {
    updates.push("school_id = ?");
    values.push(Number(body.school_id));
  }
  if ("title" in body) {
    const t = String(body.title).trim();
    updates.push("title = ?", "slug = ?");
    values.push(t, slugify(t) || "event");
  }
  const simpleFields = [
    "is_public",
    "allow_downloads",
    "watermark_enabled",
    "cover_image_url",
    "event_date",
    "academic_year",
    "category",
    "description",
    "expires_at",
  ];
  for (const f of simpleFields) {
    if (f in body) {
      updates.push(`${f} = ?`);
      if (f === "is_public" || f === "allow_downloads" || f === "watermark_enabled") {
        values.push(body[f] === 1 || body[f] === true || body[f] === "1" ? 1 : 0);
      } else if (f === "expires_at") {
        values.push(String(body[f] || "").trim() || null);
      } else {
        values.push(body[f]);
      }
    }
  }

  if (body.clear_password) {
    updates.push("password_hash = ?");
    values.push(null);
  } else if (typeof body.password === "string" && body.password.trim()) {
    updates.push("password_hash = ?");
    values.push(hashPassword(body.password.trim()));
  }

  if (updates.length > 0) {
    values.push(eventId);
    await db.prepare(`UPDATE events SET ${updates.join(", ")} WHERE id = ?`).run(...values);
  }

  const updated = {
    ...((await db
      .prepare(`
        SELECT e.*, s.name as school_name,
        CASE WHEN e.password_hash IS NOT NULL AND e.password_hash != '' THEN 1 ELSE 0 END as is_protected
        FROM events e JOIN schools s ON s.id = e.school_id WHERE e.id = ?
      `)
      .get(eventId)) as Record<string, unknown>),
  };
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

  const event = (await db
    .prepare("SELECT cover_image_url FROM events WHERE id = ?")
    .get(eventId)) as { cover_image_url: string | null } | undefined;
  const photos = (await db
    .prepare("SELECT url, thumb_url FROM photos WHERE event_id = ?")
    .all(eventId)) as { url: string; thumb_url: string }[];

  if (event?.cover_image_url) {
    await deletePublicFile(event.cover_image_url);
  }
  for (const p of photos) {
    await deletePublicFile(p.url);
    await deletePublicFile(p.thumb_url);
  }

  await db.prepare("DELETE FROM events WHERE id = ?").run(eventId);
  return NextResponse.json({ ok: true });
}
