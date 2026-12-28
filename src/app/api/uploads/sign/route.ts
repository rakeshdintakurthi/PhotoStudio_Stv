import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { createSignedUploadUrl } from "@/lib/storage";

const ALLOWED_FOLDERS = new Set(["tmp-photos", "tmp-covers", "tmp-branding"]);

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { folder, filename } = await req.json();
    if (
      typeof folder !== "string" ||
      !ALLOWED_FOLDERS.has(folder) ||
      typeof filename !== "string" ||
      !filename.trim()
    ) {
      return NextResponse.json({ error: "Invalid folder or filename." }, { status: 400 });
    }

    const signed = await createSignedUploadUrl(
      folder as "tmp-photos" | "tmp-covers" | "tmp-branding",
      filename
    );
    return NextResponse.json(signed);
  } catch (err) {
    console.error("Signed upload URL error:", err);
    return NextResponse.json({ error: "Failed to create upload URL." }, { status: 500 });
  }
}
