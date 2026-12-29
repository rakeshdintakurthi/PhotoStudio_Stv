import crypto from "node:crypto";
import { cookies } from "next/headers";
import { ensureRuntimeEnv } from "./runtime-env";

const ADMIN_COOKIE = "studio_admin_session";
const ALBUM_COOKIE_PREFIX = "studio_album_";

function getSecret(): string {
  ensureRuntimeEnv();
  return process.env.AUTH_SECRET || "atelier-lumiere-dev-secret-change-in-production";
}

export function getAdminCredentials() {
  ensureRuntimeEnv();
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be configured");
  }
  return { email, password };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken<T>(token: string | undefined): T | null {
  if (!token) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", getSecret()).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T & { exp?: number };
    if (data.exp && Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

export async function createAdminSession(email: string) {
  const token = signToken({
    role: "admin",
    email,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
    secure: process.env.FORCE_HTTPS_COOKIE === "true",
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  const payload = verifyToken<{ role: string }>(token);
  return payload?.role === "admin";
}

export async function setAlbumUnlocked(eventId: number) {
  const token = signToken({
    eventId,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });
  const cookieStore = await cookies();
  cookieStore.set(`${ALBUM_COOKIE_PREFIX}${eventId}`, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60,
  });
}

export async function isAlbumUnlocked(eventId: number): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(`${ALBUM_COOKIE_PREFIX}${eventId}`)?.value;
  const payload = verifyToken<{ eventId: number }>(token);
  return payload?.eventId === eventId;
}

const PRIVATE_GALLERY_COOKIE = "studio_private_gallery";

export async function setPrivateGalleryUnlocked() {
  const token = signToken({
    scope: "private_gallery",
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });
  const cookieStore = await cookies();
  cookieStore.set(PRIVATE_GALLERY_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60,
    secure: process.env.FORCE_HTTPS_COOKIE === "true",
  });
}

export async function isPrivateGalleryUnlocked(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PRIVATE_GALLERY_COOKIE)?.value;
  const payload = verifyToken<{ scope: string }>(token);
  return payload?.scope === "private_gallery";
}
