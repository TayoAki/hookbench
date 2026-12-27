import { z } from "zod";
import { ANGLES, FORMATS, TYPES, newId, score, type Board, type Hook, type Plan, type Str } from "./board";
import { ask, data } from "./claude";
import { sql } from "./db";
import { transcript, type Part, type Scraper } from "./scrape";
import { Trouble } from "./trouble";

export type Source = { plat: string; vid: string; url: string; who: string; title: string; views: number | null; foll: number | null; secs: number | null };
const KINDS = ["Easy", "Complex", "Educational", "Storytelling"] as const;

const Shape = z.object({
  name: z.string(), kind: z.enum(KINDS), when: z.string(),
  topic: z.string(), value: z.string(), angle: z.enum(ANGLES),
  verbal: z.string(), written: z.string(), visual: z.string(), cta: z.string(),
  format: z.enum(FORMATS), editing: z.string(),
  beats: z.array(z.object({ line: z.number().int(), label: z.string(), does: z.string(), fill: z.string() })),
});
export type Template = { id: string; at: number; name: string; kind: string; when: string; topic: string; value: string; angle: string; hear: string; read: string; see: string; cta: string; fmt: string; edit: string; beats: { at: number | null; label: string; does: string; fill: string }[]; from: Source; timed: boolean };

