import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { NextRequest, NextResponse } from "next/server";
import { getDb, getStudioSettings } from "@/lib/db";
import { isAdminAuthenticated, isAlbumUnlocked } from "@/lib/auth";
import { applyWatermark } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ shareCode: string }> }
) {
  const { shareCode } = await params;
  const db = getDb();

  const event = db
    .prepare("SELECT * FROM events WHERE share_code = ?")
    .get(shareCode) as
    | {
        id: number;
        title: string;
        share_code: string;
        allow_downloads: number;
        watermark_enabled: number;
        password_hash: string | null;
        expires_at: string | null;
      }
    | undefined;

  if (!event) {
    return NextResponse.json({ error: "Gallery not found." }, { status: 404 });
  }

  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    if (!event.allow_downloads) {
      return NextResponse.json({ error: "Downloads are disabled for this gallery." }, { status: 403 });
    }
    if (event.expires_at && new Date(event.expires_at) < new Date()) {
      return NextResponse.json({ error: "This gallery has expired." }, { status: 403 });
    }
    if (event.password_hash && !(await isAlbumUnlocked(event.id))) {
      return NextResponse.json({ error: "Gallery is password protected." }, { status: 403 });
    }
  }

  const photos = db
    .prepare("SELECT * FROM photos WHERE event_id = ? ORDER BY sort_order ASC, id ASC")
    .all(event.id) as { original_name: string; url: string }[];

  const zip = new JSZip();
  const settings = getStudioSettings();

  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    try {
      const buf = event.watermark_enabled
        ? await applyWatermark(p.url, settings.watermark_text || settings.studio_name)
        : await fs.readFile(path.join(process.cwd(), "public", p.url.replace(/^\//, "")));
      const safeName = `${String(i + 1).padStart(3, "0")}-${p.original_name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      zip.file(safeName, buf);
    } catch {
      // Skip unreadable files
    }
  }

  const zipBuffer = await zip.generateAsync({ type: "uint8array" });

  return new NextResponse(Buffer.from(zipBuffer), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${event.share_code}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
