import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Found } from "./scrape";
import { sql } from "./db";
import { Trouble } from "./trouble";

const T = (max: number) => z.string().max(max * 4).transform((s) => s.slice(0, max));
const id = z.string().regex(/^[\w-]{1,40}$/);
const link = z.string().max(600).refine((u) => !u || /^https:\/\//.test(u));
const opt = <X extends z.ZodType>(x: X) => x.nullish();

const Vid = z.object({ id, who: T(80), plat: T(12), title: T(140), cap: T(60), views: opt(z.number()), foll: opt(z.number()), k: z.number().int().min(0).max(99), url: opt(link), vid: opt(T(60)), secs: opt(z.number()), ok: opt(z.boolean()), quiet: opt(z.boolean()), open: opt(z.object({ v: opt(T(200)), w: opt(T(200)), s: opt(T(200)) })) });
const Hook = z.object({ id, t: z.enum(["v", "w", "s"]), x: T(200), from: opt(id), own: opt(z.boolean()), tpl: opt(id) });
const Str = z.object({ id, name: T(80), beats: z.array(T(200)).max(12), from: opt(id), tpl: opt(id) });
const Plan = z.object({ id, title: T(140), topic: opt(T(200)), type: z.enum(["edu", "story", "auth"]), angle: T(60), v: opt(id), w: opt(id), s: opt(id), str: opt(id), value: T(500), fmt: T(80), cta: T(240), edit: opt(T(400)), keep: opt(z.boolean()), script: opt(T(9000)), tpl: opt(id) });

/** Everything on one board. The page sends this back when something changes, so every field is checked again here. */
export const Board = z.object({
  id, topic: T(160), live: z.literal(true), real: opt(T(120)), note: opt(T(300)), at: z.number(),
  subs: z.array(T(80)).max(12), qs: z.array(z.object({ q: T(200), src: opt(T(80)), url: opt(link) })).max(12),
  vids: z.array(Vid).max(60), pool: opt(z.array(Vid).max(120)), hooks: z.array(Hook).max(120), strs: z.array(Str).max(60), plan: z.array(Plan).max(90),
  pos: z.record(z.string().max(60), z.tuple([z.number(), z.number()])),
});
export type Board = z.infer<typeof Board>;
export type Plan = z.infer<typeof Plan>;
export type Hook = z.infer<typeof Hook>;
export type Str = z.infer<typeof Str>;
export type Vid = z.infer<typeof Vid>;

export const newId = (p: string) => p + randomUUID().replace(/-/g, "").slice(0, 12);
export const score = (v: { views?: number | null; foll?: number | null }) => (v.views && v.foll ? v.views / v.foll : null);

export async function readBoard(user: string, board: string) {
  const [row] = await sql<{ data: Board }>("select data from board where user_id = $1 and id = $2", [user, board]);
  if (!row) throw new Trouble("That search isn't saved yet. Wait a moment, then try again.", 404);
  return row.data;
}

export const TYPES = ["edu", "story", "auth"] as const;
export const ANGLES = ["Tutorial", "Comparison", "Common mistake", "Do vs. don't", "Tip", "Transformation", "Challenge"] as const;
export const FORMATS = ["Back and forth", "Visual", "Voiceover", "Multitasking", "Setting change", "Angle change", "Clone", "Whiteboard", "Q&A", "Green screen", "Reaction"] as const;

export const toVid = (f: Found, i: number, title: string, cap: string): Vid => ({ id: `c${i + 1}`, who: f.who, plat: f.plat, title: title.slice(0, 140), cap: cap.slice(0, 60), views: f.views, foll: f.foll, k: i % 6, url: f.url, vid: f.vid, secs: f.secs, ok: true });

export async function style(user: string) {
  const [row] = await sql<{ style: string }>("select style from preference where user_id = $1", [user]);
  return row?.style.trim() ?? "";
}
