import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { getDb } from "@/lib/db";

async function getBaseUrl(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }
  await connection();
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = await getBaseUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/gallery`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/galleries`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];

  try {
    const db = getDb();
    const events = (await db
      .prepare(`
        SELECT share_code, created_at
        FROM events
        WHERE is_public = 1
          AND (expires_at IS NULL OR expires_at = '' OR CAST(expires_at AS date) >= CURRENT_DATE)
        ORDER BY created_at DESC, id DESC
      `)
      .all()) as { share_code: string; created_at?: string }[];

    const eventEntries: MetadataRoute.Sitemap = events.map((ev) => ({
      url: `${baseUrl}/gallery/${ev.share_code}`,
      lastModified: ev.created_at ? new Date(ev.created_at) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticEntries, ...eventEntries];
  } catch {
    return staticEntries;
  }
}
