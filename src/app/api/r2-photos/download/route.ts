import { NextRequest, NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getR2Client, getR2Config } from "@/lib/r2";
import { incrementMetric } from "@/lib/analytics";
import { isPrivateGalleryUnlocked } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key")?.trim() || "";
  const isPublic = key.startsWith("gallery/");
  const isPrivate = key.startsWith("private-gallery/");

  if ((!isPublic && !isPrivate) || key.endsWith("/") || key.endsWith(".passcode.json")) {
    return NextResponse.json({ error: "Invalid image key." }, { status: 400 });
  }

  if (isPrivate && !(await isPrivateGalleryUnlocked())) {
    return NextResponse.json({ error: "Private gallery is locked." }, { status: 403 });
  }

  try {
    const { bucket } = getR2Config();
    const r2 = getR2Client();
    const obj = await r2.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const bytes = await obj.Body?.transformToByteArray();
    if (!bytes) {
      return NextResponse.json({ error: "Image not found." }, { status: 404 });
    }

    await incrementMetric("image_downloads", 1);
    const filename = key.split("/").pop() || "photo.jpg";

    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": obj.ContentType || "image/jpeg",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("R2 download error:", err);
    return NextResponse.json({ error: "Failed to download image." }, { status: 500 });
  }
}
