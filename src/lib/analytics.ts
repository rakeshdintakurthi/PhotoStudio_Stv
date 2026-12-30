import { getDb } from "./db";

async function ensureAnalyticsTable() {
  const db = getDb();
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS site_analytics (
        metric_key TEXT PRIMARY KEY,
        metric_value BIGINT NOT NULL DEFAULT 0
      )
    `)
    .run();
}

export async function incrementMetric(metricKey: "page_views" | "image_downloads", by = 1) {
  try {
    await ensureAnalyticsTable();
    const db = getDb();
    await db
      .prepare(`
        INSERT INTO site_analytics (metric_key, metric_value)
        VALUES (?, ?)
        ON CONFLICT (metric_key)
        DO UPDATE SET metric_value = site_analytics.metric_value + EXCLUDED.metric_value
      `)
      .run(metricKey, by);
  } catch (err) {
    console.error("Analytics increment error:", err);
  }
}

export async function getAnalyticsSummary(): Promise<{
  pageViews: number;
  imageDownloads: number;
}> {
  try {
    await ensureAnalyticsTable();
    const db = getDb();
    const rows = (await db
      .prepare("SELECT metric_key, metric_value FROM site_analytics")
      .all()) as { metric_key: string; metric_value: number }[];

    let pageViews = 0;
    let imageDownloads = 0;
    for (const row of rows) {
      if (row.metric_key === "page_views") pageViews = Number(row.metric_value || 0);
      if (row.metric_key === "image_downloads") imageDownloads = Number(row.metric_value || 0);
    }
    return { pageViews, imageDownloads };
  } catch (err) {
    console.error("Analytics fetch error:", err);
    return { pageViews: 0, imageDownloads: 0 };
  }
}
