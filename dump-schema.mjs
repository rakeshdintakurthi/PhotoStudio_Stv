import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync("data/studio.db", { readOnly: true });
const rows = db.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL").all();

console.log(rows.map((r) => r.sql + ";").join("\n\n"));
