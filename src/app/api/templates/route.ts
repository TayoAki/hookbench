import { z } from "zod";
import { readBoard } from "@/lib/board";
import { sql } from "@/lib/db";
import { lookUp, readLink, Scraper } from "@/lib/scrape";
import { makeTemplate, sourceOf, type Source, type Template } from "@/lib/template";
import { json, Trouble } from "@/lib/trouble";
import { spend } from "@/lib/usage";
import { signedIn } from "@/lib/user";

export const maxDuration = 120;

export const GET = signedIn(async (me) => json((await sql<{ data: Template }>("select data from template where user_id = $1 order by created_at desc limit 300", [me.id])).map((r) => r.data)));

const Ask = z.union([z.object({ board: z.string().max(40), video: z.string().max(40) }), z.object({ link: z.string().trim().min(8).max(600) })]);

export const POST = signedIn(async (me, req) => {
  const { data } = Ask.safeParse(await req.json().catch(() => null));
  if (!data) throw new Trouble("Paste a link first.");
  let src: Source | undefined;
  if ("board" in data) {
    const b = await readBoard(me.id, data.board), v = [...b.vids, ...(b.pool ?? [])].find((x) => x.id === data.video);
    if (!v?.url) throw new Trouble("That video isn't on this board any more.", 404);
    src = sourceOf({ ...v, ...readLink(v.url) });
  } else readLink(data.link); // refuses bad links before anything is spent
  const use = await spend(me.id, "write"), sc = new Scraper(req.signal);
  try {
    if (!src) { const f = await lookUp(sc, (data as { link: string }).link); src = sourceOf({ ...f, title: f.text.replace(/#[^\s#]+/g, "").trim().slice(0, 120) || `A video by ${f.who}` }); }
    const t = await makeTemplate(me.id, src, sc, req.signal);
    await use.credits(sc.credits);
    return json(t);
  } catch (e) { await use.refund(); throw e; }
});
