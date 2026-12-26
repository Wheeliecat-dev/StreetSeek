// Finds people and things that hang in the air, or that stand too deep in the ground. Run without a browser:
//   node src/pixel/floats.mjs [<city> ...]
// Without a city it checks all of them. The game does not load this file. It plays forty seconds of every city, because
// people who walk can leave the ground they started on. Only what can be seen counts: empty rows under a picture are left out.
import { existsSync, readdirSync } from 'node:fs';
import { pigeon, shadow } from './common.mjs';
import { enliven } from './life.mjs';
import { spread } from './spread.mjs';
import { still } from './still.mjs';

const GAP = 0.13, here = new URL('./', import.meta.url), given = process.argv.slice(2);
const range = (v) => [Math.min(...v), Math.max(...v)], f = (n) => n.toFixed(2), bounds = new Map();
/** The part of a picture with something in it, from 0 to 1: left, right, top, bottom. */
function seen(tex) {
  if (bounds.has(tex)) return bounds.get(tex);
  const { w, h, d } = tex.levels[0]; let a = w, b = -1, c = h, e = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 100) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = y; }
  const r = b < 0 ? null : [a / w, (b + 1) / w, c / h, (e + 1) / h]; bounds.set(tex, r); return r;
}
/** Is a point in a flat piece, seen from above, or within 4 cm of its edge? */
const inside = (p, x, z) => { let plus = false, minus = false; for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l < 0.001) continue; const d = ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) / l; if (d > 0.04) plus = true; if (d < -0.04) minus = true; } return !(plus && minus); };
for (const id of given.length ? given : readdirSync(here).filter((c) => existsSync(new URL(`${c}/world.mjs`, here)))) {
  const w = still(enliven(spread(await import(`./${id}/world.mjs`)), id)), out = new Map(), { areas, START } = w;
  const near = (x, z, m) => areas.some(([a, b, c, d]) => x >= a - m && x <= b + m && z >= c - m && z <= d + m);
  const flats = [], items = [];
  for (const q of w.quads) {
    const y = range(q.p.map((p) => p[1])), x = range(q.p.map((p) => p[0])), z = range(q.p.map((p) => p[2])), [A, B, , D] = q.p;
    const n = [(B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]), (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]), (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0])];
    if (Math.abs(n[1]) > 0.3 * Math.hypot(...n)) { if (q.tex !== shadow) flats.push({ q, x, y, z, at: (X, Z) => A[1] - (n[0] * (X - A[0]) + n[2] * (Z - A[2])) / n[1] }); items.push({ q, x, y, z, flat: true }); continue; }
    const s = q.uv?.[0] === 1 && q.uv?.[1] === 1 ? seen(q.tex) : [0, 1, 0, 1]; if (!s) continue;
    const at = (u, v) => [0, 1, 2].map((i) => A[i] + (B[i] - A[i]) * u + (D[i] - A[i]) * v), c = [at(s[0], s[2]), at(s[1], s[2]), at(s[1], s[3]), at(s[0], s[3])];
    items.push({ q, x: range(c.map((p) => p[0])), y: range(c.map((p) => p[1])), z: range(c.map((p) => p[2])) });
  }
  /** The highest ground under a point that is not above y. */
  const cells = new Map(), large = []; for (const g of flats) { const [a, b, c, d] = [g.x[0] - 0.02, g.x[1] + 0.02, g.z[0] - 0.02, g.z[1] + 0.02].map((n) => Math.floor(n / 4)); if ((b - a + 1) * (d - c + 1) > 400) large.push(g); else for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const k = i * 10007 + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(g); } }
  const under = (x, z, y, not) => { let best = -Infinity; for (const list of [large, cells.get(Math.floor(x / 4) * 10007 + Math.floor(z / 4)) ?? []]) for (const g of list) if (!not?.has(g.q) && x > g.x[0] - 0.02 && x < g.x[1] + 0.02 && z > g.z[0] - 0.02 && z < g.z[1] + 0.02 && inside(g.q.p, x, z)) { const h = g.at(x, z); if (h <= y && h > best) best = h; } return best; };
  const walls = items.filter((i) => !i.flat), birds = new Set((w.pigeons ?? []).map((p) => p.s));
  const say = (key, size, text) => { if (!(out.get(key)?.size >= size)) out.set(key, { size, text }); };
  const first = w.sprites.map((s) => [s.x, s.y, s.z]), moved = new Set(), me = { ...START, y: 1.6 }, spots = areas.map(([a, b, c, d]) => [(a + b) / 2, (c + d) / 2]);
  const look = (t) => w.sprites.forEach((s, i) => {
    if (birds.has(s) || s.tex === pigeon || (s.y > 20 && s.h < 0.6)) return;
    if (Math.hypot(s.x - first[i][0], s.z - first[i][2]) > 0.05) moved.add(i); else if (t && !moved.has(i) && s.y === first[i][1]) return;
    const b = seen(s.tex); if (!b) return;
    const low = s.y + s.h * (1 - b[3]), ground = under(s.x, s.z, low + 0.32), gap = low - ground, wide = (s.w * (b[1] - b[0])) / 2;
    // Where nothing is drawn you see the ground that goes with the sky, at height 0. What is far below is out of sight.
    if ((gap >= -GAP && gap <= GAP) || s.y < -50 || (ground === -Infinity && Math.abs(low) < 0.3)) return;
    if (gap > 0 && walls.some((q) => q.y[0] < low - 0.05 && q.y[1] > low - 0.12 && s.x > q.x[0] - wide - 0.1 && s.x < q.x[1] + wide + 0.1 && s.z > q.z[0] - wide - 0.1 && s.z < q.z[1] + wide + 0.1)) return;
    if (gap > 0 && w.sprites.some((o) => { if (o === s) return false; const c = seen(o.tex); if (!c) return false; const l = o.y + o.h * (1 - c[3]), h = o.y + o.h * (1 - c[2]); return l < low - 0.1 && h > low - 0.12 && Math.hypot(o.x - s.x, o.z - s.z) < (o.w * (c[1] - c[0])) / 2 + 0.15; })) return;
    say(i, Math.abs(gap), `${gap > 0 ? 'floats' : 'sinks'} ${ground === -Infinity ? 'over nothing' : f(Math.abs(gap))}${moved.has(i) ? ' walking' : ''}${near(s.x, s.z, 12) ? '' : ' far'}: ${s.clue ?? '-'} ${f(s.w)}x${f(s.h)} at ${f(s.x)} ${f(s.y)} ${f(s.z)}${t ? ` t ${t.toFixed(0)}` : ''} | walk ${f(w.groundAt(s.x, s.z))}`);
  });
  look(0);
  for (let t = 0; t < 40; t += 0.1) { const [x, z] = spots[Math.floor(t / 8) % spots.length]; if (t > 8) Object.assign(me, { x, z }); w.tick?.(0.1, me); if (Math.round(t * 10) % 5 === 0) look(t + 0.1); }
  // Where you walk yourself: a hole in the ground, or a floor that is drawn at another height.
  const holes = [], STEP = 0.25, free = (x, z) => near(x, z, 0) && !w.solid.some((s) => x > s[0] - 0.25 && x < s[1] + 0.25 && z > s[2] - 0.25 && z < s[3] + 0.25);
  const been = new Set(['0,0']), queue = [[0, 0]];
  for (const [i, j] of queue) for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const k = `${a},${b}`; if (been.has(k) || !free(START.x + a * STEP, START.z + b * STEP)) continue; been.add(k); queue.push([a, b]); }
  for (const [i, j] of queue) { const x = START.x + i * STEP, z = START.z + j * STEP, y = w.groundAt(x, z), g = under(x, z, y + 0.4); if (Math.abs(y - g) > 0.25) holes.push([x, z, y, g]); }
  // Each part you should be able to walk to
  for (const [a, b, c, d] of areas) if (!queue.some(([i, j]) => { const x = START.x + i * STEP, z = START.z + j * STEP; return x >= a && x <= b && z >= c && z <= d; })) say(`area${a}${c}`, 98, `CLOSED ${[a, b, c, d].map(f).join(' ')}`);
  if (holes.length) { const h = holes[holes.length >> 1]; say('holes', 99, `HOLE ${holes.length} points, x ${range(holes.map((p) => p[0])).map(f).join('..')} z ${range(holes.map((p) => p[1])).map(f).join('..')}, for example ${h.map(f).join(' ')}`); }
  // What drives
  for (const m of w.movers ?? []) if (m.y > -50) { const g = under(m.x, m.z, m.y + 0.3); if (m.y - g > GAP && g > -Infinity) say(m, m.y - g, `drives ${f(m.y - g)} above the ground at ${f(m.x)} ${f(m.y)} ${f(m.z)}`); }
  // Things made of flat pieces: whatever hangs together must touch the ground somewhere.
  const boss = items.map((_, i) => i), root = (i) => { while (boss[i] !== i) i = boss[i] = boss[boss[i]]; return i; }, T = 0.07, byX = items.map((_, i) => i).sort((a, b) => items[a].x[0] - items[b].x[0]);
  const ground = items.map((i) => i.flat && (i.y[0] < 0.6 && (i.x[1] - i.x[0]) * (i.z[1] - i.z[0]) > 12));
  byX.forEach((i, n) => { if (ground[i]) return; const A = items[i]; for (let m = n + 1; m < byX.length; m++) { const j = byX[m], B = items[j]; if (B.x[0] > A.x[1] + T) break; if (!ground[j] && A.z[0] < B.z[1] + T && B.z[0] < A.z[1] + T && A.y[0] < B.y[1] + T && B.y[0] < A.y[1] + T) boss[root(i)] = root(j); } });
  const groups = new Map(); items.forEach((it, i) => { if (!ground[i]) { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(it); } });
  for (const [r, list] of groups) {
    if (list.every((i) => i.q.tex === shadow)) continue;
    const box = ['x', 'y', 'z'].map((k) => range(list.flatMap((i) => i[k]))), [x, y, z] = box, mx = (x[0] + x[1]) / 2, mz = (z[0] + z[1]) / 2, own = new Set(list.map((l) => l.q)); let gap = Infinity;
    for (const i of list) for (const [X, Z] of [[i.x[0], i.z[0]], [i.x[1], i.z[1]], [(i.x[0] + i.x[1]) / 2, (i.z[0] + i.z[1]) / 2]]) gap = Math.min(gap, i.y[0] - under(X, Z, i.y[0] + 0.3, own));
    if (gap <= GAP) continue;
    if (w.sprites.some((o) => { const c = seen(o.tex); return c && o.x > x[0] - o.w / 2 - 0.1 && o.x < x[1] + o.w / 2 + 0.1 && o.z > z[0] - o.w / 2 - 0.1 && o.z < z[1] + o.w / 2 + 0.1 && o.y < y[0] && o.y + o.h * (1 - c[2]) > y[0] - 0.1; })) continue;
    say(`q${r}`, gap, `pieces ${gap === Infinity ? 'over nothing' : f(gap)}${near(mx, mz, 12) ? '' : ' far'}: ${[...new Set(list.map((i) => i.q.clue).filter(Boolean))].join(',') || '-'} n ${list.length} x ${x.map(f).join('..')} y ${y.map(f).join('..')} z ${z.map(f).join('..')}`);
  }
  console.log(id, out.size); for (const { text } of [...out.values()].sort((a, b) => b.size - a.size)) console.log('  ', text);
}
