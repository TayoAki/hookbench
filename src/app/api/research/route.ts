import { z } from "zod";
import { style } from "@/lib/board";
import { research } from "@/lib/research";
import { Scraper } from "@/lib/scrape";
import { stream } from "@/lib/stream";
import { Trouble } from "@/lib/trouble";
import { spend } from "@/lib/usage";
import { signedIn } from "@/lib/user";

export const maxDuration = 300;

export const POST = signedIn(async (me, req) => {
  const { data } = z.object({ topic: z.string().trim().min(2).max(120) }).safeParse(await req.json().catch(() => null));
  if (!data) throw new Trouble("Type a topic first.");
  const use = await spend(me.id, "search");
  const look = await style(me.id);
  return stream(req, me, async (send, signal) => {
    const sc = new Scraper(signal);
    let got = false;
    try {
      for await (const e of research(data.topic, look, sc, signal)) {
        send(e);
        got ||= e.t === "vids";
      }
      send({ t: "done", credits: sc.credits });
    } finally {
      // A search that never reached its videos doesn't count against the month.
      await (got ? use.credits(sc.credits) : use.refund()).catch((e) => console.error(e));
    }
  });
});
