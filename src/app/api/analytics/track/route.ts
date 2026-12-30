import { NextResponse } from "next/server";
import { incrementMetric } from "@/lib/analytics";

export async function POST() {
  await incrementMetric("page_views", 1);
  return NextResponse.json({ ok: true });
}
