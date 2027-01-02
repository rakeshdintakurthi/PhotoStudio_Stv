import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { isAdminAuthenticated } from "@/lib/auth";
import { getR2Client, getR2Config } from "@/lib/r2";
import { getAuthFailureLimiter, getClientIp } from "@/lib/ratelimit";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const authFailLimiter = getAuthFailureLimiter();

  // Block requests if IP has already exceeded 5 failed auth attempts in 10 minutes
  if (authFailLimiter) {
    const { remaining, reset } = await authFailLimiter.getRemaining(ip);
    if (remaining <= 0) {
      return NextResponse.json(
        { error: "Too many failed authentication attempts. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.max(1, Math.ceil((reset - Date.now()) / 1000))) },
        }
      );
    }
  }

  // Project has admin authentication: require admin session (no UPLOAD_PASSWORD needed)
  const authed = await isAdminAuthenticated();
  if (!authed) {
    if (authFailLimiter) {
      const result = await authFailLimiter.limit(ip);
      if (!result.success) {
        return NextResponse.json(
          { error: "Too many failed authentication attempts. Please try again later." },
          { status: 429 }
        );
      }
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const contentType = typeof body.contentType === "string" ? body.contentType.toLowerCase().trim() : "";
    const visibility =
      body.visibility === "private"
        ? "private"
        : body.visibility === "scrolling"
          ? "scrolling"
          : "public";
    const ext = ALLOWED_MIME_TYPES[contentType];
    if (!ext) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, WebP, and GIF images are allowed." },
        { status: 400 }
      );
    }

    const { bucket, publicUrl } = getR2Config();
    const r2 = getR2Client();
    const reverseTs = 1e13 - Date.now();
    const prefix =
      visibility === "private"
        ? "private-gallery"
        : visibility === "scrolling"
          ? "scrolling"
          : "gallery";
    const key = `${prefix}/${reverseTs}-${crypto.randomUUID()}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    });

    const url = await getSignedUrl(r2, command, { expiresIn: 300 });

    return NextResponse.json({
      url,
      key,
      publicUrl: publicUrl ? `${publicUrl}/${key}` : undefined,
    });
  } catch (err) {
    console.error("R2 presign error:", err);
    return NextResponse.json({ error: "Failed to generate upload URL." }, { status: 500 });
  }
}
