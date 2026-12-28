import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { setAlbumUnlocked, verifyPassword } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ shareCode: string }> }
) {
  const { shareCode } = await params;
  const { password } = await req.json();

  const db = getDb();
  const event = (await db
    .prepare("SELECT id, password_hash FROM events WHERE share_code = ?")
    .get(shareCode)) as { id: number; password_hash: string | null } | undefined;

  if (!event) {
    return NextResponse.json({ error: "Gallery not found." }, { status: 404 });
  }

  if (!event.password_hash) {
    await setAlbumUnlocked(event.id);
    return NextResponse.json({ ok: true });
  }

  if (typeof password !== "string" || !verifyPassword(password, event.password_hash)) {
    return NextResponse.json({ error: "Incorrect gallery password." }, { status: 401 });
  }

  await setAlbumUnlocked(event.id);
  return NextResponse.json({ ok: true });
}
