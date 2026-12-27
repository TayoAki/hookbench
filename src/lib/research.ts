import { z } from "zod";
import { ANGLES, FORMATS, TYPES, newId, score, toVid, type Board, type Hook, type Plan, type Str, type Vid } from "./board";
import { ask, data } from "./claude";
import { questions, reels, Scraper, shorts, some, tiktoks, transcript, type Found, type Part } from "./scrape";
import { Trouble } from "./trouble";

export type Event =
  | { t: "subs"; subs: string[] }
  | { t: "qs"; qs: Board["qs"] }
  | { t: "vids"; vids: Vid[]; pool: Vid[]; note: string }
  | { t: "hooks"; hooks: Hook[]; strs: Str[]; opens: Record<string, string> }
  | { t: "plan"; plan: Plan[] };

const ON_BOARD = 8;
const cut = (s: string, n: number) => s.trim().slice(0, n);

const Ideas = z.object({
  videos: z.array(z.object({
    title: z.string(), type: z.enum(TYPES), angle: z.enum(ANGLES),
    verbal: z.string(), written: z.string(), visual: z.string(), structure: z.string(),
    value: z.string(), cta: z.string(), format: z.enum(FORMATS), editing: z.string(),
  })),
});

export function stock(b: Pick<Board, "hooks" | "strs">) {
  const kind = { v: "verbal", w: "written", s: "visual" };
  return { hooks: b.hooks.map((h) => ({ id: h.id, kind: kind[h.t], text: h.x })), structures: b.strs.map((s) => ({ id: s.id, name: s.name, beats: s.beats })) };
}

