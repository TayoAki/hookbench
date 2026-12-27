// Which pieces of a video go with hits? It compares each hit with a miss by the same creator from around the same time.
//   node scripts/parts.mjs pairs.json
// pairs: [{ c: "creator", hit: { long: 1, face: 0, ... }, miss: { ... } }]. Every piece is 1 or 0. Keep that file out of this repo.
// Label the first frames without knowing which are hits: shuffle them, write the labels down, and only then match them up.
import { readFileSync } from "node:fs";
const pairs = JSON.parse(readFileSync(process.argv[2], "utf8")), KEYS = Object.keys(pairs[0].hit), PULL = 4;
const n = {}; for (const p of pairs) n[p.c] = (n[p.c] || 0) + 1;
const D = pairs.map((p) => ({ c: p.c, w: Math.min(n[p.c], 3) / n[p.c], x: KEYS.map((k) => p.hit[k] - p.miss[k]) }));
let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sig = (x) => 1 / (1 + Math.exp(-x)), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const fit = (rows) => {
  let b = KEYS.map(() => 0);
  for (let it = 0; it < 30; it++) {
    const M = KEYS.map((_, i) => [...KEYS.map((_, j) => (i === j ? PULL : 0)), -PULL * b[i]]);
    for (const r of rows) { const q = sig(dot(r.x, b)); r.x.forEach((v, i) => { if (!v) return; M[i][KEYS.length] += r.w * (1 - q) * v; r.x.forEach((u, j) => { M[i][j] += r.w * q * (1 - q) * v * u; }); }); }
    M.forEach((row, j) => { const d = row[j]; for (let k = j; k < row.length; k++) row[k] /= d; M.forEach((o, i) => { if (i !== j) { const m = o[j]; for (let k = j; k < o.length; k++) o[k] -= m * row[k]; } }); });
    b = b.map((v, i) => v + M[i][KEYS.length]);
  }
  return b;
};
// The test: how often the pieces pick the hit out of a pair, for creators left out of the learning. A coin flip gets 50.
const creators = Object.keys(n); let right = 0, all = 0;
for (let rep = 0; rep < 5; rep++) { const fold = Object.fromEntries(creators.map((c) => [c, Math.floor(rnd() * 10)])); for (let k = 0; k < 10; k++) { const b = fit(D.filter((d) => fold[d.c] !== k)); for (const d of D) if (fold[d.c] === k) { const e = dot(d.x, b); right += d.w * (Math.abs(e) < 1e-9 ? 0.5 : +(e > 0)); all += d.w; } } }
const b = fit(D), pc = (side, k) => Math.round(100 * pairs.reduce((s, p) => s + p[side][k], 0) / pairs.length);
console.log(JSON.stringify({ pairs: pairs.length, creators: creators.length, right: Math.round(100 * right / all), pieces: Object.fromEntries(KEYS.map((k, i) => {
  const d = D.map((r) => r.x[i]), gap = Math.abs(d.reduce((s, v) => s + v, 0)); let same = 0; for (let t = 0; t < 4000; t++) if (Math.abs(d.reduce((s, v) => s + (rnd() < 0.5 ? v : -v), 0)) >= gap) same++;
  return [k, { inHits: pc("hit", k), inMisses: pc("miss", k), weight: +b[i].toFixed(2), luck: +((same + 1) / 4001).toFixed(3) }];
})) }, null, 1));
