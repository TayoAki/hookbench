import { sql } from "./db";
import { Trouble } from "./trouble";

export type Plat = "Shorts" | "TikTok" | "Reels";
export type Found = { plat: Plat; vid: string; url: string; who: string; handle: string; text: string; views: number | null; foll: number | null; secs: number | null };
export type Part = { s: number; e: number; t: string };
export type Post = { title: string; url: string; sub: string };

/** One run's calls to ScrapeCreators. Counts what they cost. */
export class Scraper {
  credits = 0;
  constructor(private signal?: AbortSignal) {}

  async get(path: string, params: Record<string, string>): Promise<any> {
    const key = process.env.SCRAPECREATORS_API_KEY;
    if (!key) throw new Trouble("Video search isn't set up yet.", 503, "Add SCRAPECREATORS_API_KEY in Vercel, then redeploy.");
    const url = `${process.env.SCRAPECREATORS_URL ?? "https://api.scrapecreators.com"}${path}?${new URLSearchParams(params)}`;
    for (let go = 0; ; go++) {
      let res: Response;
      try {
        const timeout = AbortSignal.timeout(45_000);
        res = await fetch(url, { headers: { "x-api-key": key }, signal: this.signal ? AbortSignal.any([this.signal, timeout]) : timeout, cache: "no-store" });
      } catch (e) {
        if (this.signal?.aborted) throw e;
        if (go < 1) continue;
        throw new Trouble("Video search didn't answer. Try again in a minute.", 502);
      }
      if (res.ok) {
        const d = await res.json();
        this.credits += typeof d.credits_charged === "number" ? d.credits_charged : 1;
        return d;
      }
      if (res.status === 401 || res.status === 403) throw new Trouble("Video search isn't working right now.", 503, "ScrapeCreators refused the key. Check SCRAPECREATORS_API_KEY in Vercel.");
      if (res.status === 402) throw new Trouble("Video search isn't working right now.", 503, "The ScrapeCreators account is out of credits.");
      if (res.status === 404) return {};
      if ((res.status === 429 || res.status >= 500) && go < 2) {
        await new Promise((r) => setTimeout(r, 900 * (go + 1)));
        continue;
      }
      throw new Trouble("Video search is busy. Try again in a minute.", 502, `ScrapeCreators answered ${res.status} for ${path}.`);
    }
  }
}

const n = (v: unknown) => (Number(v) > 0 ? Math.round(Number(v)) : null);
const str = (v: unknown, max = 300) => String(v ?? "").trim().slice(0, max);
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const secs = (v: unknown) => (n(v) == null ? null : Number(v) > 1000 ? Math.round(Number(v) / 1000) : Math.round(Number(v)));

export async function some<T, R>(items: T[], at: number, run: (x: T) => Promise<R>) {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(at, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await run(items[k]); }
  }));
  return out;
}

/** Follower counts move slowly, so one lookup serves everyone for three days. */
async function followers(sc: Scraper, plat: Plat, handle: string, look: () => Promise<number | null>) {
  if (!handle) return null;
  const key = handle.toLowerCase();
  const [hit] = await sql<{ followers: string }>("select followers from creator where plat = $1 and handle = $2 and checked_at > now() - interval '3 days'", [plat, key]);
  if (hit) return Number(hit.followers);
  const count = await look();
  if (count) await sql("insert into creator (plat, handle, followers) values ($1, $2, $3) on conflict (plat, handle) do update set followers = $3, checked_at = now()", [plat, key, count]);
  return count;
}

const channel = (c: any) => str(c?.id) || str(c?.handle).replace(/^@/, "");
const subscribers = (sc: Scraper, c: any) =>
  followers(sc, "Shorts", channel(c), async () => n((await sc.get("/v1/youtube/channel", c?.id ? { channelId: str(c.id) } : { handle: str(c?.handle).replace(/^@/, "") })).subscriberCount));

