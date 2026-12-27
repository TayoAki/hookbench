// Checks public/data before every build. If something is wrong the build stops, and the last good version stays live.
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const read = async (f) => JSON.parse(await readFile(new URL(`../public/data/${f}.json`, import.meta.url), "utf8"));
const wrong = [];
const need = (ok, what) => { if (!ok) wrong.push(what); };
const twice = (all) => all.filter((x, i) => all.indexOf(x) !== i);
// The words of a script that get said out loud: no headings (all capitals), no [cues] on their own line.
const flat = (s) => s.replace(/\s+/g, " ").trim();
const spoken = (s) => flat(s.split("\n").map((l) => l.trim()).filter((l) => l && l !== l.toUpperCase() && !/^\[[^\]]*\]$/.test(l)).join(" "));
const LINK = /^https:\/\/(www\.youtube\.com\/shorts\/[\w-]+|www\.tiktok\.com\/@[\w.-]+\/video\/\d+|www\.instagram\.com\/reel\/[\w-]+\/)$/;

const boards = await read("boards"), templates = await read("templates");
need(!twice([...boards, ...templates].map((x) => x.id)).length, `two things share an id: ${twice([...boards, ...templates].map((x) => x.id))}`);
for (const b of boards) {
  const at = `board ${b.id}`, vids = [...b.vids, ...(b.pool ?? [])], ids = new Set(vids.map((v) => v.id));
  need(b.topic && b.live === true && Number.isInteger(b.rev) && b.at > 1.7e12 && b.pos, `${at}: needs topic, live, rev, at and pos`);
  need(!twice([...vids, ...b.hooks, ...b.strs, ...b.plan].map((x) => x.id)).length, `${at}: repeated ids ${twice([...vids, ...b.hooks, ...b.strs, ...b.plan].map((x) => x.id))}`);
  for (const v of vids) need(LINK.test(v.url) && v.vid && v.who && v.title && v.views > 0 && v.foll > 0, `${at}: video ${v.id} needs a link, creator, title, views and followers`);
  for (const v of vids) if (v.norm) need(/^\d{4}-\d\d-\d\d$/.test(v.norm.on) && (v.norm.avg == null || (v.norm.avg > 0 && v.norm.of >= 5 && v.norm.of <= 20)), `${at}: video ${v.id} has a usual that doesn't add up`);
  for (const h of [...b.hooks, ...b.strs]) { need(!h.from || ids.has(h.from), `${at}: ${h.id} points at a missing video`); need(!h.tpl || templates.some((t) => t.id === h.tpl), `${at}: ${h.id} points at a missing template`); }
  for (const p of b.plan) {
    const has = (list, id, t) => list.some((x) => x.id === id && (!t || x.t === t));
    need(has(b.hooks, p.v, "v") && has(b.hooks, p.w, "w") && has(b.hooks, p.s, "s") && has(b.strs, p.str), `${at}: "${p.title}" points at a missing hook or structure`);
    need(p.title && p.value && p.angle && p.cta && p.fmt && p.edit && p.script && ["edu", "story", "auth"].includes(p.type), `${at}: "${p.title}" is missing one of its seven parts or its script`);
    if (!p.draft) continue;
    const d = `${at}: the draft of "${p.title}"`, S = p.draft.shots;
    need(S.length >= 4 && S[0].at === 0 && S.every((s, i) => !i || s.at > S[i - 1].at) && p.draft.secs > S.at(-1).at, `${d}: its shots are out of order or run past the end`);
    for (const s of S) {
      need(s.film && s.say && existsSync(new URL(`../public/shots/${s.pic}.svg`, import.meta.url)), `${d}: a shot needs film, say and a picture that exists (${s.pic})`);
      const v = s.ref && vids.find((x) => x.id === s.ref.id);
      need(!s.ref || (v && s.ref.at >= 0 && (!v.secs || s.ref.at < v.secs)), `${d}: "${s.film}" points at a missing video or past its end`);
    }
    need(flat(S.map((s) => s.say).join(" ")) === spoken(p.script), `${d} doesn't say the same words as its script`);
  }
}
// Forecasts: the counts have to match the rows, and no idea can point at a video plan that isn't there.
const odds = await read("odds");
const count = (s) => s.split(";").reduce((n, g) => n + g.split(":")[1].split("/").reduce((m, q) => m + q.split("=")[1].split(",").length, 0), 0);
for (const [id, o] of Object.entries(odds)) {
  const b = boards.find((x) => x.id === id);
  need(b, `odds: no board called ${id}`);
  need(o.made && o.videos > 0 && o.creators > 0 && o.near && o.test?.length && count(o.mid) >= 100 && count(o.all) >= 300, `odds ${id}: something is missing`);
  for (const h of o.hooks ?? []) need(h.id && h.name && h.x > 0.3 && h.x < 4 && h.hit && h.rest && new RegExp(h.test, "i"), `odds ${id}: hook style ${h.id} is missing something`);
  for (const [k, i] of Object.entries(o.ideas)) need(b?.plan.some((p) => p.id === k) && i.like && i.creators > 0 && count(i.rows) === i.n && (!o.bench || o.bench.ideas[k]?.saves >= 0), `odds ${id}: idea ${k} doesn't add up`);
}
for (const t of templates) {
  need(LINK.test(t.from?.url) && t.from.vid && t.name && t.hear && t.read && t.see && t.cta && t.fmt && t.edit && t.topic && t.value && t.angle && t.when, `template ${t.id}: something is missing`);
  need(t.beats.length >= 3 && t.beats[0].at <= 2 && t.beats.every((b, i, all) => b.label && b.does && b.fill && (!i || b.at > all[i - 1].at) && (!t.from.secs || b.at < t.from.secs)), `template ${t.id}: its parts are out of order or past the end of the video`);
}
if (wrong.length) { console.error("data: " + wrong.join("\ndata: ")); process.exit(1); }
console.log(`data: ${boards.length} search${boards.length === 1 ? "" : "es"} and ${templates.length} templates, all good`);
