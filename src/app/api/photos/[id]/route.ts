import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { deletePublicFile, processUploadedEventPhoto } from "@/lib/storage";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const photoId = Number(id);
  const db = getDb();

  const existing = (await db.prepare("SELECT * FROM photos WHERE id = ?").get(photoId)) as
    | { id: number; event_id: number; url: string; thumb_url: string }
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  const body = await req.json();
  if (typeof body.path !== "string" || !body.path.trim()) {
    return NextResponse.json({ error: "Replacement storage path is required." }, { status: 400 });
  }

  const originalName =
    typeof body.originalName === "string" && body.originalName.trim()
      ? body.originalName.trim()
      : "photo.jpg";

  const saved = await processUploadedEventPhoto(existing.event_id, body.path.trim(), originalName);

  await deletePublicFile(existing.url);
  await deletePublicFile(existing.thumb_url);

  await db
    .prepare(`
      UPDATE photos SET filename = ?, original_name = ?, url = ?, thumb_url = ?, width = ?, height = ?, size_bytes = ?
      WHERE id = ?
    `)
    .run(
      saved.filename,
      originalName,
      saved.url,
      saved.thumbUrl,
      saved.width,
      saved.height,
      saved.sizeBytes,
      photoId
    );

  const updated = await db.prepare("SELECT * FROM photos WHERE id = ?").get(photoId);
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const photoId = Number(id);
  const db = getDb();

  const existing = (await db.prepare("SELECT * FROM photos WHERE id = ?").get(photoId)) as
    | { id: number; event_id: number; url: string; thumb_url: string }
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  await deletePublicFile(existing.url);
  await deletePublicFile(existing.thumb_url);
  await db.prepare("DELETE FROM photos WHERE id = ?").run(photoId);

  const ev = (await db
    .prepare("SELECT cover_image_url FROM events WHERE id = ?")
    .get(existing.event_id)) as { cover_image_url: string | null } | undefined;
  if (
    ev?.cover_image_url &&
    (ev.cover_image_url === existing.url || ev.cover_image_url === existing.thumb_url)
  ) {
    const nextPhoto = (await db
      .prepare("SELECT thumb_url, url FROM photos WHERE event_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1")
      .get(existing.event_id)) as { thumb_url: string; url: string } | undefined;
    await db
      .prepare("UPDATE events SET cover_image_url = ? WHERE id = ?")
      .run(nextPhoto ? nextPhoto.thumb_url || nextPhoto.url : null, existing.event_id);
  }

  return NextResponse.json({ ok: true });
}