export async function ideas(b: Pick<Board, "topic" | "qs" | "hooks" | "strs" | "plan">, count: number, look: string, signal?: AbortSignal): Promise<Plan[]> {
  const old = b.plan.map((p) => p.title);
  const r = await ask(Ideas, `Topic, audience questions, hooks and structures:
${data({ topic: b.topic, questions: b.qs.map((q) => q.q), ...stock(b), ...(old.length ? { alreadyPlanned: old } : {}) })}

Make exactly ${count} videos${old.length ? ", all different from the ones already planned" : ""}. Fill in all seven parts of each one.
- type: about half "edu" (teaches). Split the rest between "story" (tells a story) and "auth" (proves results). For those two, say what the creator should show from their own experience.
- verbal, written, visual: one hook id of each kind. The three must fit one idea, ideally from different source videos.
- structure: one structure id. angle: how the lesson is framed.
- value: the exact takeaway in one sentence, measurable where possible.
- cta: what to ask for, with a reason.
- format: how it is filmed.
- editing: one or two sentences an editor can follow for this video: pace of cuts, caption look, colors, on-screen graphics, and sound. Keep colors, caption font and pace the same across all videos, so they look like one creator.
${look ? `The creator's own editing style, which every video must keep:\n${data(look)}` : ""}`, { signal, effort: "medium" });

  const pick = (want: string, t: Hook["t"], i: number) => { const all = b.hooks.filter((h) => h.t === t); return (all.find((h) => h.id === want) ?? all[i % (all.length || 1)])?.id; };
  return r.videos.slice(0, count).map((p, i) => ({
    id: newId("p"), title: cut(p.title, 120), type: p.type, angle: p.angle,
    v: pick(p.verbal, "v", i), w: pick(p.written, "w", i), s: pick(p.visual, "s", i),
    str: (b.strs.find((s) => s.id === p.structure) ?? b.strs[i % (b.strs.length || 1)])?.id,
    value: cut(p.value, 400), cta: cut(p.cta, 200), fmt: p.format, edit: cut(p.editing, 380), keep: false,
  }));
}

async function audience(sc: Scraper, topic: string, subs: string[], signal?: AbortSignal): Promise<Board["qs"]> {
  const posts = await questions(sc, [topic, `${topic} ${subs[0] ?? ""}`.trim()]).catch((e) => { if (e instanceof Trouble && e.status === 503) throw e; return []; });
  const found = posts.slice(0, 40).map((p, i) => ({ id: i + 1, title: p.title, sub: p.sub }));
  const r = await ask(z.object({ questions: z.array(z.object({ q: z.string(), post: z.number().int().nullable() })) }), `Topic: ${data(topic)}
Reddit posts:
${data(found)}
Pick the 5 real questions this audience asks most. Rewrite each as a question of at most 12 words and set post to the id it came from. If fewer than 5 posts fit the topic, add questions beginners usually ask and set post to null.`, { signal });
  return r.questions.slice(0, 5).map(({ q, post }) => { const p = post ? posts[post - 1] : undefined; return { q: cut(q, 160), src: p ? `r/${p.sub}` : "", url: p?.url ?? "" }; });
}

async function find(sc: Scraper, topic: string, subs: string[], signal?: AbortSignal) {
  const asks = [topic, ...subs.slice(0, 2).map((s) => `${topic} ${s}`)];
  const places = await Promise.allSettled([shorts(sc, asks), tiktoks(sc, asks.slice(0, 2)), reels(sc, topic)]);
  signal?.throwIfAborted();
  const names = ["YouTube", "TikTok", "Instagram"], down = names.filter((_, i) => places[i].status === "rejected");
  if (down.length === 3) throw (places[0] as PromiseRejectedResult).reason;
  const all = places.flatMap((p) => (p.status === "fulfilled" ? p.value : [])).filter((v) => v.views);
  all.sort((a, b) => (score(b) ?? -1) - (score(a) ?? -1));
  const top = all.slice(0, 60);
  if (!top.length) return { vids: [], pool: [], note: "", top: [] as Found[] };

  const r = await ask(z.object({ videos: z.array(z.object({ id: z.number().int(), fits: z.boolean(), title: z.string(), caption: z.string() })) }), `Topic: ${data(topic)}
Videos, by their own captions:
${data(top.map((v, i) => ({ id: i + 1, creator: v.who, text: v.text.slice(0, 180) })))}
For every video:
- fits: true only if it is about this topic for this audience. Be strict.
- title: what happens in it, at most 9 words, in your own words.
- caption: the idea as on-screen text, at most 5 words, in your own words.`, { signal });
  const said = new Map(r.videos.map((v) => [v.id, v]));
  const good = top.flatMap((f, i) => { const s = said.get(i + 1); return s?.fits ? [{ f, s }] : []; });

  // The board gets the best scores, two per creator at most. The rest stay one click away.
  const by = new Map<string, number>(), main: typeof good = [], rest: typeof good = [];
  for (const g of good) { const key = g.f.plat + g.f.handle, k = by.get(key) ?? 0; if (main.length < ON_BOARD && k < 2 && score(g.f)) { main.push(g); by.set(key, k + 1); } else rest.push(g); }
  const vids = [...main, ...rest].map((g, i) => toVid(g.f, i, g.s.title, g.s.caption));
  return { vids: vids.slice(0, main.length), pool: vids.slice(main.length), note: down.length ? `${down.join(" and ")} didn't answer, so this search is missing ${down.length > 1 ? "them" : "it"}.` : "", top };
}

const opening = (p: Part[]) => { const early = p.filter((x) => x.s < 7); return (early.length ? early : p.slice(0, 1)).map((x) => x.t).join(" ").slice(0, 260); };

export async function* research(topic: string, look: string, sc: Scraper, signal: AbortSignal): AsyncGenerator<Event> {
  const a = await ask(z.object({ subtopics: z.array(z.string()) }), `Topic: ${data(topic)}\nList 6 narrow subtopics a small creator could post about, 2 to 5 words each. They are used as search words, so write them the way people type.`, { signal });
  const subs = a.subtopics.slice(0, 6).map((s) => cut(s, 60));
  yield { t: "subs", subs };

  // Questions and videos run side by side. Whichever finishes first shows first.
  const q = audience(sc, topic, subs, signal).then((qs): Event => ({ t: "qs", qs }));
  const v = find(sc, topic, subs, signal).then((r): Event => ({ t: "vids", vids: r.vids, pool: r.pool, note: r.note }));
  q.catch(() => {});
  v.catch(() => {});
  const first = await Promise.race([q, v]);
  yield first;
  yield await (first.t === "qs" ? v : q);
  const [qe, ve] = (await Promise.all([q, v])) as [Extract<Event, { t: "qs" }>, Extract<Event, { t: "vids" }>];

  const words = await some(ve.vids, 4, (x) => transcript(sc, { plat: x.plat, url: x.url! }).catch((e) => { if (signal.aborted) throw e; return []; }));
  signal.throwIfAborted();
  const One = z.object({ text: z.string(), from: z.string().nullable() });
  const h = await ask(z.object({ opens: z.array(z.object({ id: z.string(), says: z.string() })), verbal: z.array(One), written: z.array(One), visual: z.array(One), structures: z.array(z.object({ name: z.string(), beats: z.array(z.string()), from: z.string().nullable() })) }), `Topic: ${data(topic)}
What the audience asks: ${data(qe.qs.map((x) => x.q))}
Videos that beat their creator's usual reach, with their first words when they have any:
${data(ve.vids.map((x, i) => ({ id: x.id, title: x.title, score: Math.round(score(x) ?? 0), firstWords: opening(words[i]), wholeScript: words[i].map((p) => p.t).join(" ").slice(0, 1200) })))}

1. opens: for each video with first words, say in at most 12 of your own words what the opening does, such as "Names her job, then the problem". Skip videos without words.
2. Write 4 verbal hooks (at most 12 words), 4 written hooks (at most 6 words) and 4 visual hooks (one action you can film, at most 12 words) for this topic.
3. Write 4 script structures, each with 4 or 5 beats of at most 8 words, taken from how these videos are built.
When one adapts a video's pattern, set from to that video's id. Otherwise set it to null. These are new lines for a new creator, so never repeat a video's own words. You haven't seen the footage, so don't claim to describe it.`, { signal, effort: "medium" });

  const known = (id: string | null) => (id && ve.vids.some((x) => x.id === id) ? id : null);
  const hooks: Hook[] = ([["v", h.verbal], ["w", h.written], ["s", h.visual]] as const).flatMap(([t, all]) => all.slice(0, 5).map((x, i) => ({ id: t + (i + 1), t, x: cut(x.text, 180), from: known(x.from) })));
  const strs: Str[] = h.structures.slice(0, 5).map((s, i) => ({ id: "t" + (i + 1), name: cut(s.name, 60), beats: s.beats.slice(0, 7).map((x) => cut(x, 120)), from: known(s.from) }));
  if (!hooks.length || !strs.length) throw new Trouble("Claude didn't finish the hooks. Try again.", 502);
  yield { t: "hooks", hooks, strs, opens: Object.fromEntries(h.opens.filter((o) => known(o.id)).map((o) => [o.id, cut(o.says, 160)])) };
  yield { t: "plan", plan: await ideas({ topic, qs: qe.qs, hooks, strs, plan: [] }, 6, look, signal) };
}
