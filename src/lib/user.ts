import { headers } from "next/headers";
import { auth } from "./auth";
import { sql } from "./db";
import { json, said, Trouble } from "./trouble";

export type Person = { id: string; email: string; name: string };

export async function person(): Promise<Person | null> {
  const s = await auth().api.getSession({ headers: await headers() });
  return s ? { id: s.user.id, email: s.user.email, name: s.user.name } : null;
}

/** The first account made is the owner. They see setup detail in error messages. */
export async function isOwner(id: string) {
  const [first] = await sql<{ id: string }>(`select id from "user" order by "createdAt", id limit 1`);
  return first?.id === id;
}

type Handler<P> = (me: Person, req: Request, params: P) => Promise<Response>;

/** Wraps a route: signed-in people only, own-site requests only, and errors in plain words. */
export function signedIn<P = Record<string, never>>(run: Handler<P>) {
  return async (req: Request, ctx: { params: Promise<P> }) => {
    let me: Person | null = null;
    try {
      if (req.method !== "GET" && req.headers.get("sec-fetch-site") !== "same-origin") throw new Trouble("That request didn't come from this site.", 403);
      me = await person();
      if (!me) throw new Trouble("Sign in to continue.", 401);
      return await run(me, req, await ctx.params);
    } catch (e) {
      const { status, error } = said(e, e instanceof Trouble && !!e.fix && !!me && (await isOwner(me.id).catch(() => false)));
      return json({ error }, status);
    }
  };
}
