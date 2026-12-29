import fs from "node:fs";
import path from "node:path";

let loaded = false;

export function ensureRuntimeEnv() {
  if (loaded) return;
  loaded = true;

  if (process.env.DATABASE_URL) return;

  const candidates = [
    path.join(process.cwd(), ".next", ".env.runtime"),
    path.join(process.cwd(), ".env.production"),
  ];

  for (const filePath of candidates) {
    try {
      if (!fs.existsSync(/*turbopackIgnore: true*/ filePath)) continue;
      const content = fs.readFileSync(/*turbopackIgnore: true*/ filePath, "utf8");
      for (const line of content.split(/\r?\n/)) {
        const match = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
        if (match && !process.env[match[1]]) {
          process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
        }
      }
      break;
    } catch {
      // Ignore on edge/Workers runtimes without fs
    }
  }
}
