import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { getDb, slugify } from "./db";

interface SampleTheme {
  bg1: string;
  bg2: string;
  accent: string;
  glow: string;
  label: string;
  sublabel: string;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function generateSampleJpeg(
  absPath: string,
  width: number,
  height: number,
  theme: SampleTheme,
  variant: number
) {
  const safeLabel = escapeXml(theme.label);
  const safeSublabel = escapeXml(theme.sublabel);
  const cx1 = 200 + ((variant * 197) % (width - 400));
  const cy1 = 150 + ((variant * 131) % (height - 300));
  const cx2 = width - cx1;
  const cy2 = height - cy1;

  const svg = `
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${theme.bg1}" />
          <stop offset="100%" stop-color="${theme.bg2}" />
        </linearGradient>
        <radialGradient id="g1" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${theme.glow}" stop-opacity="0.55" />
          <stop offset="100%" stop-color="${theme.glow}" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="g2" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.38" />
          <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bg)" />
      <circle cx="${cx1}" cy="${cy1}" r="${Math.round(width * 0.34)}" fill="url(#g1)" />
      <circle cx="${cx2}" cy="${cy2}" r="${Math.round(width * 0.28)}" fill="url(#g2)" />
      <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.45)}" r="${120 + (variant % 4) * 35}" fill="none" stroke="${theme.accent}" stroke-opacity="0.24" stroke-width="1.5" />
      <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.45)}" r="${70 + (variant % 3) * 20}" fill="none" stroke="#FAF8F5" stroke-opacity="0.16" stroke-width="1" />
      <rect x="44" y="44" width="${width - 88}" height="${height - 88}" fill="none" stroke="#FAF8F5" stroke-opacity="0.14" stroke-width="1" />
      <text x="${Math.round(width / 2)}" y="${Math.round(height * 0.46)}" font-family="Georgia, serif" font-size="${Math.round(width * 0.032)}" fill="#FAF8F5" fill-opacity="0.92" text-anchor="middle" letter-spacing="3">${safeLabel}</text>
      <text x="${Math.round(width / 2)}" y="${Math.round(height * 0.52)}" font-family="Arial, sans-serif" font-size="${Math.round(width * 0.015)}" fill="${theme.accent}" fill-opacity="0.9" text-anchor="middle" letter-spacing="4">${safeSublabel}</text>
    </svg>
  `;

  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await sharp(Buffer.from(svg)).jpeg({ quality: 86 }).toFile(absPath);
}

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed().catch((err) => {
    seedPromise = null;
    console.error("Seed error:", err);
  });
  return seedPromise;
}

