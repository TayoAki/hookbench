// Makes and tests the forecast for one board. It needs no packages, so it runs in Node or pasted into a browser tab.
//   node scripts/forecast.js creators.json scripts/topics/nurses.json scripts/topics/hooks.json skip.json > model.json
// creators: { creator: [[id, views, title], ...newest first] }. Keep that file out of this repo, since it has names and titles in it.
// skip: ids to learn nothing from: videos found by searching (they're hits by design), and anything under 7 days old. They still count toward averages.
async function forecast(G, topic, hooks, skip, tell = () => {}) {
  const TH = [0.1, 0.25, 0.5, 1, 2, 5, 10], FOLDS = 10, LAMBDA = 100, CAP = 60, NEAR = 2;
  const rx = (s) => new RegExp(s, "i"), about = Object.values(topic.about).map(rx), names = Object.keys(topic.about);
  const HK = Object.values(hooks).map(rx), IDS = Object.keys(topic.ideas);
  const ideas = IDS.map((k) => { const i = topic.ideas[k], all = i.all.map((s) => s[0] === "@" ? about[names.indexOf(s.slice(1))] : rx(s)), not = i.not && rx(i.not); return (t) => all.every((r) => r.test(t)) && !(not && not.test(t)); });
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length, lg = (x) => Math.log10(Math.max(x, 1)), rest = () => new Promise((r) => setTimeout(r, 0));
  // How alike two titles are, from 0 to 1, by the words they share
  const DULL = new Set("a an the and or of to in on for with my your me i is it this that at as be are was so but you we".split(" "));
  const wordsOf = (t) => [...new Set(t.toLowerCase().split(/[^a-z0-9']+/).filter((w) => w.length > 1 && !DULL.has(w)))];
  const alike = (a, b) => { if (a.length < 2 || b.length < 2) return 0; const k = a.filter((w) => b.includes(w)).length; return k / (a.length + b.length - k); };
  // One row per video: what it's about, its hook, the account around it, how the last few videos did, and whether it's a remake
  const R = [];
  for (const ch in G) {
    const past = []; // this creator's scored videos so far, oldest first
    const a = [...G[ch]].reverse();
    a.forEach(([id, views, title], i) => {
      const prev = a.slice(Math.max(0, i - 20), i).map((x) => x[1]).reverse();
      if (prev.length < 5) return;
      const avg = Math.max(mean(prev), 1), g = prev.map(lg), mg = mean(g), sorted = [...prev].sort((x, y) => x - y), n = sorted.length;
      const med = n % 2 ? sorted[n >> 1] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2, head = title.split(" #")[0].trim();
      const f = HK.map((r) => +r.test(head)), q = ideas.map((t) => +t(title)), ab = about.map((r) => +r.test(title)), s = views / avg, l = Math.log10(Math.max(s, 0.003));
      const on = q.some(Boolean) || ab.every(Boolean), sz = Math.log10(Math.max(avg, 30)) - 3.7, skew = lg(med) - lg(avg), sd = Math.sqrt(mean(g.map((x) => (x - mg) ** 2))), words = wordsOf(head);
      const r = { ch, s, words, f, q, on, skew, form: lg(mean(prev.slice(0, 5))) - lg(avg), sd, known: past.length >= 5 };
      if (r.known) {
        const recent = past.slice(-40), last = recent.at(-1).s, hits3 = recent.slice(-3).filter((p) => p.s >= 2).length;
        let twin = 0, twinScore = 0; for (const p of recent) { const k = alike(words, p.words); if (k > twin || (k === twin && p.s > twinScore)) { twin = k; twinScore = p.s; } }
        const again = twin >= 0.5;
        r.heat = [+(last >= 2), Math.max(-3, Math.min(3, Math.log2(Math.max(last, 0.05)))) / 2, hits3 / 2, +(hits3 >= 2), +recent.slice(-10).some((p) => p.s >= 2), +(again && twinScore >= 2), +(again && twinScore < 1), +(again && twinScore >= 5)];
        r.x = [1, ...f, ...q, ...ab, +ab.every(Boolean), sz, sz * sz, skew, r.form, sd, sd * skew, ...r.heat];
      }
      past.push(r);
      if (r.known && !skip.has(id) && avg >= 30) R.push(r); // under 30 views, one view swings the score
    });
  }
  const solve = (A, p) => { for (let j = 0; j < p; j++) { const d = A[j][j] || 1e-9; for (let k = j; k <= p; k++) A[j][k] /= d; for (let i = 0; i < p; i++) if (i !== j) { const m = A[i][j]; if (m) for (let k = j; k <= p; k++) A[i][k] -= m * A[j][k]; } } return A.map((r) => r[p]); };
  // The chance of reaching t times the usual. Everything but the first number is pulled toward zero, no creator counts for more than CAP videos,
  // and videos on the topic count NEAR times.
  const fit = (rows, t) => {
    const n = {}; for (const r of rows) n[r.ch] = (n[r.ch] || 0) + 1;
    const w = rows.map((r) => Math.min(n[r.ch], CAP) / n[r.ch] * (r.on ? NEAR : 1)), y = rows.map((r) => +(r.s >= t)), p = rows[0].x.length, W = w.reduce((a, b) => a + b, 0), m = y.reduce((s, v, i) => s + v * w[i], 0) / W;
    let b = new Array(p).fill(0); b[0] = Math.log(m / (1 - m));
    for (let it = 0; it < 8; it++) {
      const A = Array.from({ length: p }, () => new Float64Array(p + 1));
      rows.forEach((r, i) => { let e = 0; const nz = []; for (let j = 0; j < p; j++) if (r.x[j]) { nz.push(j); e += r.x[j] * b[j]; } const q = 1 / (1 + Math.exp(-e)), v = w[i] * Math.max(q * (1 - q), 1e-4), g = w[i] * (y[i] - q); for (const j of nz) { A[j][p] += g * r.x[j]; const u = v * r.x[j]; for (const k of nz) A[j][k] += u * r.x[k]; } });
      for (let j = 1; j < p; j++) { A[j][j] += LAMBDA; A[j][p] -= LAMBDA * b[j]; }
      const d = solve(A, p); b = b.map((v, j) => v + d[j]); if (Math.max(...d.map(Math.abs)) < 1e-4) break;
    }
    return b;
  };
  const chance = (b, r) => 1 / (1 + Math.exp(-r.x.reduce((s, v, j) => s + v * b[j], 0)));
  // The test: every creator is forecast by models that never saw them, on videos about the topic. No creator counts for more than 15.
  const creators = [...new Set(R.map((r) => r.ch))], fold = Object.fromEntries(creators.map((c, i) => [c, i % FOLDS])), pts = [];
  for (let k = 0; k < FOLDS; k++) {
    const learn = R.filter((r) => fold[r.ch] !== k), b2 = fit(learn, 2); await rest(); const b5 = fit(learn, 5); await rest();
    const near = learn.filter((r) => r.on), n = {}; for (const r of near) n[r.ch] = (n[r.ch] || 0) + 1;
    const ww = near.map((r) => Math.min(n[r.ch], 15) / n[r.ch]), avg = near.reduce((s, r, i) => s + ww[i] * (r.s >= 2), 0) / ww.reduce((a, c) => a + c, 0);
    for (const r of R) if (fold[r.ch] === k && r.on) pts.push({ c: r.ch, s: r.s, p2: chance(b2, r), p5: chance(b5, r), flat: avg });
    tell(`tested ${k + 1} of ${FOLDS}`);
  }
  const grade = (P) => {
    const n = {}; for (const x of P) n[x.c] = (n[x.c] || 0) + 1;
    const w = (x) => Math.min(n[x.c], 15) / n[x.c], sum = (a, f) => a.reduce((s, x) => s + w(x) * f(x), 0), T = sum(P, () => 1), miss = (k, t) => sum(P, (x) => (x[k] - (x.s >= t)) ** 2) / T;
    const auc = (k, t) => { let a = 0, N = 0; const z = P.filter((x) => x.s < t); for (const y of P) if (y.s >= t) for (const q of z) { const v = w(y) * w(q); a += v * (y[k] > q[k] ? 1 : y[k] === q[k] ? 0.5 : 0); N += v; } return a / N; };
    const groups = (a, k) => Array.from({ length: k }, (_, i) => a.slice(Math.floor(i * a.length / k), Math.floor((i + 1) * a.length / k)));
    const by = [...P].sort((a, b) => a.p2 - b.p2), pc = (a, f) => Math.round(100 * sum(a, f) / sum(a, () => 1));
    return { videos: P.length, creators: Object.keys(n).length, miss: +miss("p2", 2).toFixed(4), missIfAverage: +miss("flat", 2).toFixed(4), picks: +auc("p2", 2).toFixed(3), picks5x: +auc("p5", 5).toFixed(3), said: groups(by, 5).map((g) => [pc(g, (x) => x.p2), pc(g, (x) => x.s >= 2)]), topTenth: ((g) => [pc(g, (x) => x.p2), pc(g, (x) => x.s >= 2)])(by.slice(-Math.round(by.length / 10))) };
  };
  // Each hook style against the same creators' other videos, then each idea against their other videos on the topic. `luck` is how often shuffled hooks look at least this different.
  const by = (rows) => { const o = {}; for (const r of rows) (o[r.ch] ||= []).push(r); return Object.values(o); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const against = (pool, key, j, others, tries = 1000) => {
    const U = pool.map((a) => ({ hit: a.map((r) => +(r.s >= 2)), has: a.map((r) => r[key][j]), k: a.filter((r) => r[key][j]).length })).filter((u) => u.k && u.hit.length - u.k >= others);
    if (!U.length) return null;
    const gap = (mix) => { let a = 0, e = 0, W = 0; for (const u of U) { const n = u.hit.length, w = Math.min(u.k, 10) / u.k; let m = u.has; if (mix) { m = new Array(n).fill(0); for (let c = 0; c < u.k;) { const q = Math.floor(rnd() * n); if (!m[q]) { m[q] = 1; c++; } } } let y = 0, z = 0; for (let i = 0; i < n; i++) m[i] ? y += u.hit[i] : z += u.hit[i]; a += w * y; e += w * u.k * z / (n - u.k); W += w * u.k; } return [a / W, e / W]; };
    const [a, e] = gap(false); let same = 0; for (let i = 0; i < tries; i++) { const [x, y] = gap(true); if (Math.abs(x - y) >= Math.abs(a - e)) same++; }
    return { at: j, videos: U.reduce((s, u) => s + u.k, 0), creators: U.length, hit: Math.round(100 * a), rest: Math.round(100 * e), luck: +((same + 1) / (tries + 1)).toFixed(3) };
  };
  const everyone = by(R), onTopic = by(R.filter((r) => r.on)), styles = HK.map((_, j) => against(everyone, "f", j, 5)).filter(Boolean), bets = IDS.map((_, j) => against(onTopic, "q", j, 3));
  // Two kinds of video by the same creator, for creators who made both
  const inside = (A, B) => { const g = {}; for (const r of R) { const k = A(r) ? 0 : B(r) ? 1 : -1; if (k < 0) continue; const o = (g[r.ch] ||= [[0, 0], [0, 0]]); o[k][0] += +(r.s >= 2); o[k][1]++; } const u = Object.values(g).filter((o) => o[0][1] && o[1][1] >= 3), w = (o) => Math.min(o[0][1], 15), W = u.reduce((t, o) => t + w(o), 0), of = (k) => Math.round(100 * u.reduce((t, o) => t + w(o) * o[k][0] / o[k][1], 0) / W); return { videos: u.reduce((t, o) => t + o[0][1], 0), creators: u.length, hit: of(0), rest: of(1) }; };
  const plain = (r) => !r.heat[5] && !r.heat[6], heat = { afterHit: inside((r) => r.heat[0], (r) => !r.heat[0]), twoOfThree: inside((r) => r.heat[3], (r) => r.heat[2] === 0), remakeHit: inside((r) => r.heat[5], plain), remakeMiss: inside((r) => r.heat[6], plain) };
  const test = grade(pts), b = [];
  for (const t of TH) { b.push(fit(R, t).map((v) => +v.toFixed(3))); await rest(); }
  const near = R.filter((r) => r.on), mid = (k) => +[...near].sort((x, y) => x[k] - y[k])[near.length >> 1][k].toFixed(3);
  return { videos: R.length, creators: creators.length, at: TH, topics: IDS, b, typical: { skew: mid("skew"), form: mid("form"), sd: mid("sd"), heat: near[0].heat.map((_, i) => +mean(near.map((r) => r.heat[i])).toFixed(3)) }, test, heat, styles,
    ideas: Object.fromEntries(IDS.map((k, j) => { const a = R.filter((r) => r.q[j]); return [k, { n: a.length, creators: new Set(a.map((r) => r.ch)).size, hit: bets[j]?.hit, rest: bets[j]?.rest, luck: bets[j]?.luck }]; })) };
}
if (typeof process !== "undefined" && process.argv?.[1]?.endsWith("forecast.js")) import("node:fs").then(({ readFileSync }) => {
  const [g, t, h, s] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, "utf8")));
  return forecast(g, t, h, new Set(s), (m) => console.error(m)).then((r) => console.log(JSON.stringify(r)));
});
