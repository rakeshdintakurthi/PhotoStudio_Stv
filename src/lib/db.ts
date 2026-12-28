import postgres from "postgres";

export interface StudioSettings {
  id: number;
  studio_name: string;
  tagline: string;
  logo_url: string | null;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  maps_embed_url: string;
  instagram_url: string;
  facebook_url: string;
  youtube_url: string;
  watermark_text: string;
}

export interface School {
  id: number;
  name: string;
  slug: string;
  city: string;
  contact_person: string;
  created_at: string;
  event_count?: number;
}

export interface EventAlbum {
  id: number;
  school_id: number;
  school_name?: string;
  school_city?: string;
  title: string;
  slug: string;
  share_code: string;
  event_date: string;
  academic_year: string;
  category: string;
  description: string;
  cover_image_url: string | null;
  is_public: number;
  allow_downloads: number;
  watermark_enabled: number;
  password_hash: string | null;
  expires_at: string | null;
  view_count: number;
  created_at: string;
  photo_count?: number;
}

export interface Photo {
  id: number;
  event_id: number;
  filename: string;
  original_name: string;
  url: string;
  thumb_url: string;
  width: number;
  height: number;
  size_bytes: number;
  sort_order: number;
  created_at: string;
}

async function query(text: string, params: unknown[]) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");

  let i = 0;
  const converted = text.replace(/'(?:[^']|'')*'|\?/g, (m) => (m === "?" ? `$${++i}` : m));
  const values = params.map((p) => (p === undefined ? null : p));

  // A new connection per query: Workers cannot share sockets between requests
  const sql = postgres(url, {
    prepare: false,
    ssl: "require",
    max: 1,
    fetch_types: false,
    connect_timeout: 10,
    // return COUNT(*) as a number, not a string
    types: { int8: { to: 20, from: [20], serialize: String, parse: Number } },
  });

  try {
    return await sql.unsafe(converted, values as never[]);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

export function getDb() {
  return {
    prepare(text: string) {
      return {
        async get(...params: unknown[]): Promise<unknown> {
          return (await query(text, params))[0];
        },
        async all(...params: unknown[]): Promise<unknown[]> {
          return [...(await query(text, params))];
        },
        async run(...params: unknown[]) {
          const isInsert = /^\s*insert/i.test(text) && !/returning/i.test(text);
          const rows = await query(isInsert ? `${text} RETURNING id` : text, params);
          return { lastInsertRowid: Number(rows[0]?.id ?? 0), changes: rows.count };
        },
      };
    },
  };
}

export function toPlain<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

export async function getStudioSettings(): Promise<StudioSettings> {
  const row = await getDb().prepare("SELECT * FROM studio_settings WHERE id = 1").get();
  if (!row) {
    return {
      id: 1,
      studio_name: "STV — Student TV",
      tagline: "Students Intellectual Power • School & Event Photography",
      logo_url: "/branding/studio-logo.png",
      phone: "+91 98765 43210",
      whatsapp: "919876543210",
      email: "hello@atelierlumiere.studio",
      address: "42 Heritage Arcade, Residency Road, Bengaluru 560025",
      maps_embed_url:
        "https://maps.google.com/maps?q=Bengaluru&t=&z=13&ie=UTF8&iwloc=&output=embed",
      instagram_url: "https://instagram.com",
      facebook_url: "https://facebook.com",
      youtube_url: "https://youtube.com",
      watermark_text: "STV Student TV",
    };
  }
  return toPlain(row as StudioSettings);
}

export function slugify(text: string): string {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
}


export function getDb() {
  return {
    prepare(text: string) {
      return {
        async get(...params: unknown[]): Promise<unknown> {
          return (await query(text, params))[0];
        },
        async all(...params: unknown[]): Promise<unknown[]> {
          return [...(await query(text, params))];
        },
        async run(...params: unknown[]) {
          const isInsert = /^\s*insert/i.test(text) && !/returning/i.test(text);
          const rows = await query(isInsert ? `${text} RETURNING id` : text, params);
          return { lastInsertRowid: Number(rows[0]?.id ?? 0), changes: rows.count };
        },
      };
    },
  };
}

export function toPlain<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

export async function getStudioSettings(): Promise<StudioSettings> {
  const row = await getDb().prepare("SELECT * FROM studio_settings WHERE id = 1").get();
  if (!row) {
    return {
      id: 1,
      studio_name: "STV — Student TV",
      tagline: "Students Intellectual Power • School & Event Photography",
      logo_url: "/branding/studio-logo.png",
      phone: "+91 98765 43210",
      whatsapp: "919876543210",
      email: "hello@atelierlumiere.studio",
      address: "42 Heritage Arcade, Residency Road, Bengaluru 560025",
      maps_embed_url:
        "https://maps.google.com/maps?q=Bengaluru&t=&z=13&ie=UTF8&iwloc=&output=embed",
      instagram_url: "https://instagram.com",
      facebook_url: "https://facebook.com",
      youtube_url: "https://youtube.com",
      watermark_text: "STV Student TV",
    };
  }
  return toPlain(row as StudioSettings);
}

export function slugify(text: string): string {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
}