/** Joins caption scraps into lines of a sentence or so, each with the second it starts. */
export function lines(parts: Part[]): Part[] {
  const out: Part[] = [];
  for (const p of parts) {
    const last = out.at(-1);
    if (last && last.t.length + p.t.length < 90 && !/[.!?]["')]?$/.test(last.t) && p.s - last.s < 6) { last.t += " " + p.t; last.e = p.e; }
    else out.push({ ...p });
  }
  return out.slice(0, 160);
}

export async function makeTemplate(user: string, src: Source, sc: Scraper, signal?: AbortSignal): Promise<Template> {
  const all = lines(await transcript(sc, src));
  if (!all.length) throw new Trouble("Nobody talks in that video, so there's no script to turn into a template.", 422);
  const timed = all.some((p) => p.e > 0);
  const t = await ask(Shape, `Turn this video's script into a fill-in-the-blank template that works in any niche.
About the video: ${data({ title: src.title, creator: src.who })}
Its script, one numbered line at a time:
${data(all.map((p, i) => `${i + 1}. ${p.t}`).join("\n"))}

- beats: split the script into 3 to 8 parts, in order, from the hook to the call to action. line is the number of the line where the part starts, and the first part starts at line 1. label is 1 to 3 words, such as "Hook", "Setup" or "Mistake 1". does is what the part does for the viewer, at most 12 words. fill is the template for that part: one to three spoken sentences with the specifics swapped for blanks in square brackets, such as "[number] [things] I stopped doing after [event]".
- Keep the structure and drop the content. fill must not repeat more than four of the video's words in a row.
- verbal, written, visual: the three opening hooks as fill-in-the-blank lines.
- topic, value: what this video is about and its takeaway, in your own words, at most 14 words each. angle: how the lesson is framed.
- cta: the ask as a fill-in-the-blank line. If the video has none, suggest one.
- You only have the words, not the footage. For written, visual, format and editing, suggest what would suit this script. editing is one or two sentences on cuts, captions, colors and sound.
- name: 2 to 5 words that say what the pattern is, not the topic. kind: "Easy" for one simple line repeated, "Complex" for a longer pattern with characters or a twist, "Educational" for a teaching frame, "Storytelling" for a goal, an obstacle and what happened. when: when to use it, at most 14 words.`, { signal, effort: "medium" });

  const cut = (s: string, n: number) => s.trim().slice(0, n);
  let last = 0;
  const beats = t.beats.slice(0, 10).map((b, i) => {
    const k = i === 0 ? 0 : Math.min(Math.max(b.line - 1, last), all.length - 1);
    last = k;
    return { at: timed ? Math.round((i === 0 ? 0 : all[k].s) * 10) / 10 : null, label: cut(b.label, 40), does: cut(b.does, 140), fill: cut(b.fill, 600) };
  });
  if (!beats.length) throw new Trouble("Claude didn't finish that template. Try again.", 502);
  const made: Template = { id: newId("m"), at: Date.now(), name: cut(t.name, 60), kind: t.kind, when: cut(t.when, 160), topic: cut(t.topic, 160), value: cut(t.value, 200), angle: t.angle, hear: cut(t.verbal, 200), read: cut(t.written, 120), see: cut(t.visual, 200), cta: cut(t.cta, 200), fmt: t.format, edit: cut(t.editing, 380), beats, from: src, timed };
  await sql("insert into template (user_id, id, data) values ($1, $2, $3)", [user, made.id, JSON.stringify(made)]);
  return made;
}

export async function readTemplate(user: string, id: string) {
  const [row] = await sql<{ data: Template }>("select data from template where user_id = $1 and id = $2", [user, id]);
  if (!row) throw new Trouble("That template is gone.", 404);
  return row.data;
}

const Filled = z.object({ title: z.string(), type: z.enum(TYPES), topic: z.string(), verbal: z.string(), written: z.string(), visual: z.string(), value: z.string(), cta: z.string(), format: z.enum(FORMATS), editing: z.string(), script: z.array(z.object({ label: z.string(), text: z.string() })) });

/** Fills a template in for a board's topic: one new video with all seven parts and a script. */
export async function useTemplate(t: Template, b: Board, look: string, signal?: AbortSignal): Promise<{ plan: Plan; hooks: Hook[]; str: Str }> {
  const f = await ask(Filled, `Fill this template in for a new topic.
Topic: ${data(b.topic)}
What this audience asks: ${data(b.qs.map((q) => q.q))}
Already planned, so choose something else: ${data(b.plan.map((p) => p.title))}
Template: ${data({ name: t.name, angle: t.angle, verbal: t.hear, written: t.read, visual: t.see, beats: t.beats.map((x) => ({ label: x.label, does: x.does, fill: x.fill })), cta: t.cta, format: t.fmt, editing: t.edit })}

- Fill in all seven parts: topic, hooks (verbal, written, visual), value, structure (the template's), cta, format and editing.
- script: one entry per beat, in the template's order and with its labels. Short spoken sentences. Put shot directions in [square brackets].
- Where the creator must add their own story, result or number, write [your ...]. Never make one up.
${look ? `The creator's own editing style, which every video must keep:\n${data(look)}` : ""}`, { signal, effort: "medium" });
  const cut = (s: string, n: number) => s.trim().slice(0, n);
  const hooks: Hook[] = ([["v", f.verbal], ["w", f.written], ["s", f.visual]] as const).map(([k, x]) => ({ id: newId(k), t: k, x: cut(x, 180), from: null, tpl: t.id }));
  const str: Str = { id: newId("t"), name: t.name, beats: t.beats.map((x) => x.label), from: null, tpl: t.id };
  const plan: Plan = { id: newId("p"), title: cut(f.title, 120), topic: cut(f.topic, 180), type: f.type, angle: t.angle, v: hooks[0].id, w: hooks[1].id, s: hooks[2].id, str: str.id, value: cut(f.value, 400), cta: cut(f.cta, 200), fmt: f.format, edit: cut(f.editing, 380), keep: false, tpl: t.id, script: cut(f.script.map((x) => `${x.label.toUpperCase()}\n${x.text.trim()}`).join("\n\n"), 8000) };
  return { plan, hooks, str };
}

export const sourceOf = (v: { plat: string; vid?: string | null; url?: string | null; who: string; title: string; views?: number | null; foll?: number | null; secs?: number | null }): Source => ({ plat: v.plat, vid: v.vid ?? "", url: v.url ?? "", who: v.who, title: v.title, views: v.views ?? null, foll: v.foll ?? null, secs: v.secs ?? null });
export { score };
