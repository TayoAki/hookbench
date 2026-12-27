import pg from "pg";
import { attachDatabasePool } from "@vercel/functions";

declare global {
  // Keeps one pool across hot reloads in development.
  var hookbenchPool: pg.Pool | undefined;
}

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing. Add a Postgres database in Vercel under Storage.");
  const pool = new pg.Pool({ connectionString: url, max: 5, idleTimeoutMillis: 5_000 });
  pool.on("error", (e) => console.error("database connection dropped:", e.message));
  if (process.env.VERCEL) attachDatabasePool(pool);
  return pool;
}

export const db = () => (globalThis.hookbenchPool ??= connect());

export async function sql<T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, values: unknown[] = []) {
  return (await db().query<T>(text, values)).rows;
}
