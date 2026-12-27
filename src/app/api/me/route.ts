import { z } from "zod";
import { style } from "@/lib/board";
import { sql } from "@/lib/db";
import { json, Trouble } from "@/lib/trouble";
import { used } from "@/lib/usage";
import { isOwner, signedIn } from "@/lib/user";

const NEEDED = ["ANTHROPIC_API_KEY", "SCRAPECREATORS_API_KEY"];

export const GET = signedIn(async (me) => {
  const [look, use, owner] = await Promise.all([style(me.id), used(me.id), isOwner(me.id)]);
  return json({ email: me.email, style: look, used: use, missing: owner ? NEEDED.filter((k) => !process.env[k]) : [] });
});

export const PUT = signedIn(async (me, req) => {
  const { data } = z.object({ style: z.string().trim().max(600) }).safeParse(await req.json().catch(() => null));
  if (!data) throw new Trouble("Keep your editing style under 600 characters.");
  await sql("insert into preference (user_id, style) values ($1, $2) on conflict (user_id) do update set style = $2", [me.id, data.style]);
  return json({ ok: true });
});
