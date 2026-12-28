import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.join(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^DATABASE_URL=(.+)$/);
      if (match) {
        return match[1].trim().replace(/^["']|["']$/g, "");
      }
    }
  }
  throw new Error("DATABASE_URL is not set in environment or .env.local");
}

async function main() {
  const sql = postgres(loadDatabaseUrl(), {
    prepare: false,
    ssl: "require",
    max: 1,
  });

  try {
    const existing = await sql`SELECT id FROM studio_settings WHERE id = 1`;
    if (existing.length > 0) {
      console.log("studio_settings (id = 1) already exists. No changes made.");
      return;
    }

    await sql`
      INSERT INTO studio_settings (
        id, studio_name, tagline, logo_url, phone, whatsapp, email, address,
        maps_embed_url, instagram_url, facebook_url, youtube_url, watermark_text
      ) VALUES (
        1,
        'STV — Student TV',
        'Students Intellectual Power • School & Event Photography',
        '/branding/studio-logo.png',
        '+91 98765 43210',
        '919876543210',
        'hello@atelierlumiere.studio',
        '42 Heritage Arcade, Residency Road, Bengaluru 560025',
        'https://maps.google.com/maps?q=Bengaluru&t=&z=13&ie=UTF8&iwloc=&output=embed',
        'https://instagram.com',
        'https://facebook.com',
        'https://youtube.com',
        'STV Student TV'
      )
      ON CONFLICT (id) DO NOTHING
    `;
    console.log("Inserted default studio_settings (id = 1).");
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
