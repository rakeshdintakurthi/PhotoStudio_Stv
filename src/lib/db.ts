import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "studio.db");

let dbInstance: DatabaseSync | null = null;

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

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS studio_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      studio_name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      logo_url TEXT,
      phone TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      email TEXT NOT NULL,
      address TEXT NOT NULL,
      maps_embed_url TEXT NOT NULL,
      instagram_url TEXT NOT NULL,
      facebook_url TEXT NOT NULL,
      youtube_url TEXT NOT NULL,
      watermark_text TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS schools (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      city TEXT NOT NULL DEFAULT '',
      contact_person TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      school_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      slug TEXT NOT NULL,
      share_code TEXT NOT NULL UNIQUE,
      event_date TEXT NOT NULL,
      academic_year TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Annual Day Functions',
      description TEXT NOT NULL DEFAULT '',
      cover_image_url TEXT,
      is_public INTEGER NOT NULL DEFAULT 1,
      allow_downloads INTEGER NOT NULL DEFAULT 1,
      watermark_enabled INTEGER NOT NULL DEFAULT 0,
      password_hash TEXT,
      expires_at TEXT,
      view_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      url TEXT NOT NULL,
      thumb_url TEXT NOT NULL,
      width INTEGER NOT NULL DEFAULT 1600,
      height INTEGER NOT NULL DEFAULT 1067,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );
  `);

  const existing = db.prepare("SELECT id FROM studio_settings WHERE id = 1").get();
  if (!existing) {
    db.prepare(`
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
        'Atelier Lumière Studio'
      )
    `).run();
  }
}

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    dbInstance = new DatabaseSync(DB_PATH);
    initSchema(dbInstance);
  }
  return dbInstance;
}

export function toPlain<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

export function getStudioSettings(): StudioSettings {
  const db = getDb();
  return toPlain(
    db.prepare("SELECT * FROM studio_settings WHERE id = 1").get() as unknown as StudioSettings
  );
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}
