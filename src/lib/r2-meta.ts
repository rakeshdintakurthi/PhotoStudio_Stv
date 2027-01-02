import { getDb } from "./db";

async function ensureR2MetaTable() {
  const db = getDb();
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS r2_photo_meta (
        object_key TEXT PRIMARY KEY,
        event_name TEXT NOT NULL DEFAULT '',
        event_date TEXT NOT NULL DEFAULT '',
        visibility TEXT NOT NULL DEFAULT 'public',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `)
    .run();
}

export async function saveR2PhotoMeta(
  objectKey: string,
  eventName: string,
  eventDate: string,
  visibility: "public" | "private" | "scrolling"
) {
  try {
    await ensureR2MetaTable();
    const db = getDb();
    await db
      .prepare(`
        INSERT INTO r2_photo_meta (object_key, event_name, event_date, visibility)
        VALUES (?, ?, ?, ?)
        ON CONFLICT (object_key)
        DO UPDATE SET
          event_name = EXCLUDED.event_name,
          event_date = EXCLUDED.event_date,
          visibility = EXCLUDED.visibility
      `)
      .run(objectKey, eventName, eventDate, visibility);
  } catch (err) {
    console.error("saveR2PhotoMeta error:", err);
  }
}

export async function getR2PhotoMetaMap(
  keys: string[]
): Promise<Record<string, { eventName: string; eventDate: string }>> {
  if (keys.length === 0) return {};
  try {
    await ensureR2MetaTable();
    const db = getDb();
    const placeholders = keys.map(() => "?").join(", ");
    const rows = (await db
      .prepare(
        `SELECT object_key, event_name, event_date FROM r2_photo_meta WHERE object_key IN (${placeholders})`
      )
      .all(...keys)) as { object_key: string; event_name: string; event_date: string }[];

    const map: Record<string, { eventName: string; eventDate: string }> = {};
    for (const r of rows) {
      map[r.object_key] = { eventName: r.event_name || "", eventDate: r.event_date || "" };
    }
    return map;
  } catch (err) {
    console.error("getR2PhotoMetaMap error:", err);
    return {};
  }
}

export async function deleteR2PhotoMeta(keys: string[]) {
  if (keys.length === 0) return;
  try {
    await ensureR2MetaTable();
    const db = getDb();
    const placeholders = keys.map(() => "?").join(", ");
    await db.prepare(`DELETE FROM r2_photo_meta WHERE object_key IN (${placeholders})`).run(...keys);
  } catch (err) {
    console.error("deleteR2PhotoMeta error:", err);
  }
}
