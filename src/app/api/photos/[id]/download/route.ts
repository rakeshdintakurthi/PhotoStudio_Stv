import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getDb, getStudioSettings } from "@/lib/db";
import { isAdminAuthenticated, isAlbumUnlocked } from "@/lib/auth";
import { applyWatermark } from "@/lib/storage";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();

  const row = db
    .prepare(`
      SELECT p.*, e.allow_downloads, e.watermark_enabled, e.password_hash, e.expires_at
      FROM photos p
      JOIN events e ON e.id = p.event_id
      WHERE p.id = ?
    `)
    .get(Number(id)) as
    | {
        id: number;
        event_id: number;
        original_name: string;
        url: string;
        allow_downloads: number;
        watermark_enabled: number;
        password_hash: string | null;
        expires_at: string | null;
      }
    | undefined;

  if (!row) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    if (!row.allow_downloads) {
      return NextResponse.json({ error: "Downloads are disabled for this gallery." }, { status: 403 });
    }
    if (row.expires_at && new Date(row.expires_at) < new Date()) {
      return NextResponse.json({ error: "This gallery has expired." }, { status: 403 });
    }
    if (row.password_hash && !(await isAlbumUnlocked(row.event_id))) {
      return NextResponse.json({ error: "Gallery is password protected." }, { status: 403 });
    }
  }

  let fileBuffer: Buffer;
  if (row.watermark_enabled) {
    const settings = getStudioSettings();
    fileBuffer = await applyWatermark(row.url, settings.watermark_text || settings.studio_name);
  } else {
    const absPath = path.join(process.cwd(), "public", row.url.replace(/^\//, ""));
    fileBuffer = await fs.readFile(absPath);
  }

  const downloadName = row.original_name.replace(/[^a-zA-Z0-9._-]/g, "_");

  return new NextResponse(new Uint8Array(fileBuffer), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Disposition": `attachment; filename="${downloadName}"`,
      "Cache-Control": "no-store",
    },
  });
}
