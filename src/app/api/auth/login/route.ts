import { NextRequest, NextResponse } from "next/server";
import { createAdminSession, getAdminCredentials, isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    const creds = getAdminCredentials();

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      email.trim().toLowerCase() !== creds.email.toLowerCase() ||
      password !== creds.password
    ) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await createAdminSession(creds.email);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
