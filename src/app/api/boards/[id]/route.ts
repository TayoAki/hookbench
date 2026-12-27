import { Board, readBoard } from "@/lib/board";
import { sql } from "@/lib/db";
import { json, Trouble } from "@/lib/trouble";
import { signedIn } from "@/lib/user";

type P = { id: string };

export const GET = signedIn<P>(async (me, _, { id }) => json(await readBoard(me.id, id)));

export const PUT = signedIn<P>(async (me, req, { id }) => {
  const body = await req.text();
  if (body.length > 600_000) throw new Trouble("That board is too big to save.", 413);
  const b = Board.safeParse(JSON.parse(body));
  if (!b.success || b.data.id !== id) throw new Trouble("That board didn't save.", 400, b.success ? "" : JSON.stringify(b.error.issues[0]));
  const [{ n }] = await sql<{ n: number }>("select count(*)::int n from board where user_id = $1 and id <> $2", [me.id, id]);
  if (n >= 300) throw new Trouble("You have 300 saved searches, which is the most we keep. Delete one to save this.", 409);
  await sql(
    `insert into board (user_id, id, topic, data, created_at) values ($1, $2, $3, $4, to_timestamp($5 / 1000.0))
     on conflict (user_id, id) do update set topic = $3, data = $4, updated_at = now()`,
    [me.id, id, b.data.topic, JSON.stringify(b.data), Math.min(b.data.at, Date.now())],
  );
  return json({ ok: true });
});

export const DELETE = signedIn<P>(async (me, _, { id }) => {
  await sql("delete from board where user_id = $1 and id = $2", [me.id, id]);
  return json({ ok: true });
});
