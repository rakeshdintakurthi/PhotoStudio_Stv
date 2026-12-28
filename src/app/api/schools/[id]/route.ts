import { NextRequest, NextResponse } from "next/server";
import { getDb, slugify } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { deletePublicFile } from "@/lib/storage";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const schoolId = Number(id);
  const { name, city, contact_person } = await req.json();

  const db = getDb();
  const existing = (await db.prepare("SELECT * FROM schools WHERE id = ?").get(schoolId)) as
    | { id: number; name: string; city: string; contact_person: string }
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "School not found." }, { status: 404 });
  }

  const nextName = typeof name === "string" && name.trim() ? name.trim() : existing.name;
  const baseSlug = slugify(nextName) || `school-${schoolId}`;
  let nextSlug = baseSlug;
  let counter = 1;
  while (await db.prepare("SELECT id FROM schools WHERE slug = ? AND id != ?").get(nextSlug, schoolId)) {
    nextSlug = `${baseSlug}-${counter++}`;
  }

  await db
    .prepare("UPDATE schools SET name = ?, slug = ?, city = ?, contact_person = ? WHERE id = ?")
    .run(
      nextName,
      nextSlug,
      typeof city === "string" ? city.trim() : existing.city,
      typeof contact_person === "string" ? contact_person.trim() : existing.contact_person,
      schoolId
    );

  const updated = await db.prepare("SELECT * FROM schools WHERE id = ?").get(schoolId);
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const schoolId = Number(id);
  const db = getDb();

  const events = (await db
    .prepare("SELECT id, cover_image_url FROM events WHERE school_id = ?")
    .all(schoolId)) as { id: number; cover_image_url: string | null }[];

  for (const ev of events) {
    await deletePublicFile(ev.cover_image_url);
    const photos = (await db
      .prepare("SELECT url, thumb_url FROM photos WHERE event_id = ?")
      .all(ev.id)) as { url: string; thumb_url: string }[];
    for (const p of photos) {
      await deletePublicFile(p.url);
      await deletePublicFile(p.thumb_url);
    }
  }

  await db.prepare("DELETE FROM schools WHERE id = ?").run(schoolId);
  return NextResponse.json({ ok: true });
}
