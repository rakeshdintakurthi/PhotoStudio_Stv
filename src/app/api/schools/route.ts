import { NextRequest, NextResponse } from "next/server";
import { getDb, slugify } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  const db = getDb();
  const schools = await db
    .prepare(`
      SELECT s.*, COUNT(e.id) as event_count
      FROM schools s
      LEFT JOIN events e ON e.school_id = s.id
      GROUP BY s.id
      ORDER BY s.name ASC
    `)
    .all();
  return NextResponse.json(schools);
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, city = "", contact_person = "" } = await req.json();
  if (!name || typeof name !== "string" || !name.trim()) {
    return NextResponse.json({ error: "School name is required." }, { status: 400 });
  }

  const db = getDb();
  let baseSlug = slugify(name);
  if (!baseSlug) baseSlug = "school";
  let slug = baseSlug;
  let counter = 1;
  while (await db.prepare("SELECT id FROM schools WHERE slug = ?").get(slug)) {
    slug = `${baseSlug}-${counter++}`;
  }

  const res = await db
    .prepare("INSERT INTO schools (name, slug, city, contact_person) VALUES (?, ?, ?, ?)")
    .run(name.trim(), slug, String(city).trim(), String(contact_person).trim());

  const created = await db.prepare("SELECT * FROM schools WHERE id = ?").get(Number(res.lastInsertRowid));
  return NextResponse.json(created, { status: 201 });
}
