import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { deletePublicFile, saveEventPhoto } from "@/lib/storage";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const photoId = Number(id);
  const db = getDb();

  const existing = db.prepare("SELECT * FROM photos WHERE id = ?").get(photoId) as
    | { id: number; event_id: number; url: string; thumb_url: string }
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Replacement image file is required." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const saved = await saveEventPhoto(existing.event_id, buffer, file.name);

  await deletePublicFile(existing.url);
  await deletePublicFile(existing.thumb_url);

  db.prepare(`
    UPDATE photos SET filename = ?, original_name = ?, url = ?, thumb_url = ?, width = ?, height = ?, size_bytes = ?
    WHERE id = ?
  `).run(saved.filename, file.name, saved.url, saved.thumbUrl, saved.width, saved.height, saved.sizeBytes, photoId);

  const updated = db.prepare("SELECT * FROM photos WHERE id = ?").get(photoId);
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const photoId = Number(id);
  const db = getDb();

  const existing = db.prepare("SELECT * FROM photos WHERE id = ?").get(photoId) as
    | { id: number; url: string; thumb_url: string }
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  await deletePublicFile(existing.url);
  await deletePublicFile(existing.thumb_url);
  db.prepare("DELETE FROM photos WHERE id = ?").run(photoId);

  return NextResponse.json({ ok: true });
}
