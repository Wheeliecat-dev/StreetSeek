// Finds things that stand in a wall, ground pictures that flicker, and wide scenery that turns with the camera. Run without a browser:
//   node src/pixel/stuck.mjs [<city> ...]
// Without a city it checks all of them. The game does not load this file.
import { existsSync, readdirSync } from 'node:fs';
import { enliven } from './life.mjs';
import { spread } from './spread.mjs';
import { still } from './still.mjs';

const here = new URL('./', import.meta.url), given = process.argv.slice(2);
const range = (v) => [Math.min(...v), Math.max(...v)], show = (i) => ['x', 'y', 'z'].map((k) => `${k} ${i[k].map((n) => n.toFixed(2)).join('..')}`).join(' ');
const within = (n, [a, b], m) => n > a + m && n < b - m, both = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]), size = ([a, b]) => b - a;
for (const id of given.length ? given : readdirSync(here).filter((c) => existsSync(new URL(`${c}/world.mjs`, here)))) {
  const w = still(enliven(spread(await import(`./${id}/world.mjs`)), id)), items = w.quads.map((q) => ({ q, x: range(q.p.map((p) => p[0])), y: range(q.p.map((p) => p[1])), z: range(q.p.map((p) => p[2])) }));
  const near = (x, z, m = 6) => w.areas.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m), close = (i) => near((i.x[0] + i.x[1]) / 2, (i.z[0] + i.z[1]) / 2);
  const boxOf = new Map((w.quads.boxes ?? []).flatMap((l) => l.map((q) => [q, l]))), up = items.filter((i) => size(i.y) > 0.3), out = new Set();
  for (const [a, b] of [['z', 'x'], ['x', 'z']]) {
    const across = up.filter((i) => size(i[b]) < 0.01), walls = across.filter((i) => size(i.y) > 5 && size(i[a]) > 2.5);
    for (const A of up) {
      if (size(A[a]) > 0.01 || !close(A)) continue;
      const wide = size(A[b]), board = A.q.clue === 'menu' && wide < 5 && size(A.y) < 3, shop = wide > 2.4 && wide < 12 && size(A.y) > 2.5 && size(A.y) < 3.3;
      for (const B of board ? across : shop ? walls : []) if (!(boxOf.has(A.q) && boxOf.get(A.q) === boxOf.get(B.q)) && within(B[b][0], A[b], 0.12) && within(A[a][0], B[a], 0.005) && both(A.y, B.y) > 0.15) out.add(`${board ? 'board' : 'shop'} in a wall: ${show(A)} | ${show(B)}`);
    }
    // Small things that turn: more than a hand's width in the wall
    for (const s of w.sprites) if (s.w > 0.45 && s.w <= 1.1 && s.h < 2.2 && s.h > 0.5 && near(s.x, s.z)) for (const B of walls) if (Math.abs(B[b][0] - s[b]) < s.w / 2 - 0.15 && within(s[a], B[a], 0) && within(s.y + 1, B.y, 0)) out.add(`sprite in a wall: ${s.clue ?? '-'} x ${s.x.toFixed(2)} y ${s.y.toFixed(2)} z ${s.z.toFixed(2)} w ${s.w} | ${show(B)}`);
  }
  // Not on roofs: there it is the underside of a chimney pot, which nobody sees.
  const lying = items.filter((i) => size(i.y) < 0.001 && close(i) && i.y[0] < w.groundAt((i.x[0] + i.x[1]) / 2, (i.z[0] + i.z[1]) / 2) + 2.5 && size(i.x) < 6 && size(i.z) < 6);
  lying.forEach((A, i) => { for (const B of lying.slice(i + 1)) if (A.q.tex !== B.q.tex && Math.abs(A.y[0] - B.y[0]) < 0.004 && both(A.x, B.x) > 0.03 && both(A.z, B.z) > 0.03) out.add(`flickers: ${show(A)} | ${show(B)}`); });
  for (const s of w.sprites) if (s.w >= 40) out.add(`turns with the camera: ${s.clue ?? '-'} w ${s.w.toFixed(0)} x ${s.x.toFixed(0)} z ${s.z.toFixed(0)}`);
  console.log(id, out.size); for (const l of out) console.log('  ', l);
}
