// Stand-ins for ScrapeCreators and Claude. They answer in the documented formats, so the whole app runs without spending anything.
// Start with: node test/stand-ins.mjs, then set SCRAPECREATORS_URL=http://127.0.0.1:4801 and ANTHROPIC_BASE_URL=http://127.0.0.1:4802
import http from "node:http";

export const seen = { scrape: [], claude: [], mode: {} };
const send = (res, status, body, type = "application/json") => { res.writeHead(status, { "content-type": type }); res.end(typeof body === "string" ? body : JSON.stringify(body)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (x) => ({ success: true, credits_remaining: 9000, credits_charged: 1, ...x });

const short = (i, q) => ({ type: "short", id: `yt${String(i).padStart(9, "0")}`, url: `https://www.youtube.com/watch?v=yt${String(i).padStart(9, "0")}`, title: `${q} idea number ${i} #shorts`, thumbnail: "", channel: { id: `UC${i % 9}`, title: `Creator ${i % 9}`, handle: `creator${i % 9}`, thumbnail: "" }, viewCountText: "", viewCountInt: 900000 - i * 31000, lengthSeconds: 40, badges: [] });
const tok = (i, q, extra = {}) => ({ aweme_id: String(7499229683859426000n + BigInt(i)), desc: `${q} on TikTok ${i}`, statistics: { play_count: 500000 - i * 20000 }, author: { unique_id: `tok${i}`, nickname: `Tok ${i}`, follower_count: 4000 + i * 900 }, video: { duration: 32874 }, ...extra });
const cues = [["I was packing the wrong lunch for", 0, 1.9], ["three years.", 1.9, 3.1], ["Here is what twelve hours on your feet really needs.", 3.2, 7.4], ["First, something you can eat in two minutes.", 7.6, 11], ["Second, protein you don't have to heat.", 11.2, 15.5], ["Third, a snack for three in the morning.", 15.7, 20.2], ["Since I switched, I stopped raiding the vending machine.", 20.4, 26], ["Comment LUNCH and I'll send you my list.", 26.3, 30]];

const scrape = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x"), q = Object.fromEntries(u.searchParams);
  seen.scrape.push(u.pathname + "?" + u.searchParams);
  if (req.headers["x-api-key"] !== "test-scrape") return send(res, 401, { error: "bad key" });
  if (seen.mode.scrape) return send(res, seen.mode.scrape, { error: "forced" });
  await sleep(seen.mode.slow ?? 60);
  const base = q.query ? [...q.query].reduce((a, c) => a + c.charCodeAt(0), 0) % 7 : 0;
  switch (u.pathname) {
    case "/v1/youtube/search": return send(res, 200, ok({ videos: [], channels: [], playlists: [], lives: [], shelves: [], shorts: Array.from({ length: 16 }, (_, i) => short(i + base, q.query)) }));
    case "/v1/youtube/channel": return send(res, 200, ok({ name: "x", subscriberCount: 3000 + Number(q.channelId.slice(2)) * 21000 }));
    case "/v1/youtube/video": return send(res, 200, ok({ id: q.url.split("/").at(-1), title: "Pasted video #viral", viewCountInt: 700000, durationMs: 31000, channel: { id: "UC3", title: "Pasted Creator", handle: "pasted" } }));
    case "/v1/youtube/video/transcript": return send(res, 200, q.url.endsWith("000000002") ? ok({ transcript: null, transcript_only_text: null }) : ok({ transcript: cues.map(([text, s, e]) => ({ text, startMs: String(s * 1000), endMs: String(e * 1000), startTimeText: "0:00" })) }));
    case "/v1/tiktok/search/keyword": if (seen.mode.tiktok) return send(res, seen.mode.tiktok, {}); return send(res, 200, ok({ cursor: 30, search_item_list: [...Array.from({ length: 5 }, (_, i) => ({ aweme_info: tok(i, q.query) })), tok(5, q.query), tok(6, q.query, { image_post_info: {} })] }));
    case "/v1/tiktok/video/transcript": return send(res, 200, ok({ transcript_with_timestamp: null, transcript: "WEBVTT\n\n" + cues.map(([t, s, e]) => `00:00:${s.toFixed(3).padStart(6, "0")} --> 00:00:${e.toFixed(3).padStart(6, "0")}\n${t}`).join("\n\n") }));
    case "/v2/instagram/reels/search": return send(res, 200, ok({ reels: Array.from({ length: 9 }, (_, i) => ({ shortcode: `IG${i}code`, caption: `${q.query} reel ${i}`, like_count: 9000 - i * 500, is_video: true, owner: { username: `gram${i}`, follower_count: 2000 + i * 1500 } })) }));
    case "/v1/instagram/post": { const i = Number(q.url.match(/IG(\d)code/)?.[1] ?? 0); return send(res, 200, ok({ data: { xdt_shortcode_media: { shortcode: `IG${i}code`, video_play_count: 160000 - i * 9000, video_view_count: 0, video_duration: 28.4, owner: { username: `gram${i}`, edge_followed_by: { count: 2000 + i * 1500 } }, edge_media_to_caption: { edges: [{ node: { text: `reel ${i}` } }] } } } })); }
    case "/v2/instagram/media/transcript": return send(res, 200, ok({ transcripts: [{ id: "1", text: cues.map((c) => c[0]).join(" "), transcript_with_timestamp: cues.map(([text, start, end]) => ({ start, end, text })) }] }));
    case "/v1/reddit/search": return send(res, 200, ok({ posts: Array.from({ length: 8 }, (_, i) => ({ title: `${q.query}: what do you all do? ${i}`, url: `https://www.reddit.com/r/nursing/comments/${base}${i}/x/`, subreddit: "nursing", score: 10 })), after: null }));
  }
  send(res, 404, {});
});