async function runSeed() {
  const db = getDb();
  const countRow = db.prepare("SELECT COUNT(*) as count FROM schools").get() as { count: number };
  if (countRow.count > 0) return;

  const samplesDir = path.join(process.cwd(), "public", "samples");

  // Generate hero & about studio images
  await generateSampleJpeg(path.join(samplesDir, "hero-studio.jpg"), 1800, 1100, {
    bg1: "#12100E",
    bg2: "#241E18",
    accent: "#C9A45C",
    glow: "#8C6830",
    label: "CAPTURING MOMENTS",
    sublabel: "SCHOOLS • ANNUAL DAYS • CELEBRATIONS",
  }, 1);

  await generateSampleJpeg(path.join(samplesDir, "about-studio.jpg"), 1200, 1400, {
    bg1: "#1A1816",
    bg2: "#2E2821",
    accent: "#D4B475",
    glow: "#9A7B45",
    label: "CRAFTED WITH CARE",
    sublabel: "12+ YEARS OF EDITORIAL EXCELLENCE",
  }, 2);

  // Insert realistic schools
  const schoolsData = [
    { name: "St. Xavier's Heritage Academy", city: "Bengaluru", contact_person: "Dr. Meera Nair" },
    { name: "Oakridge International School", city: "Hyderabad", contact_person: "Mr. Arjun Verma" },
    { name: "Greenwood High School", city: "Bengaluru", contact_person: "Mrs. Kavita Rao" },
  ];

  const insertSchool = db.prepare(
    "INSERT INTO schools (name, slug, city, contact_person) VALUES (?, ?, ?, ?)"
  );

  const schoolIds: number[] = [];
  for (const s of schoolsData) {
    const res = insertSchool.run(s.name, slugify(s.name), s.city, s.contact_person);
    schoolIds.push(Number(res.lastInsertRowid));
  }

  // Insert realistic events
  const eventsData = [
    {
      school_id: schoolIds[0],
      title: "Annual Day 2026",
      share_code: "st-xaviers-annual-day-2026",
      event_date: "December 2026",
      academic_year: "2026-27",
      category: "Annual Day Functions",
      description:
        "A magical evening of classical dance, theatre, choir performances, and student awards at the Grand Auditorium.",
      theme: {
        bg1: "#181311",
        bg2: "#33251B",
        accent: "#D8B46A",
        glow: "#A37231",
        label: "ANNUAL DAY 2026",
        sublabel: "ST. XAVIER'S HERITAGE ACADEMY",
      },
      photoCount: 6,
    },
    {
      school_id: schoolIds[1],
      title: "Class of 2026 Graduation Ceremony",
      share_code: "oakridge-graduation-2026",
      event_date: "November 2026",
      academic_year: "2026-27",
      category: "Graduation Ceremonies",
      description:
        "Honoring the graduating seniors with cap-and-gown portraits, valedictorian speeches, and proud family moments.",
      theme: {
        bg1: "#11161D",
        bg2: "#1F2937",
        accent: "#C9A45C",
        glow: "#5B6F8A",
        label: "GRADUATION 2026",
        sublabel: "OAKRIDGE INTERNATIONAL SCHOOL",
      },
      photoCount: 5,
    },
    {
      school_id: schoolIds[2],
      title: "Inter-School Cultural Fest",
      share_code: "greenwood-cultural-fest-2026",
      event_date: "October 2026",
      academic_year: "2026-27",
      category: "Cultural Events",
      description:
        "Vibrant stage performances, folk music, art exhibitions, and celebration of heritage across 14 participating schools.",
      theme: {
        bg1: "#1E1418",
        bg2: "#3B2229",
        accent: "#E0B973",
        glow: "#9E4B5A",
        label: "CULTURAL FEST",
        sublabel: "GREENWOOD HIGH SCHOOL",
      },
      photoCount: 5,
    },
    {
      school_id: schoolIds[0],
      title: "Founders Day & Group Portraits",
      share_code: "st-xaviers-founders-2025",
      event_date: "January 2026",
      academic_year: "2025-26",
      category: "Group Photography",
      description:
        "Timeless class portraits, faculty group photographs, and campus heritage commemorations.",
      theme: {
        bg1: "#141814",
        bg2: "#252E24",
        accent: "#C9A45C",
        glow: "#5E7358",
        label: "FOUNDERS DAY",
        sublabel: "ST. XAVIER'S HERITAGE ACADEMY",
      },
      photoCount: 4,
    },
  ];

  const insertEvent = db.prepare(`
    INSERT INTO events (
      school_id, title, slug, share_code, event_date, academic_year,
      category, description, cover_image_url, is_public, allow_downloads, watermark_enabled, view_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 0, ?)
  `);

  const insertPhoto = db.prepare(`
    INSERT INTO photos (
      event_id, filename, original_name, url, thumb_url, width, height, size_bytes, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (let eIdx = 0; eIdx < eventsData.length; eIdx++) {
    const ev = eventsData[eIdx];
    const coverRel = `/samples/event-${eIdx + 1}-cover.jpg`;
    await generateSampleJpeg(path.join(process.cwd(), "public", coverRel), 1400, 960, ev.theme, eIdx + 10);

    const res = insertEvent.run(
      ev.school_id,
      ev.title,
      slugify(ev.title),
      ev.share_code,
      ev.event_date,
      ev.academic_year,
      ev.category,
      ev.description,
      coverRel,
      24 + eIdx * 17
    );
    const eventId = Number(res.lastInsertRowid);

    for (let p = 1; p <= ev.photoCount; p++) {
      const isPortrait = p % 3 === 0;
      const w = isPortrait ? 1000 : 1500;
      const h = isPortrait ? 1300 : 1000;
      const filename = `event-${eIdx + 1}-photo-${p}.jpg`;
      const thumbName = `event-${eIdx + 1}-photo-${p}-thumb.jpg`;
      const url = `/samples/${filename}`;
      const thumbUrl = `/samples/${thumbName}`;

      const photoTheme = {
        ...ev.theme,
        sublabel: `${ev.title.toUpperCase()} • FRAME 0${p}`,
      };

      await generateSampleJpeg(path.join(process.cwd(), "public", url), w, h, photoTheme, eIdx * 10 + p);
      await generateSampleJpeg(
        path.join(process.cwd(), "public", thumbUrl),
        Math.round(w * 0.45),
        Math.round(h * 0.45),
        photoTheme,
        eIdx * 10 + p
      );

      const stat = await fs.stat(path.join(process.cwd(), "public", url));
      insertPhoto.run(eventId, filename, `${ev.share_code}-0${p}.jpg`, url, thumbUrl, w, h, stat.size, p);
    }
  }
}
