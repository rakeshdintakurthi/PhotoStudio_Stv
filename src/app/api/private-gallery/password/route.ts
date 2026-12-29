import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { hashPassword, isAdminAuthenticated } from "@/lib/auth";
import { getR2Client, getR2Config } from "@/lib/r2";

export async function POST(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { password?: string };
  const password = typeof body.password === "string" ? body.password.trim() : "";
  if (password.length < 4) {
    return NextResponse.json(
      { error: "Private gallery password must be at least 4 characters." },
      { status: 400 }
    );
  }

  const { bucket } = getR2Config();
  const r2 = getR2Client();
  const hash = hashPassword(password);

  await r2.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: "private-gallery/.passcode.json",
      ContentType: "application/json",
      Body: JSON.stringify({ hash, updatedAt: new Date().toISOString() }),
    })
  );

  return NextResponse.json({ ok: true });
}