const list = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
function answer(keys, text) {
  const has = (...k) => k.every((x) => keys.includes(x));
  if (has("subtopics")) return { subtopics: ["Night shift snacks", "Packing for three shifts", "Two-minute meals", "Protein without heating", "Budget lunches", "Eating after a shift"] };
  if (has("questions")) return { questions: list(5, (i) => ({ q: `Real question ${i} <b>bold</b>?`, post: i < 5 ? i : null })) };
  if (has("opens")) return { opens: [{ id: "c1", says: "Admits a mistake, then promises the fix" }, { id: "nope", says: "x" }], verbal: list(4, (i) => ({ text: `Verbal hook ${i}`, from: i < 3 ? `c${i}` : null })), written: list(4, (i) => ({ text: `Written hook ${i}`, from: "c2" })), visual: list(4, (i) => ({ text: `Visual hook ${i}`, from: "c99" })), structures: list(4, (i) => ({ name: `Structure ${i}`, beats: ["Name it", "Show it", "Fix it", "Ask"], from: "c1" })) };
  if (has("beats", "kind")) return { name: "Mistake, then three fixes", kind: "Educational", when: "When you can admit a mistake your audience still makes", topic: "Lunches for long hospital shifts", value: "Pack food that needs two minutes and no microwave", angle: "Common mistake", verbal: "I was [doing something] wrong for [time]", written: "Stop [common mistake]", visual: "Hold up [the wrong thing], then drop it", cta: "Comment [WORD] and I'll send [the list]", format: "Visual", editing: "Cut on each fix. Bold captions.", beats: [{ line: 1, label: "Hook", does: "Admits a mistake the viewer makes", fill: "I was [doing something] wrong for [time]." }, { line: 2, label: "Promise", does: "Says what they'll get", fill: "Here's what [situation] really needs." }, { line: 3, label: "Fix 1", does: "Gives a quick win", fill: "First, [quick fix]." }, { line: 5, label: "Fix 3", does: "Ends the list", fill: "Third, [last fix]." }, { line: 99, label: "Ask", does: "Trades a comment for the list", fill: "Comment [WORD] and I'll send [the list]." }] };
  if (has("script")) return { title: "The lunch I packed wrong", type: "story", topic: "Lunch for night shifts", verbal: "I packed the wrong lunch for [your number] years", written: "Stop packing this", visual: "Drop a salad in the bin", value: "Pack food you can finish in two minutes", cta: "Comment LUNCH for my list", format: "Visual", editing: "Cut on each fix. Teal captions.", script: [{ label: "Hook", text: "I packed the wrong lunch for [your number] years." }, { label: "Ask", text: "Comment LUNCH for my list." }] };
  const ids = [...new Set([...text.matchAll(/"id":(\d+)/g)].map((m) => Number(m[1])))];
  if (/"fits"/.test(keys.join()) || ids.length) return { videos: ids.map((id) => ({ id, fits: id % 11 !== 0, title: `What happens in video ${id}`, caption: `Caption ${id}` })) };
  const n = Number(text.match(/Make exactly (\d+)/)?.[1] ?? 6);
  return { videos: list(n, (i) => ({ title: `Planned video ${i}`, type: ["edu", "story", "auth"][i % 3], angle: "Tip", verbal: `v${(i % 4) + 1}`, written: "w9", visual: "s2", structure: "t2", value: "Pack three meals in one hour", cta: "Save this", format: "Voiceover", editing: "Cut every 2 seconds. White captions." })) };
}
const claude = http.createServer(async (req, res) => {
  let body = ""; for await (const c of req) body += c;
  const d = JSON.parse(body), text = d.messages[0].content, schema = d.output_config?.format?.schema;
  seen.claude.push({ model: d.model, effort: d.output_config?.effort, schema: !!schema, text, system: d.system });
  if ((req.headers["x-api-key"] ?? req.headers.authorization?.replace("Bearer ", "")) !== "test-claude") return send(res, 401, { type: "error", error: { type: "authentication_error", message: "bad key" } });
  if (seen.mode.claude) return send(res, seen.mode.claude, { type: "error", error: { type: "api_error", message: "forced" } });
  await sleep(seen.mode.slow ?? 120);
  const msg = { id: "msg_1", type: "message", role: "assistant", model: d.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } };
  if (!d.stream) return send(res, 200, { ...msg, stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(answer(Object.keys(schema.properties), text)) }] });
  res.writeHead(200, { "content-type": "text/event-stream" });
  const ev = (type, x) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...x })}\n\n`);
  ev("message_start", { message: msg }); ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
  for (const t of ["HOOK\n", "Verbal hook 1.\n\n", "FIX\n", "Do [your step].\n\n", "CTA\n", "Save this."]) { ev("content_block_delta", { index: 0, delta: { type: "text_delta", text: t } }); await sleep(60); }
  ev("content_block_stop", { index: 0 }); ev("message_delta", { delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 9 } }); ev("message_stop", {}); res.end();
});
// Lets a test change how the stand-ins behave, and read what they were asked.
const control = http.createServer(async (req, res) => { let b = ""; for await (const c of req) b += c; if (req.method === "POST") { seen.mode = JSON.parse(b || "{}"); if (seen.mode.clear) { seen.scrape = []; seen.claude = []; } } send(res, 200, seen); });

if (import.meta.url === `file://${process.argv[1]}`) { scrape.listen(4801); claude.listen(4802); control.listen(4803); console.log("stand-ins ready"); }
