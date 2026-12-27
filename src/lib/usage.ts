import { db, sql } from "./db";
import { Trouble } from "./trouble";

export type Kind = "search" | "write";
const num = (v: string | undefined, fallback: number) => (Number.isFinite(Number(v)) && v?.trim() ? Number(v) : fallback);
export const LIMIT: Record<Kind, () => number> = {
  search: () => num(process.env.SEARCHES_PER_MONTH, 30),
  write: () => num(process.env.WRITES_PER_MONTH, 300),
};
const THIS_MONTH = "created_at >= date_trunc('month', now())";

export async function used(user: string) {
  const rows = await sql<{ kind: Kind; n: number }>(`select kind, count(*)::int n from usage where user_id = $1 and ${THIS_MONTH} group by kind`, [user]);
  const n = (k: Kind) => rows.find((r) => r.kind === k)?.n ?? 0;
  return { search: { used: n("search"), limit: LIMIT.search() }, write: { used: n("write"), limit: LIMIT.write() } };
}

/** Takes one from this month's allowance, or refuses. The lock stops two tabs from sharing the last one. */
export async function spend(user: string, kind: Kind) {
  const c = await db().connect();
  try {
    await c.query("begin");
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [`${user}:${kind}`]);
    const { rows } = await c.query(`select count(*)::int n from usage where user_id = $1 and kind = $2 and ${THIS_MONTH}`, [user, kind]);
    if (rows[0].n >= LIMIT[kind]())
      throw new Trouble(kind === "search" ? `You've used all ${LIMIT.search()} searches for this month.` : "You've used all of this month's writing.", 429);
    const made = await c.query("insert into usage (user_id, kind) values ($1, $2) returning id", [user, kind]);
    await c.query("commit");
    const id = made.rows[0].id as string;
    return {
      credits: (n: number) => sql("update usage set credits = $2 where id = $1", [id, n]),
      refund: () => sql("delete from usage where id = $1", [id]),
    };
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
