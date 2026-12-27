import { z } from "zod";
import { readBoard, style } from "@/lib/board";
import { data as fence, write } from "@/lib/claude";
import { stream } from "@/lib/stream";
import { Trouble } from "@/lib/trouble";
import { spend } from "@/lib/usage";
import { signedIn } from "@/lib/user";

export const maxDuration = 120;

export const POST = signedIn(async (me, req) => {
  const { data } = z.object({ board: z.string().max(40), plan: z.string().max(40) }).safeParse(await req.json().catch(() => null));
  const b = data && (await readBoard(me.id, data.board)), p = b && b.plan.find((x) => x.id === data.plan);
  if (!p) throw new Trouble("That video isn't on this board any more.", 404);
  const h = (id?: string | null) => b.hooks.find((x) => x.id === id)?.x ?? "", s = b.strs.find((x) => x.id === p.str), look = await style(me.id);
  const use = await spend(me.id, "write");
  return stream(req, me, async (send, signal) => {
    let any = false;
    try {
      for await (const text of write(`Write the script for this 30 to 45 second vertical video.
${fence({ topic: b.topic, title: p.title, sayFirst: h(p.v), textOnScreen: h(p.w), openingShot: h(p.s), structure: s?.name, beats: s?.beats, value: p.value, angle: p.angle, format: p.fmt, callToAction: p.cta, editing: p.edit ?? "", ...(look ? { creatorsStyle: look } : {}) })}
Open with the exact spoken hook. Follow the beats in order, each under a short label in capitals on its own line. Put shot directions, on-screen text and editing notes in [square brackets], following the editing style. Use short spoken sentences with concrete steps or numbers and no filler. Never invent personal results: where the creator must add their own story or number, write [your ...]. End with the call to action. Plain text only.`, { signal })) {
        any = true;
        send({ t: "text", text });
      }
      send({ t: "done" });
    } finally { if (!any) await use.refund().catch((e) => console.error(e)); }
  });
});
