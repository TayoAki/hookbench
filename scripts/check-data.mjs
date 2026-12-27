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
  for (const v of vids) if (v.all != null) need(v.all >= v.views, `${at}: video ${v.id} has more views than its whole channel`);
  for (const v of vids) if (v.norm) need(/^\d{4}-\d\d-\d\d$/.test(v.norm.on) && (v.norm.avg == null || (v.norm.avg > 0 && v.norm.of >= 5 && v.norm.of <= 20)), `${at}: video ${v.id} has a usual that doesn't add up`);
  for (const h of [...b.hooks, ...b.strs]) { need(!h.from || ids.has(h.from), `${at}: ${h.id} points at a missing video`); need(!h.tpl || templates.some((t) => t.id === h.tpl), `${at}: ${h.id} points at a missing template`); }
  // Nothing on the board is made up: every hook and structure comes from a real hit, and the page shows what that video does.
  for (const h of [...b.hooks, ...b.strs]) {
    const v = b.vids.find((x) => x.id === h.from);
    need(v, `${at}: ${h.id} has no source. Every hook and structure needs a video on the board`);
    need(!v || (v.norm?.avg > 0 && v.views / v.norm.avg >= 2), `${at}: ${h.id} comes from a video that didn't reach 2x its creator's usual`);
    need(!v || h.t !== "s" || v.open?.look, `${at}: ${h.id} needs open.look for video ${h.from}: face, text and thing in the first frame`);
    need(!v || !h.t || v.open?.[h.t], `${at}: ${h.id} needs video ${h.from} to say how it really opens (open.${h.t})`);
  }
  for (const p of b.plan) {
    const from = [p.v, p.w, p.s].map((k) => b.hooks.find((h) => h.id === k)?.from);
    const said = [p.v, p.w].map((k) => b.hooks.find((h) => h.id === k)).filter((h) => h?.q);
    need(said.length, `${at}: "${p.title}" needs its video's real opening line, word for word (q: true)`);
    need(said.every((h) => h.x.split(/\s+/).length < 15), `${at}: "${p.title}" quotes too much. Keep the exact line under 15 words`);
    const all = new Set([...from, b.strs.find((s) => s.id === p.str)?.from]);
    if (p.mix) { const put = ["topic", "value", "cta", "fmt", "edit"]; need(put.every((x) => b.vids.some((v) => v.id === p.mix[x])), `${at}: "${p.title}" is a mix, so every piece needs the video it comes from (${put})`); need(new Set([...all, ...Object.values(p.mix)]).size >= 2, `${at}: "${p.title}" is called a mix but uses one video`); }
    else need(all.size === 1, `${at}: "${p.title}" should take its hooks and structure from one video, or be marked as a mix`);
    if (!p.mix) {
      const t = p.test, at2 = `${at}: the test for "${p.title}"`;
      need(t?.lines.length === 3 && t.shots.length === 3 && new Set([...t.lines, ...t.shots]).size === 6, `${at2} needs 3 first lines and 3 first shots`);
      need(t?.lines.every((x) => b.hooks.some((h) => h.id === x && h.t === "v" && h.q)) && t?.shots.every((x) => b.hooks.some((h) => h.id === x && h.t === "s" && h.pic)), `${at2} should only use real opening lines, word for word, and first shots with a picture`);
      need(t && b.hooks.find((h) => h.id === t.lines[0])?.from === from[0] && t.shots[0] === p.s, `${at2} should start with the winning video's own opening`);
    }
    if (p.fits) { const real = (l, t) => l?.length && l.every((x) => b.hooks.some((h) => h.id === x && h.t === t && (t === "s" ? h.pic : h.q)));
      need(real(p.fits.lines, "v") && real(p.fits.shots, "s") && p.fits.lines.every((v) => real(p.fits.words?.[v], "w")), `${at}: "${p.title}" can only be mixed with real lines and shots from the reference videos`); }
    need(p.draft?.secs <= 60, `${at}: "${p.title}" runs over a minute, and longer videos hit half as often`);
    const has = (list, id, t) => list.some((x) => x.id === id && (!t || x.t === t));
    need(has(b.hooks, p.v, "v") && has(b.hooks, p.w, "w") && has(b.hooks, p.s, "s") && has(b.strs, p.str), `${at}: "${p.title}" points at a missing hook or structure`);
    need(p.title && p.value && p.angle && p.cta && p.fmt && p.edit && p.script && ["edu", "story", "auth"].includes(p.type), `${at}: "${p.title}" is missing one of its seven parts or its script`);
    if (p.eps) need(p.eps.length && p.eps.every((e) => e.t && e.sum && /^CHARACTERS$/m.test(e.gen) && /No establishing shot/.test(e.gen)), `${at}: "${p.title}" has an episode without its characters or opening`);
    // Short dramas: the "never" rules learned from flops, for everything a script can break. The rest (how often to post) is on the page.
    if (b.kind === "drama") {
      const WHO = /\b(she|he|her|his|him|they|my|me|i|girl|boy|man|woman|wife|husband|mom|dad|mother|father|grandma|grandmother|daughter|son|sister|brother|cousin|ceo|boss|owner|investor|chef|dishwasher|florist|mechanic|maid|waitress|bride|groom|family)\b/i;
      for (const t of [p.title, ...p.eps.map((e) => e.up).filter(Boolean)]) {
        need(t.length >= 20, `${at}: the title "${t}" is under 20 characters, and titles that short flop more`);
        need(WHO.test(t), `${at}: the title "${t}" has no person in it, and those flop more`);
        need(t.length <= 100, `${at}: the title "${t}" is over YouTube's 100 characters`);
      }
      need(b.hooks.find((h) => h.id === p.s)?.look?.two, `${at}: "${p.title}" opens on one person alone, and hits do that less`);
      need(p.eps.length < 2 || p.eps.every((e) => e.up || p.eps[0].t === e.t || !p.mix), `${at}: "${p.title}" has an episode without its own title to post it as`);
      for (const e of p.eps) need(e.neg && e.neg.split(",").length <= 26 && !/\bno\b/i.test(e.neg), `${at}: "${p.title}", episode "${e.t}" needs a negative prompt: a short list of things to keep out, without the word "no"`);
    }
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
// Forecasts: every model needs one number per input, and the odds have to fall as the bar rises.
const odds = await read("odds");
for (const [id, o] of Object.entries(odds)) {
  const b = boards.find((x) => x.id === id), at = `odds ${id}`;
  need(b, `${at}: no board called ${id}`);
  const inputs = 1 + o.hooks.length + o.topics.length + 3 + 2 + 4 + 8;
  need(o.b.length === o.at.length && o.b.every((m) => m.length === inputs && m.every(Number.isFinite)), `${at}: every model needs ${inputs} numbers`);
  need(o.at.every((t, i) => !i || t > o.at[i - 1]), `${at}: the marks in "at" should go up`);
  for (const r of o.hooks) try { new RegExp(r, "i"); } catch { need(false, `${at}: a hook pattern doesn't work: ${r}`); }
  for (const k of o.pick) need(k.id && k.name && o.hooks[k.at] && k.hit >= 0 && k.rest >= 0, `${at}: hook style ${k.id} is missing something`);
  need(o.unseen > 0 && o.tested > 0 && o.top?.length === 2 && (!o.settle || o.settle.at.length > 3) && o.parts?.right > 0 && [o.batch?.all, o.batch?.near ?? o.batch?.all].every((x) => x?.at.every(([n, p], i, l) => !i || (n > l[i - 1][0] && p >= l[i - 1][1]))) && (o.parts.look ? o.parts.look.every((x) => x.k && x.name && Number.isFinite(x.yes) && Number.isFinite(x.no)) : Object.values(o.parts.add).length === 6 && Object.values(o.parts.add).every(Number.isFinite)) && ["afterHit", "twoOfThree", "remakeHit", "remakeMiss"].every((k) => o.heat?.[k]?.hit >= 0 && o.heat[k].rest >= 0) && o.test.length >= 3 && o.test.every((t) => t.every((n) => n >= 0 && n <= 100)), `${at}: it needs a test on creators it didn't learn from`);
  need(Number.isFinite(o.typical.skew) && Number.isFinite(o.typical.form) && Number.isFinite(o.typical.sd) && o.typical.heat?.length === 8, `${at}: typical numbers are missing`);
  for (const [k, i] of Object.entries(o.ideas)) need(b?.plan.some((p) => p.id === k) && o.topics.includes(i.kind ?? k) && i.like && i.n > 0 && i.hit >= 0 && i.rest >= 0 && i.luck > 0 && i.luck <= 1 && (!o.bench || o.bench.ideas[k]?.saves >= 0), `${at}: idea ${k} doesn't add up`);
}
for (const t of templates) {
  need(LINK.test(t.from?.url) && t.from.vid && t.name && t.hear && t.read && t.see && t.cta && t.fmt && t.edit && t.topic && t.value && t.angle && t.when, `template ${t.id}: something is missing`);
  need(t.beats.length >= 3 && t.beats[0].at <= 2 && t.beats.every((b, i, all) => b.label && b.does && b.fill && (!i || b.at > all[i - 1].at) && (!t.from.secs || b.at < t.from.secs)), `template ${t.id}: its parts are out of order or past the end of the video`);
}
if (wrong.length) { console.error("data: " + wrong.join("\ndata: ")); process.exit(1); }
console.log(`data: ${boards.length} search${boards.length === 1 ? "" : "es"} and ${templates.length} templates, all good`);
