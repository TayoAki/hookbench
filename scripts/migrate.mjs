// Runs each db/*.sql file once, in order. Vercel runs this before every build, so a push that adds a file updates the database.
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  // The first deploy usually comes before the database. The sign-in page then says what is left to do.
  console.log("database: skipped, because DATABASE_URL is not set yet");
  process.exit(0);
}

const db = new pg.Client({ connectionString: url });
await db.connect();
try {
  await db.query("select pg_advisory_lock(724112)"); // two deploys at once take turns
  await db.query("create table if not exists migration (name text primary key, ran_at timestamptz not null default now())");
  const ran = new Set((await db.query("select name from migration")).rows.map((r) => r.name));
  const dir = new URL("../db/", import.meta.url);
  for (const name of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    if (ran.has(name)) continue;
    await db.query("begin");
    try {
      await db.query(await readFile(new URL(name, dir), "utf8"));
      await db.query("insert into migration (name) values ($1)", [name]);
      await db.query("commit");
      console.log(`database: ran ${name}`);
    } catch (e) {
      await db.query("rollback");
      throw e;
    }
  }
  console.log("database: up to date");
} finally {
  await db.end();
}
