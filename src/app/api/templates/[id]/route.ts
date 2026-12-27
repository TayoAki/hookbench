import { z } from "zod";
import { readBoard, style } from "@/lib/board";
import { sql } from "@/lib/db";
import { readTemplate, useTemplate } from "@/lib/template";
import { json, Trouble } from "@/lib/trouble";
import { spend } from "@/lib/usage";
import { signedIn } from "@/lib/user";

export const maxDuration = 120;
type P = { id: string };

/** Fills the template in for a board's topic. */
export const POST = signedIn<P>(async (me, req, { id }) => {
  const { data } = z.object({ board: z.string().max(40) }).safeParse(await req.json().catch(() => null));
  if (!data) throw new Trouble("Open one of your searches first, so the template has a topic to fill in.");
  const [t, b] = await Promise.all([readTemplate(me.id, id), readBoard(me.id, data.board)]);
  if (b.plan.length > 80) throw new Trouble("This board already has 80 ideas. Start a new search for more.");
  const use = await spend(me.id, "write");
  try { return json(await useTemplate(t, b, await style(me.id), req.signal)); } catch (e) { await use.refund(); throw e; }
});

export const DELETE = signedIn<P>(async (me, _, { id }) => {
  await sql("delete from template where user_id = $1 and id = $2", [me.id, id]);
  return json({ ok: true });
});
