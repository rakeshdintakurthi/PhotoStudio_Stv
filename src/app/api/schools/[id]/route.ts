import { NextRequest, NextResponse } from "next/server";
import { getDb, slugify } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const schoolId = Number(id);
  const { name, city, contact_person } = await req.json();

  const db = getDb();
  const existing = db.prepare("SELECT * FROM schools WHERE id = ?").get(schoolId) as
    | { id: number; name: string; city: string; contact_person: string }
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "School not found." }, { status: 404 });
  }

  const nextName = typeof name === "string" && name.trim() ? name.trim() : existing.name;
  const nextSlug = slugify(nextName) || `school-${schoolId}`;

  db.prepare("UPDATE schools SET name = ?, slug = ?, city = ?, contact_person = ? WHERE id = ?").run(
    nextName,
    nextSlug,
    typeof city === "string" ? city.trim() : existing.city,
    typeof contact_person === "string" ? contact_person.trim() : existing.contact_person,
    schoolId
  );

  const updated = db.prepare("SELECT * FROM schools WHERE id = ?").get(schoolId);
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const db = getDb();
  db.prepare("DELETE FROM schools WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}
