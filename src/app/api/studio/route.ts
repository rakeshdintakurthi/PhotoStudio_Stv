import { NextRequest, NextResponse } from "next/server";
import { getDb, getStudioSettings } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { deletePublicFile, saveCoverOrBrandingImage } from "@/lib/storage";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const settings = getStudioSettings();
  return NextResponse.json(settings);
}

export async function PUT(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const current = getStudioSettings();
  const formData = await req.formData();

  let logoUrl = current.logo_url;
  const logoFile = formData.get("logo");
  if (logoFile instanceof File && logoFile.size > 0) {
    const buffer = Buffer.from(await logoFile.arrayBuffer());
    const newLogoUrl = await saveCoverOrBrandingImage("branding", buffer, logoFile.name);
    await deletePublicFile(current.logo_url);
    logoUrl = newLogoUrl;
  }

  const str = (key: string, fallback: string) => {
    const val = formData.get(key);
    return typeof val === "string" && val.trim() !== "" ? val.trim() : fallback;
  };

  db.prepare(`
    UPDATE studio_settings SET
      studio_name = ?,
      tagline = ?,
      logo_url = ?,
      phone = ?,
      whatsapp = ?,
      email = ?,
      address = ?,
      maps_embed_url = ?,
      instagram_url = ?,
      facebook_url = ?,
      youtube_url = ?,
      watermark_text = ?
    WHERE id = 1
  `).run(
    str("studio_name", current.studio_name),
    str("tagline", current.tagline),
    logoUrl,
    str("phone", current.phone),
    str("whatsapp", current.whatsapp).replace(/[^0-9]/g, ""),
    str("email", current.email),
    str("address", current.address),
    str("maps_embed_url", current.maps_embed_url),
    str("instagram_url", current.instagram_url),
    str("facebook_url", current.facebook_url),
    str("youtube_url", current.youtube_url),
    str("watermark_text", current.watermark_text)
  );

  return NextResponse.json(getStudioSettings());
}