export async function shorts(sc: Scraper, queries: string[], keep = 14): Promise<Found[]> {
  const pages = await Promise.all(queries.map((query) => sc.get("/v1/youtube/search", { query, type: "shorts" })));
  const seen = new Set<string>();
  const items = pages.flatMap((p) => list(p.shorts)).filter((v) => v?.id && v.channel && n(v.viewCountInt) && !seen.has(v.id) && seen.add(v.id));
  items.sort((a, b) => b.viewCountInt - a.viewCountInt);
  const by = new Map<string, number>();
  const pick = items.filter((v) => { const c = channel(v.channel), k = by.get(c) ?? 0; by.set(c, k + 1); return k < 3; });
  // Take from across the range. The biggest counts often belong to the biggest channels, which rarely beat 5x.
  const spread = pick.length <= keep ? pick : Array.from({ length: keep }, (_, i) => pick[Math.floor((i * pick.length) / keep)]);
  return some(spread, 5, async (v) => ({
    plat: "Shorts" as const, vid: str(v.id, 40), url: `https://www.youtube.com/shorts/${str(v.id, 40)}`, who: str(v.channel.title, 60) || "Unknown creator", handle: str(v.channel.handle, 80),
    text: str(v.title), views: n(v.viewCountInt), foll: await subscribers(sc, v.channel), secs: n(v.lengthSeconds),
  }));
}

const tiktok = (x: any): Found | null => {
  const a = x?.aweme_info ?? x;
  if (!a?.aweme_id || a.image_post_info || !a.author) return null; // photo posts have no script to learn from
  const handle = str(a.author.unique_id, 80);
  return { plat: "TikTok", vid: str(a.aweme_id, 40), url: `https://www.tiktok.com/@${handle}/video/${str(a.aweme_id, 40)}`, who: str(a.author.nickname, 60) || handle, handle, text: str(a.desc), views: n(a.statistics?.play_count), foll: n(a.author.follower_count), secs: secs(a.video?.duration) };
};

export async function tiktoks(sc: Scraper, queries: string[]): Promise<Found[]> {
  const pages = await Promise.all(queries.map((query) => sc.get("/v1/tiktok/search/keyword", { query, sort_by: "relevance", date_posted: "all-time" })));
  const seen = new Set<string>();
  return pages.flatMap((p) => list(p.search_item_list ?? p.aweme_list)).map(tiktok).filter((v): v is Found => !!v && !seen.has(v.vid) && !!seen.add(v.vid));
}

const reel = (m: any, foll?: unknown): Found | null => {
  if (!m?.shortcode) return null;
  const handle = str(m.owner?.username, 80);
  return { plat: "Reels", vid: str(m.shortcode, 40), url: `https://www.instagram.com/reel/${str(m.shortcode, 40)}/`, who: handle || "Unknown creator", handle,
    text: str(m.edge_media_to_caption?.edges?.[0]?.node?.text ?? m.caption), views: n(m.video_play_count) ?? n(m.video_view_count), foll: n(foll) ?? n(m.owner?.edge_followed_by?.count) ?? n(m.owner?.follower_count), secs: secs(m.video_duration) };
};

/** Instagram's search has likes but no views, so the most-liked reels each get one more lookup. */
export async function reels(sc: Scraper, query: string, keep = 6): Promise<Found[]> {
  const items = list((await sc.get("/v2/instagram/reels/search", { query })).reels).filter((r) => r?.shortcode && r.is_video !== false);
  items.sort((a, b) => (b.like_count ?? 0) - (a.like_count ?? 0));
  const out = await some(items.slice(0, keep), 3, async (r) => {
    const full = await sc.get("/v1/instagram/post", { url: `https://www.instagram.com/reel/${r.shortcode}/` }).catch((e) => { if (e instanceof Trouble && e.status === 503) throw e; return {}; });
    return reel(full?.data?.xdt_shortcode_media ?? r, r.owner?.follower_count);
  });
  return out.filter((v): v is Found => !!v);
}

