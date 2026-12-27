import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const PUBLIC_DIR = path.join(process.cwd(), "public");

export interface ProcessedImageResult {
  filename: string;
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export async function saveEventPhoto(
  eventId: number,
  buffer: Buffer,
  originalName: string
): Promise<ProcessedImageResult> {
  const relDir = path.posix.join("/uploads/events", String(eventId));
  const absDir = path.join(PUBLIC_DIR, "uploads", "events", String(eventId));
  await fs.mkdir(absDir, { recursive: true });

  const id = crypto.randomBytes(6).toString("hex");
  const safeBase = path
    .parse(originalName)
    .name.toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .slice(0, 32) || "photo";

  const filename = `${safeBase}-${id}.jpg`;
  const thumbFilename = `${safeBase}-${id}-thumb.jpg`;

  const mainPipeline = sharp(buffer)
    .rotate()
    .resize({ width: 2200, height: 2200, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 84, progressive: true });

  const mainInfo = await mainPipeline.toFile(path.join(absDir, filename));

  await sharp(buffer)
    .rotate()
    .resize({ width: 680, height: 680, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 78, progressive: true })
    .toFile(path.join(absDir, thumbFilename));

  return {
    filename,
    url: `${relDir}/${filename}`,
    thumbUrl: `${relDir}/${thumbFilename}`,
    width: mainInfo.width,
    height: mainInfo.height,
    sizeBytes: mainInfo.size,
  };
}

export async function saveCoverOrBrandingImage(
  folder: "covers" | "branding",
  buffer: Buffer,
  originalName: string
): Promise<string> {
  const absDir = path.join(PUBLIC_DIR, "uploads", folder);
  await fs.mkdir(absDir, { recursive: true });

  const ext = path.extname(originalName).toLowerCase();
  const id = crypto.randomBytes(6).toString("hex");

  // Preserve SVG or PNG transparency for studio logos
  if (folder === "branding" && (ext === ".svg" || ext === ".png" || ext === ".webp")) {
    const filename = `logo-${id}${ext}`;
    await fs.writeFile(path.join(absDir, filename), buffer);
    return `/uploads/${folder}/${filename}`;
  }

  const filename = `${folder}-${id}.jpg`;
  await sharp(buffer)
    .rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 85, progressive: true })
    .toFile(path.join(absDir, filename));

  return `/uploads/${folder}/${filename}`;
}

export async function deletePublicFile(publicUrl: string | null | undefined) {
  if (!publicUrl || !publicUrl.startsWith("/uploads/")) return;
  const absPath = path.join(PUBLIC_DIR, publicUrl.replace(/^\//, ""));
  try {
    await fs.unlink(absPath);
  } catch {
    // Ignore missing files
  }
}

export async function applyWatermark(
  publicUrl: string,
  watermarkText: string
): Promise<Buffer> {
  const absPath = path.join(PUBLIC_DIR, publicUrl.replace(/^\//, ""));
  const imageBuffer = await fs.readFile(absPath);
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
    .jpeg({ quality: 88 })
    .toBuffer();
}
