import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL, { prepare: false, ssl: "require" });
console.log(await sql`select table_name from information_schema.tables where table_schema = 'public'`);
await sql.end();
