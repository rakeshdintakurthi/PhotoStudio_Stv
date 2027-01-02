import { NextRequest, NextResponse } from "next/server";
import { DeleteObjectCommand, DeleteObjectsCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { isAdminAuthenticated } from "@/lib/auth";
import { getR2Client, getR2Config } from "@/lib/r2";
import { deleteR2PhotoMeta } from "@/lib/r2-meta";

export async function GET(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawVis = req.nextUrl.searchParams.get("visibility");
  const prefix =
    rawVis === "private"
      ? "private-gallery/"
      : rawVis === "scrolling"
        ? "scrolling/"
        : "gallery/";

  try {
    const { bucket, publicUrl } = getR2Config();
    if (!publicUrl) {
      return NextResponse.json({ error: "R2_PUBLIC_URL is not configured." }, { status: 500 });
    }

    const r2 = getR2Client();
    const res = await r2.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        MaxKeys: 100,
      })
    );

    const images = (res.Contents ?? [])
      .filter(
        (obj) =>
          Boolean(obj.Key) &&
          !obj.Key!.endsWith("/") &&
          !obj.Key!.endsWith(".passcode.json")
      )
      .map((obj) => ({
        key: obj.Key!,
        url: `${publicUrl}/${obj.Key}`,
      }));

    return NextResponse.json({ images });
  } catch (err) {
    console.error("R2 list error:", err);
    return NextResponse.json({ error: "Failed to list R2 photos." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { key?: string; keys?: string[] };
  const rawKeys = Array.isArray(body.keys)
    ? body.keys
    : typeof body.key === "string"
      ? [body.key]
      : [];

  const keys = rawKeys
    .map((k) => (typeof k === "string" ? k.trim() : ""))
    .filter(
      (k) =>
        (k.startsWith("gallery/") ||
          k.startsWith("private-gallery/") ||
          k.startsWith("scrolling/")) &&
        !k.endsWith("/") &&
        !k.endsWith(".passcode.json")
    );

  if (keys.length === 0) {
    return NextResponse.json({ error: "No valid photo keys provided." }, { status: 400 });
  }

  try {
    const { bucket } = getR2Config();
    const r2 = getR2Client();
    if (keys.length === 1) {
      await r2.send(new DeleteObjectCommand({ Bucket: bucket, Key: keys[0] }));
    } else {
      await r2.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: keys.map((Key) => ({ Key })) },
        })
      );
    }
    await deleteR2PhotoMeta(keys);
    return NextResponse.json({ ok: true, deleted: keys.length });
  } catch (err) {
    console.error("R2 delete error:", err);
    return NextResponse.json({ error: "Failed to delete photo(s)." }, { status: 500 });
  }
}
