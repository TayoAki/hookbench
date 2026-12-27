// Runs in the browser on youtube.com, not in Node. Paste it in, then: await usual(["videoId", ...])
// It returns each video's outlier score parts, plus every Short from those creators for a forecast. See "Scores" in CLAUDE.md.
async function usual(ids) {
  const get = async (u) => (await fetch(u)).text(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const walk = (o, f) => { if (o && typeof o === "object") { f(o); for (const k in o) walk(o[k], f); } };
  const views = (s) => { const m = (s || "").replace(/,/g, "").match(/([\d.]+)\s*(K|M|B|thousand|million|billion)?\s*views?/i); return m ? Math.round(+m[1] * ({ k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, b: 1e9, billion: 1e9 }[(m[2] || "").toLowerCase()] || 1)) : /no views/i.test(s) ? 0 : null; };
  const middle = (a) => { const b = [...a].sort((x, y) => x - y), n = b.length; return n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2; };
  // One page of a creator's Shorts, newest first. Follow the first "load more" link only: the second belongs to something else.
  const page = (j, out) => { let next = null; walk(j, (o) => { const s = o.shortsLockupViewModel; if (s) { const id = (s.entityId || "").replace("shorts-shelf-item-", ""); if (!out.some((x) => x.id === id)) out.push({ id, n: views(s.accessibilityText.split(", ").pop()), title: s.overlayMetadata?.primaryText?.content || "" }); } if (!next && o.continuationItemRenderer) walk(o.continuationItemRenderer, (q) => { next ||= q.continuationCommand?.token; }); }); return next; };
  const info = {}, creators = {}, week = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  for (const id of ids) { const t = await get("/watch?v=" + id); info[id] = { by: t.match(/"externalChannelId":"([^"]+)"/)?.[1], on: t.match(/"publishDate":"([^"]+)"/)?.[1].slice(0, 10) }; await wait(200); }
  for (const by of new Set(Object.values(info).map((x) => x.by))) {
    const mine = ids.filter((id) => info[id].by === by), out = [], context = ytcfg.get("INNERTUBE_CONTEXT");
    let next = page(JSON.parse((await get(`/channel/${by}/shorts`)).match(/var ytInitialData = (\{.*?\});<\/script>/s)[1]), out);
    const enough = () => out.length >= 140 && mine.every((id) => { const i = out.findIndex((x) => x.id === id); return i >= 0 && out.length > i + 30; });
    for (let i = 0; next && i < 70 && !enough(); i++) { const had = out.length; next = page(await (await fetch("/youtubei/v1/browse?prettyPrint=false", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ context, continuation: next }) })).json(), out); if (out.length === had) break; await wait(300); }
    const young = new Set([...(await get("/feeds/videos.xml?channel_id=" + by)).matchAll(/<yt:videoId>([^<]+)<\/yt:videoId>[\s\S]*?<published>([^<]+)</g)].filter((m) => m[2].slice(0, 10) > week).map((m) => m[1]));
    creators[by] = out.reverse().filter((x) => x.n != null && !young.has(x.id)); // oldest first
  }
  const norm = {};
  for (const id of ids) {
    const L = creators[info[id].by].map((x) => x.n), i = creators[info[id].by].findIndex((x) => x.id === id), b = L.slice(Math.max(0, i - 20), i);
    norm[id] = { on: info[id].on };
    if (i < 0 || b.length < 5) continue;
    Object.assign(norm[id], { avg: Math.round(b.reduce((s, x) => s + x, 0) / b.length), of: b.length, mid: +(L[i] / (middle(b) || 1)).toFixed(1) });
    if (i >= 8) norm[id].fb = middle(L.slice(i - 8, i));
    if (i + 8 < L.length) norm[id].fa = middle(L.slice(i + 1, i + 9));
  }
  return { norm, creators };
}
