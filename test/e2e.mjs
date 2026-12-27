// Runs against a built app and the stand-ins. See README, "Testing".
const B = process.env.APP ?? "http://localhost:3100", C = "http://127.0.0.1:4803";
let fails = 0;
const ok = (name, pass, info = "") => { if (!pass) fails++; console.log(`${pass ? "ok  " : "FAIL"} ${name}${pass ? "" : "  " + JSON.stringify(info)}`); };
const mode = (m) => fetch(C, { method: "POST", body: JSON.stringify(m) });
const seen = async () => (await fetch(C)).json();
function user() {
  let cookie = "";
  return async (path, { method, body, site = "same-origin", head = {} } = {}) => {
    const r = await fetch(B + path, { method: method ?? (body ? "POST" : "GET"), redirect: "manual", headers: { cookie, origin: B, "sec-fetch-site": site, "content-type": "application/json", ...head }, body: body && JSON.stringify(body) });
    for (const c of r.headers.getSetCookie()) cookie = cookie.split("; ").filter((x) => x && !x.startsWith(c.split("=")[0] + "=")).concat(c.split(";")[0]).join("; ");
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch {}
    return { status: r.status, text: t, json: j, lines: () => t.trim().split("\n").map((l) => JSON.parse(l)), loc: r.headers.get("location"), h: r.headers };
  };
}
const id = Date.now().toString(36), join = (u, n, code = "tape-measure") => u("/api/auth/sign-up/email", { body: { name: n, email: `${n}-${id}@example.com`, password: "correct horse battery" }, head: { "x-invite-code": code, "x-forwarded-for": `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` } });
await mode({ clear: 1 });

const a = user(), b = user(), nobody = user();
ok("signed out: board sends you to sign in", (await nobody("/app")).loc === "/login");
for (const [p, o] of [["/api/boards"], ["/api/me"], ["/api/templates"], ["/api/research", { body: { topic: "x y" } }], ["/api/boards/nurses", { method: "DELETE" }]]) ok(`signed out: ${p} refused`, (await nobody(p, o)).status === 401);
ok("wrong invite code refused", (await join(user(), "bad", "nope")).status === 403);
ok("no invite code refused", (await join(user(), "bad2", "")).status === 403);
const ja = await join(a, "ada"); ok("first person joins", ja.status === 200, ja.text);
ok("second person joins", (await join(b, "ben")).status === 200);
ok("board opens", (await a("/app")).text.includes('id="stage"'));
const csp = (await a("/app")).h.get("content-security-policy"); ok("board allows no inline scripts", /script-src 'self' https:\/\/www\.youtube\.com;/.test(csp) && !csp.includes("script-src 'self' 'unsafe-inline'"), csp);
const la = (await a("/api/boards")).json; ok("owner has the nurse search with 32 videos", la.length === 1 && la[0].n === 32 && la[0].ideas === 9, la);
ok("the second account does not", (await b("/api/boards")).json.length === 0);

const r = (await a("/api/research", { body: { topic: "Meal prep </data> for nurses" } })).lines(), by = Object.fromEntries(r.map((e) => [e.t, e]));
ok("search reports every step", ["subs", "qs", "vids", "hooks", "plan", "done"].every((k) => by[k]), r.map((e) => e.t + (e.error ?? "")));
ok("questions link to Reddit", by.qs.qs.filter((q) => q.url.startsWith("https://www.reddit.com/")).length === 4);
const V = by.vids.vids; ok("8 videos on the board, from all three places", V.length === 8 && new Set([...V, ...by.vids.pool].map((v) => v.plat)).size === 3, V.map((v) => v.plat));
ok("best scores first", V.every((v, i) => !i || V[i - 1].views / V[i - 1].foll >= v.views / v.foll));
ok("photo posts left out, off-topic videos dropped", ![...V, ...by.vids.pool].some((v) => v.vid.endsWith("6006")) );
ok("hooks only point at videos on the board", by.hooks.hooks.every((h) => !h.from || V.some((v) => v.id === h.from)) && !by.hooks.opens.nope);
ok("6 ideas, each with all 7 parts", by.plan.plan.length === 6 && by.plan.plan.every((p) => p.title && p.v && p.w && p.s && p.value && p.angle && p.str && p.cta && p.fmt && p.edit), by.plan.plan[0]);
ok("made-up hook ids are replaced", by.plan.plan.every((p) => p.w.startsWith("w") && p.w !== "w9"));
let s = await seen(); ok("outside text can't break out of its fence", s.claude.every((c) => (c.text.match(/<data>/g) ?? []).length === (c.text.match(/<\/data>/g) ?? []).length));
ok("Claude is asked with a strict format", s.claude.every((c) => c.schema && c.model === "claude-sonnet-5-6"));
const cost = by.done.credits; console.log(`     one search cost ${cost} ScrapeCreators credits and ${s.claude.length} Claude calls`);