export async function questions(sc: Scraper, queries: string[]): Promise<Post[]> {
  const pages = await Promise.all(queries.map((query) => sc.get("/v1/reddit/search", { query, sort: "relevance", timeframe: "all", trim: "true" })));
  const seen = new Set<string>();
  return pages.flatMap((p) => list(p.posts)).flatMap((p) => {
    const url = str(p.url ?? p.permalink, 400).replace(/^\//, "https://www.reddit.com/");
    if (!/^https:\/\/(www\.|old\.)?reddit\.com\//.test(url) || seen.has(url) || !p.title) return [];
    seen.add(url);
    return [{ title: str(p.title, 200), url, sub: str(p.subreddit, 40).replace(/^r\//, "") }];
  });
}

/** Works out which platform a pasted link belongs to. Anything else is refused, so the server never fetches a stranger's address. */
export function readLink(raw: string): { plat: Plat; url: string } {
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`); } catch { throw new Trouble("That doesn't look like a link."); }
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, ""), path = u.pathname;
  if (host === "youtu.be" || host === "youtube.com") {
    const id = host === "youtu.be" ? path.slice(1) : (path.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1] ?? u.searchParams.get("v") ?? "");
    if (/^[\w-]{6,20}$/.test(id)) return { plat: "Shorts", url: `https://www.youtube.com/shorts/${id}` };
  }
  if (host === "instagram.com") {
    const code = path.match(/^\/(?:[\w.]+\/)?(?:reel|reels|p|tv)\/([\w-]+)/)?.[1];
    if (code) return { plat: "Reels", url: `https://www.instagram.com/reel/${code}/` };
  }
  if (host === "tiktok.com") {
    const m = path.match(/^\/@([\w.-]+)\/video\/(\d+)/);
    if (m) return { plat: "TikTok", url: `https://www.tiktok.com/@${m[1]}/video/${m[2]}` };
    if (/^\/t\/\w+\/?$/.test(path)) return { plat: "TikTok", url: `https://www.tiktok.com${path}` };
  }
  if ((host === "vm.tiktok.com" || host === "vt.tiktok.com") && /^\/\w+\/?$/.test(path)) return { plat: "TikTok", url: `https://${host}${path}` };
  throw new Trouble("Paste a link to one YouTube Short, TikTok or Instagram Reel.");
}

export async function lookUp(sc: Scraper, raw: string): Promise<Found> {
  const { plat, url } = readLink(raw);
  let v: Found | null = null;
  if (plat === "Shorts") {
    const d = await sc.get("/v1/youtube/video", { url });
    if (d.id) v = { plat, vid: str(d.id, 40), url: `https://www.youtube.com/shorts/${str(d.id, 40)}`, who: str(d.channel?.title, 60) || "Unknown creator", handle: str(d.channel?.handle, 80), text: str(d.title), views: n(d.viewCountInt), foll: d.channel ? await subscribers(sc, d.channel) : null, secs: secs(d.durationMs) };
  } else if (plat === "TikTok") {
    const d = (await sc.get("/v2/tiktok/video", { url })).aweme_detail;
    if (d?.image_post_info) throw new Trouble("That TikTok is a photo slideshow, so there's no script to turn into a template.");
    v = tiktok(d);
  } else v = reel((await sc.get("/v1/instagram/post", { url })).data?.xdt_shortcode_media);
  if (!v) throw new Trouble("That video didn't come up. It may be private or deleted.", 404);
  return v;
}

const clock = (t: string) => t.split(":").reduce((a, x) => a * 60 + Number(x.replace(",", ".")), 0);
export function readVtt(text: string): Part[] {
  return text.split(/\r?\n\r?\n/).flatMap((cue) => {
    const m = cue.match(/((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)[^\n]*\n([\s\S]+)/);
    return m ? [{ s: clock(m[1]), e: clock(m[2]), t: m[3].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() }] : [];
  }).filter((p) => p.t);
}

/** What is said and when. Empty when a video has no words. */
export async function transcript(sc: Scraper, v: { plat: string; url: string }): Promise<Part[]> {
  const [hit] = await sql<{ parts: Part[] }>("select parts from transcript where url = $1", [v.url]);
  if (hit) return hit.parts;
  let parts: Part[] = [];
  const timed = (a: unknown) => list(a).map((x) => ({ s: Number(x.start) || 0, e: Number(x.end) || 0, t: str(x.text, 500) }));
  if (v.plat === "Shorts") {
    const d = await sc.get("/v1/youtube/video/transcript", { url: v.url });
    parts = list(d.transcript).map((x) => ({ s: Number(x.startMs) / 1000 || 0, e: Number(x.endMs) / 1000 || 0, t: str(x.text, 500) }));
  } else if (v.plat === "TikTok") {
    const d = await sc.get("/v1/tiktok/video/transcript", { url: v.url, use_ai_as_fallback: "true" });
    parts = list(d.transcript_with_timestamp).length ? timed(d.transcript_with_timestamp) : /-->/.test(d.transcript ?? "") ? readVtt(d.transcript) : d.transcript ? [{ s: 0, e: 0, t: str(d.transcript, 6000) }] : [];
  } else {
    const t = list((await sc.get("/v2/instagram/media/transcript", { url: v.url })).transcripts)[0];
    parts = list(t?.transcript_with_timestamp).length ? timed(t.transcript_with_timestamp) : t?.text ? [{ s: 0, e: 0, t: str(t.text, 6000) }] : [];
  }
  parts = parts.filter((p) => p.t).slice(0, 400);
  if (parts.length) await sql("insert into transcript (url, parts) values ($1, $2) on conflict (url) do nothing", [v.url, JSON.stringify(parts)]);
  return parts;
}
