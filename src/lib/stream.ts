import type { Person } from "./user";
import { isOwner } from "./user";
import { said, Trouble } from "./trouble";

/** Sends results as they arrive, one JSON object per line. Stops the work if the person leaves. */
export function stream(req: Request, me: Person, run: (send: (x: unknown) => void, signal: AbortSignal) => Promise<void>) {
  const stop = new AbortController();
  req.signal.addEventListener("abort", () => stop.abort(), { once: true });
  const text = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(c) {
      const send = (x: unknown) => { if (!stop.signal.aborted) c.enqueue(text.encode(JSON.stringify(x) + "\n")); };
      const beat = setInterval(() => send({ t: "wait" }), 15_000); // keeps the line open during long steps
      try {
        await run(send, stop.signal);
      } catch (e) {
        if (!stop.signal.aborted) send({ t: "error", ...said(e, e instanceof Trouble && !!e.fix && (await isOwner(me.id).catch(() => false))) });
      } finally {
        clearInterval(beat);
        try { c.close(); } catch {}
      }
    },
    cancel: () => stop.abort(),
  });
  return new Response(body, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
