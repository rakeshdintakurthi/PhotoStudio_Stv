import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { saveR2PhotoMeta } from "@/lib/r2-meta";

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    key?: string;
    eventName?: string;
    eventDate?: string;
    visibility?: string;
  };

  const key = typeof body.key === "string" ? body.key.trim() : "";
  const eventName = typeof body.eventName === "string" ? body.eventName.trim() : "";
  const eventDate = typeof body.eventDate === "string" ? body.eventDate.trim() : "";
  const visibility =
    body.visibility === "private"
      ? "private"
      : body.visibility === "scrolling"
        ? "scrolling"
        : "public";

  if (
    !key.startsWith("gallery/") &&
    !key.startsWith("private-gallery/") &&
    !key.startsWith("scrolling/")
  ) {
    return NextResponse.json({ error: "Invalid key." }, { status: 400 });
  }

  await saveR2PhotoMeta(key, eventName, eventDate, visibility);
  return NextResponse.json({ ok: true });
}
