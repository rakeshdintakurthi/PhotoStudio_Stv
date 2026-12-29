import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getAdminCredentials, setPrivateGalleryUnlocked, verifyPassword } from "@/lib/auth";
import { getR2Client, getR2Config } from "@/lib/r2";
import { getAuthFailureLimiter, getClientIp } from "@/lib/ratelimit";
import { ensureRuntimeEnv } from "@/lib/runtime-env";

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function getStoredPrivateHash(): Promise<string | null> {
  try {
    const { bucket } = getR2Config();
    const r2 = getR2Client();
    const res = await r2.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: "private-gallery/.passcode.json",
      })
    );
    const text = await res.Body?.transformToString();
    if (!text) return null;
    const parsed = JSON.parse(text) as { hash?: string };
    return typeof parsed.hash === "string" ? parsed.hash : null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const authFailLimiter = getAuthFailureLimiter();

  if (authFailLimiter) {
    const { remaining, reset } = await authFailLimiter.getRemaining(ip);
    if (remaining <= 0) {
      return NextResponse.json(
        { error: "Too many failed attempts. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.max(1, Math.ceil((reset - Date.now()) / 1000))) },
        }
      );
    }
  }

  ensureRuntimeEnv();
  const body = (await req.json().catch(() => ({}))) as { password?: string };
  const password = typeof body.password === "string" ? body.password : "";

  const storedHash = await getStoredPrivateHash();
  let isValid = false;

  if (storedHash) {
    isValid = Boolean(password) && verifyPassword(password, storedHash);
  } else {
    const expected =
      process.env.PRIVATE_GALLERY_PASSWORD ||
      process.env.UPLOAD_PASSWORD ||
      getAdminCredentials().password;
    isValid = Boolean(password) && timingSafeEqualStr(password, expected);
  }

  if (!isValid) {
    if (authFailLimiter) {
      await authFailLimiter.limit(ip);
    }
    return NextResponse.json({ error: "Invalid passcode." }, { status: 401 });
  }

  await setPrivateGalleryUnlocked();
  return NextResponse.json({ ok: true });
}