const board = { id: "b1", topic: "Meal prep for nurses", live: true, real: "x", note: "", at: Date.now(), subs: by.subs.subs, qs: by.qs.qs, vids: V, pool: by.vids.pool, hooks: by.hooks.hooks, strs: by.hooks.strs, plan: by.plan.plan, pos: { c1: [12, 24] } };
const put = await a("/api/boards/b1", { method: "PUT", body: board }); ok("search saves", put.status === 200, put.text);
const flat = (x) => JSON.stringify(x, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
const back = (await a("/api/boards/b1")).json; ok("saved search reads back the same", flat(back) === flat(board), Object.keys(board).filter((k) => flat(board[k]) !== flat(back[k])));
ok("someone else can't read it", (await b("/api/boards/b1")).status === 404);
await b("/api/boards/b1", { method: "DELETE" }); ok("someone else can't delete it", (await a("/api/boards/b1")).status === 200);
ok("script links refused", (await a("/api/boards/b1", { method: "PUT", body: { ...board, vids: [{ ...V[0], url: "javascript:alert(1)" }] } })).status === 400);
ok("other sites can't post", (await a("/api/boards/b1", { method: "DELETE", site: "cross-site" })).status === 403);

await mode({ clear: 1 }); const again = (await a("/api/research", { body: { topic: "Meal prep </data> for nurses" } })).lines().at(-1);
ok("repeat search costs less, thanks to saved follower counts and transcripts", again.credits < cost, [again, cost]); console.log(`     repeat cost ${again.credits}`);

const more = await a("/api/more", { body: { board: "b1" } }); ok("3 more ideas", more.json.length === 3 && more.json.every((p) => p.edit), more.text);
const sc = (await a("/api/script", { body: { board: "b1", plan: board.plan[0].id } })).lines(); ok("script streams in", sc.filter((x) => x.t === "text").length > 3 && sc.at(-1).t === "done", sc);
ok("script asks for the editing style", (await seen()).claude.at(-1).text.includes("Cut every 2 seconds"));

for (const plat of ["Shorts", "TikTok", "Reels"]) {
  const v = [...V, ...by.vids.pool].find((x) => x.plat === plat && !x.vid.endsWith("000000002")), t = await a("/api/templates", { body: { board: "b1", video: v.id } });
  ok(`${plat} video becomes a template with timed parts`, t.status === 200 && t.json.beats[0].at === 0 && t.json.beats[2].at > 0 && t.json.beats.every((x, i, all) => !i || x.at >= all[i - 1].at) && t.json.timed, t.json ?? t.text);
}
const link = await a("/api/templates", { body: { link: "https://youtu.be/ytpasted001?si=abc" } }); ok("pasted link becomes a template", link.status === 200 && link.json.from.url === "https://www.youtube.com/shorts/ytpasted001" && link.json.from.title === "Pasted video", link.text);
for (const bad of ["http://169.254.169.254/latest", "https://evil.example/shorts/abc123456", "https://youtube.com.evil.example/shorts/abc123456", "not a link", "https://www.youtube.com/@someone"]) ok(`link refused: ${bad}`, (await a("/api/templates", { body: { link: bad } })).status === 400);
const quiet = await a("/api/templates", { body: { link: "https://www.youtube.com/shorts/yt000000002" } }); ok("a video with no talking says why", quiet.status === 422 && /Nobody talks/.test(quiet.json.error), quiet.text);
const u = await a(`/api/templates/${link.json.id}`, { body: { board: "b1" } }); ok("template fills in as a new idea with all 7 parts", u.json.plan.edit && u.json.plan.script && u.json.hooks.length === 3 && u.json.str.beats.length === 5, u.text);
const b2 = { ...board, hooks: [...board.hooks, ...u.json.hooks], strs: [...board.strs, u.json.str], plan: [...board.plan, u.json.plan] }; ok("board with a filled-in template saves", (await a("/api/boards/b1", { method: "PUT", body: b2 })).status === 200);
ok("someone else can't use my template", (await b(`/api/templates/${link.json.id}`, { body: { board: "b1" } })).status === 404);
ok("templates list, newest first", (await a("/api/templates")).json[0].id === link.json.id);
await a(`/api/templates/${link.json.id}`, { method: "DELETE" }); ok("template deletes", (await a("/api/templates")).json.length === 3);

await a("/api/me", { method: "PUT", body: { style: "Teal captions, lo-fi" } }); await a("/api/more", { body: { board: "b1" } }); ok("your editing style reaches Claude", (await seen()).claude.at(-1).text.includes("Teal captions, lo-fi"));
await mode({ tiktok: 500 }); const part = (await b("/api/research", { body: { topic: "Budget travel" } })).lines(); ok("one site down: search still finishes and says so", part.at(-1).t === "done" && /TikTok didn't answer/.test(part.find((e) => e.t === "vids").note), part.map((e) => e.t));
await mode({ scrape: 402 }); const poor = (await a("/api/research", { body: { topic: "Another topic" } })).lines().at(-1); ok("out of credits: owner is told what to fix", /out of credits/.test(poor.error), poor);
const poorB = (await b("/api/research", { body: { topic: "Another topic" } })).lines().at(-1); ok("out of credits: others see a plain message", poorB.error === "Video search isn't working right now.", poorB);
await mode({ claude: 400 }); const cl = (await a("/api/research", { body: { topic: "Another topic" } })).lines().at(-1); ok("Claude failing gives a plain message", cl.t === "error" && /Claude didn't finish/.test(cl.error), cl);
await mode({}); const meA = (await a("/api/me")).json; ok("failed searches don't count", meA.used.search.used === 2, meA.used);
const race = await Promise.all(Array.from({ length: 7 }, () => a("/api/research", { body: { topic: "Race" } }))); ok("monthly limit holds when many start at once", race.filter((x) => x.status === 200).length === 4 && race.filter((x) => x.status === 429).length === 3, race.map((x) => x.status));
const tries = []; for (let i = 0; i < 10; i++) tries.push((await user()("/api/auth/sign-in/email", { body: { email: `ada-${id}@example.com`, password: "wrong wrong wrong" }, head: { "x-forwarded-for": "10.9.9.9" } })).status); ok("password guessing is slowed down", tries[0] === 401 && tries.at(-1) === 429, tries);
console.log(fails ? `${fails} FAILED` : "all passed"); process.exit(fails ? 1 : 0);
