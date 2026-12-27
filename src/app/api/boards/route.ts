import { score, type Board } from "@/lib/board";
import { sql } from "@/lib/db";
import { json } from "@/lib/trouble";
import { signedIn } from "@/lib/user";

// The list carries a summary of every search, and the whole board for the six newest, which the start screen draws.
export const GET = signedIn(async (me) => {
  const rows = await sql<{ id: string; data: Board; at_ms: string }>("select id, data, extract(epoch from created_at) * 1000 as at_ms from board where user_id = $1 order by created_at desc limit 300", [me.id]);
  return json(rows.map(({ id, data, at_ms }, i) => {
    const all = [...data.vids, ...(data.pool ?? [])];
    return { id, topic: data.topic, at: Math.round(Number(at_ms)), n: all.length, best: Math.max(0, ...all.map((v) => score(v) ?? 0)), ideas: data.plan.length, kept: data.plan.filter((p) => p.keep).length, board: i < 6 ? data : undefined };
  }));
});
