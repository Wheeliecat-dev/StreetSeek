// How lively is a city, and does everything that life.mjs adds stand well? Run without a browser:
//   node src/pixel/density.mjs <city> [<city> ...]
// The game does not load this file. What the numbers mean is in README.md.
import { enliven } from './life.mjs';
import { landOf } from './lifekit.mjs';
import { spread } from './spread.mjs';

const STEP = 0.2, NEAR = 9;
const free = (w, x, z) => w.areas.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d) && !w.solid.some(([a, b, c, d]) => x > a - 0.25 && x < b + 0.25 && z > c - 0.25 && z < d + 0.25);
/** Every spot that you can walk to from the start. */
function reach(w) {
  const seen = new Set(), todo = [[Math.round(w.START.x / STEP), Math.round(w.START.z / STEP)]];
  seen.add(todo[0].join());
  while (todo.length) { const [i, j] = todo.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [i + a, j + b], k = n.join(); if (!seen.has(k) && free(w, n[0] * STEP, n[1] * STEP)) { seen.add(k); todo.push(n); } } }
  return seen;
}
const spot = (k) => k.split(',').map((v) => v * STEP);

let failed = false;
for (const id of process.argv.slice(2)) {
  const own = await import(`./${id}/world.mjs`);
  spread(own);
  const w = enliven(own, id), before = reach(own), after = reach(w), faults = [];
  // Things to look at: whatever stands up, near enough to see well.
  const up = [...w.sprites.map((s) => [s.x, s.z]), ...w.quads.filter((q) => { const y = q.p.map((p) => p[1]); return Math.max(...y) - Math.min(...y) > 0.25; }).map((q) => [q.p.reduce((t, p) => t + p[0] / q.p.length, 0), q.p.reduce((t, p) => t + p[2] / q.p.length, 0)])];
  const spots = [...after].filter((_, i) => i % 97 === 0).map(spot), seen = spots.map(([x, z]) => up.filter(([a, b]) => Math.abs(a - x) < NEAR && Math.abs(b - z) < NEAR).length).sort((a, b) => a - b);
  const typical = seen[seen.length >> 1], emptiest = seen[Math.floor(seen.length * 0.1)];
  const lost = [...before].filter((k) => !after.has(k) && free(w, ...spot(k))).length, shut = w.areas.slice(own.areas.length).filter(([a, b, c, d]) => ![...after].some((k) => { const [x, z] = spot(k); return x > a + (b - a) * 0.3 && x < b - (b - a) * 0.3 && z > c && z < d; })).length;
  for (let i = 0; i < 400; i++) { w.tick?.(0.05, w.START); if (w.sprites.some((s) => !s.tex || !Number.isFinite(s.x + s.y + s.z))) { faults.push('something has no picture or no place'); break; } }
  if (lost > 25) faults.push(`${(lost * STEP * STEP).toFixed(1)} m² can no longer be reached`);
  if (shut) faults.push(`${shut} alleys or side streets are closed`);
  if (landOf(id).unknown) faults.push('no country in LANDS (lifekit.mjs)');
  const { life } = w, thin = [];
  if (life) { if (life.people < 30) thin.push(`people ${life.people} < 30`); if (typical < 30) thin.push(`typical spot ${typical} < 30`); if (emptiest < 10) thin.push(`emptiest spots ${emptiest} < 10`); }
  failed ||= faults.length > 0;
  console.log(id.padEnd(13), 'people', life?.people ?? '-', '| fronts', life?.fronts ?? '-', 'shops', life?.shops ?? '-', 'openings', life?.opened.length ?? '-', 'lanes', life?.lanes.length ?? '-', '| typical', typical, 'emptiest', emptiest, thin.length ? '| THIN: ' + thin.join(', ') : '', faults.length ? '| WRONG: ' + faults.join(', ') : '');
}
if (failed) process.exitCode = 1;
