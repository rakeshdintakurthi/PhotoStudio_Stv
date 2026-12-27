import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { saveEventPhoto } from "@/lib/storage";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const photos = db
    .prepare("SELECT * FROM photos WHERE event_id = ? ORDER BY sort_order ASC, id ASC")
    .all(Number(id));
  return NextResponse.json(photos);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const eventId = Number(id);
  const db = getDb();

  const event = db
    .prepare("SELECT id, cover_image_url FROM events WHERE id = ?")
    .get(eventId) as { id: number; cover_image_url: string | null } | undefined;

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const formData = await req.formData();
  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);

  if (files.length === 0) {
    return NextResponse.json({ error: "No valid image files provided." }, { status: 400 });
  }

  const maxSortRow = db
    .prepare("SELECT COALESCE(MAX(sort_order), 0) as maxSort FROM photos WHERE event_id = ?")
    .get(eventId) as { maxSort: number };
  let sortOrder = maxSortRow.maxSort + 1;

  const insertStmt = db.prepare(`
    INSERT INTO photos (event_id, filename, original_name, url, thumb_url, width, height, size_bytes, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const inserted = [];
  for (const file of files) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await saveEventPhoto(eventId, buffer, file.name);
    const res = insertStmt.run(
      eventId,
      saved.filename,
      file.name,
      saved.url,
      saved.thumbUrl,
      saved.width,
      saved.height,
      saved.sizeBytes,
      sortOrder++
    );
    inserted.push(db.prepare("SELECT * FROM photos WHERE id = ?").get(Number(res.lastInsertRowid)));
  }

  // Auto-set cover image if the event doesn't have one yet
  if (!event.cover_image_url && inserted.length > 0) {
    const first = inserted[0] as { url: string };
    db.prepare("UPDATE events SET cover_image_url = ? WHERE id = ?").run(first.url, eventId);
  }

  return NextResponse.json({ uploaded: inserted }, { status: 201 });
}
