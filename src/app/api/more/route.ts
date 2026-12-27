import { z } from "zod";
import { readBoard, style } from "@/lib/board";
import { ideas } from "@/lib/research";
import { json, Trouble } from "@/lib/trouble";
import { spend } from "@/lib/usage";
import { signedIn } from "@/lib/user";

export const maxDuration = 120;

export const POST = signedIn(async (me, req) => {
  const { data } = z.object({ board: z.string().max(40) }).safeParse(await req.json().catch(() => null));
  if (!data) throw new Trouble("Open a search first.");
  const b = await readBoard(me.id, data.board);
  if (b.plan.length > 80) throw new Trouble("This board already has 80 ideas. Start a new search for more.");
  const use = await spend(me.id, "write");
  try { return json(await ideas(b, 3, await style(me.id), req.signal)); } catch (e) { await use.refund(); throw e; }
});
