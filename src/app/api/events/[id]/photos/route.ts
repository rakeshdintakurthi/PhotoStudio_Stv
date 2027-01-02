import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { processUploadedEventPhoto } from "@/lib/storage";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const photos = await db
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

  const event = (await db
    .prepare("SELECT id, cover_image_url FROM events WHERE id = ?")
    .get(eventId)) as { id: number; cover_image_url: string | null } | undefined;

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const body = await req.json();
  const items = Array.isArray(body.items)
    ? body.items.filter(
        (it: unknown): it is { path: string; originalName: string } =>
          typeof it === "object" &&
          it !== null &&
          typeof (it as { path?: unknown }).path === "string" &&
          typeof (it as { originalName?: unknown }).originalName === "string"
      )
    : [];

  if (items.length === 0) {
    return NextResponse.json({ error: "No uploaded photo paths provided." }, { status: 400 });
  }

  const maxSortRow = (await db
    .prepare('SELECT COALESCE(MAX(sort_order), 0) as "maxSort" FROM photos WHERE event_id = ?')
    .get(eventId)) as { maxSort: number };
  let sortOrder = Number(maxSortRow?.maxSort ?? 0) + 1;

  const insertStmt = db.prepare(`
    INSERT INTO photos (event_id, filename, original_name, url, thumb_url, width, height, size_bytes, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const inserted = await Promise.all(
    items.map(async (item: { path: string; originalName: string }, idx: number) => {
      const saved = await processUploadedEventPhoto(eventId, item.path, item.originalName);
      const res = await insertStmt.run(
        eventId,
        saved.filename,
        item.originalName,
        saved.url,
        saved.thumbUrl,
        saved.width,
        saved.height,
        saved.sizeBytes,
        sortOrder + idx
      );
      return db.prepare("SELECT * FROM photos WHERE id = ?").get(Number(res.lastInsertRowid));
    })
  );

  if (!event.cover_image_url && inserted.length > 0) {
    const first = inserted[0] as { url: string };
    await db.prepare("UPDATE events SET cover_image_url = ? WHERE id = ?").run(first.url, eventId);
  }

  return NextResponse.json({ uploaded: inserted }, { status: 201 });
}
