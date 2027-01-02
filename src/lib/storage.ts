import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ensureRuntimeEnv } from "./runtime-env";

const BUCKET = "photos";

let supabaseAdmin: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient {
  ensureRuntimeEnv();
  if (supabaseAdmin) return supabaseAdmin;
  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set");
  }
  supabaseAdmin = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return supabaseAdmin;
}

export interface ProcessedImageResult {
  filename: string;
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export function getPublicUrlForPath(storagePath: string): string {
  const { data } = getSupabaseAdmin().storage.from(BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}

export function extractStoragePath(publicUrl: string | null | undefined): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length).split("?")[0]);
}

export async function createSignedUploadUrl(
  folder: "tmp-photos" | "tmp-covers" | "tmp-branding",
  originalName: string
): Promise<{ signedUrl: string; token: string; path: string }> {
  const ext = path.extname(originalName).toLowerCase() || ".jpg";
  const id = crypto.randomBytes(8).toString("hex");
  const safeBase =
    path
      .parse(originalName)
      .name.toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .slice(0, 32) || "upload";
  const storagePath = `${folder}/${safeBase}-${id}${ext}`;

  const { data, error } = await getSupabaseAdmin()
    .storage.from(BUCKET)
    .createSignedUploadUrl(storagePath);

  if (error || !data) {
    throw new Error(error?.message || "Failed to create signed upload URL");
  }

  return {
    signedUrl: data.signedUrl,
    token: data.token,
    path: data.path,
  };
}

async function downloadFromBucket(storagePath: string): Promise<Buffer> {
  const { data, error } = await getSupabaseAdmin().storage.from(BUCKET).download(storagePath);
  if (error || !data) {
    throw new Error(error?.message || `Failed to download ${storagePath} from storage`);
  }
  return Buffer.from(await data.arrayBuffer());
}

async function uploadToBucket(
  storagePath: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const { error } = await getSupabaseAdmin()
    .storage.from(BUCKET)
    .upload(storagePath, buffer, { contentType, upsert: true });

  if (error) {
    throw new Error(error.message);
  }
  return getPublicUrlForPath(storagePath);
}

async function removeFromBucket(storagePath: string) {
  await getSupabaseAdmin().storage.from(BUCKET).remove([storagePath]);
}

export async function fetchImageBuffer(publicUrl: string): Promise<Buffer> {
  const storagePath = extractStoragePath(publicUrl);
  if (storagePath) {
    return downloadFromBucket(storagePath);
  }
  if (publicUrl.startsWith("/")) {
    const absPath = path.join(process.cwd(), "public", publicUrl.replace(/^\//, ""));
    return fs.readFile(absPath);
  }
  const res = await fetch(publicUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch image (${res.status})`);
  }
  return Buffer.from(await res.arrayBuffer());
}

export async function processUploadedEventPhoto(
  eventId: number,
  rawStoragePath: string,
  originalName: string
): Promise<ProcessedImageResult> {
  const buffer = await downloadFromBucket(rawStoragePath);

  const id = crypto.randomBytes(6).toString("hex");
  const safeBase =
    path
      .parse(originalName)
      .name.toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .slice(0, 32) || "photo";

  const ext = path.extname(originalName).toLowerCase() || ".jpg";
  const contentType =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : ext === ".gif"
          ? "image/gif"
          : "image/jpeg";

  const filename = `${safeBase}-${id}${ext}`;
  const thumbFilename = `${safeBase}-${id}-thumb.jpg`;

  const [metadata, thumbBuffer] = await Promise.all([
    sharp(buffer).metadata(),
    sharp(buffer)
      .rotate()
      .resize({ width: 680, height: 680, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 78, progressive: true })
      .toBuffer(),
  ]);

  const swapDimensions =
    typeof metadata.orientation === "number" && metadata.orientation >= 5 && metadata.orientation <= 8;
  const width = (swapDimensions ? metadata.height : metadata.width) || 0;
  const height = (swapDimensions ? metadata.width : metadata.height) || 0;

  const [url, thumbUrl] = await Promise.all([
    uploadToBucket(`events/${eventId}/${filename}`, buffer, contentType),
    uploadToBucket(`events/${eventId}/${thumbFilename}`, thumbBuffer, "image/jpeg"),
  ]);

  void removeFromBucket(rawStoragePath).catch(() => {});

  return {
    filename,
    url,
    thumbUrl,
    width,
    height,
    sizeBytes: buffer.length,
  };
}

export async function processUploadedCoverOrBranding(
  folder: "covers" | "branding",
  rawStoragePath: string,
  originalName: string
): Promise<string> {
  const buffer = await downloadFromBucket(rawStoragePath);
  const ext = path.extname(originalName).toLowerCase();
  const id = crypto.randomBytes(6).toString("hex");

  let publicUrl: string;
  if (folder === "branding" && (ext === ".svg" || ext === ".png" || ext === ".webp")) {
    const contentType =
      ext === ".svg" ? "image/svg+xml" : ext === ".png" ? "image/png" : "image/webp";
    publicUrl = await uploadToBucket(`${folder}/logo-${id}${ext}`, buffer, contentType);
  } else {
    const processed = await sharp(buffer)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85, progressive: true })
      .toBuffer();
    publicUrl = await uploadToBucket(`${folder}/${folder}-${id}.jpg`, processed, "image/jpeg");
  }

  await removeFromBucket(rawStoragePath).catch(() => {});
  return publicUrl;
}

export async function deletePublicFile(publicUrl: string | null | undefined) {
  const storagePath = extractStoragePath(publicUrl);
  if (!storagePath) return;
  try {
    await removeFromBucket(storagePath);
  } catch {
    // Ignore missing files
  }
}

export async function applyWatermark(
  publicUrl: string,
  watermarkText: string
): Promise<Buffer> {
  const imageBuffer = await fetchImageBuffer(publicUrl);
  const metadata = await sharp(imageBuffer).metadata();
  const width = metadata.width || 1200;
  const height = metadata.height || 800;

  const fontSize = Math.max(20, Math.round(width * 0.025));
  const safeText = watermarkText.replace(/[<>&"']/g, "");
  const svgOverlay = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect x="${width - safeText.length * fontSize * 0.68 - 44}" y="${height - fontSize * 2.2}" width="${safeText.length * fontSize * 0.68 + 24}" height="${fontSize * 1.6}" rx="6" fill="rgba(17,17,17,0.45)" />
      <text x="${width - 32}" y="${height - fontSize * 1.1}" font-family="Georgia, serif" font-size="${fontSize}" fill="rgba(255,255,255,0.9)" text-anchor="end" letter-spacing="1.5">${safeText}</text>
    </svg>
  `;

  return sharp(imageBuffer)
    .composite([{ input: Buffer.from(svgOverlay), top: 0, left: 0 }])
    .jpeg({ quality: 96 })
    .toBuffer();
}
