// What life.mjs needs to know about a finished world: what stands where, which clues need room, and where there is a road.
import { row } from './spread.mjs';

export const range = (v) => [Math.min(...v), Math.max(...v)];
export const mid = ([a, b]) => (a + b) / 2;
const over = (a, b, m = 0) => a[0] < b[1] + m && b[0] < a[1] + m;

export function survey(world) {
  const { quads, sprites, solid, areas, START, CLUES, SKY, groundAt, tick, pigeons = [] } = world;
  // Walkers and birds have their own paths.
  const before = sprites.map((s) => [s.x, s.z, s.tex]);
  tick?.(0.01, { x: 999, z: 999 });
  const free = new Set(sprites.filter((s, i) => s.z !== before[i][1] || s.x !== before[i][0]));
  sprites.forEach((s, i) => { [s.x, s.z, s.tex] = before[i]; });
  for (const p of pigeons) free.add(p.s);

  const items = [
    ...quads.map((q) => ({ q, clue: q.clue, x: range(q.p.map((p) => p[0])), y: range(q.p.map((p) => p[1])), z: range(q.p.map((p) => p[2])) })),
    ...sprites.filter((s) => !free.has(s)).map((q) => ({ q, clue: q.clue, x: [q.x - q.w / 2, q.x + q.w / 2], y: [q.y, q.y + q.h], z: [q.z - 0.15, q.z + 0.15], sprite: true })),
    ...solid.map((q) => ({ q, box: true, x: [q[0], q[1]], y: [0.12, 1.5], z: [q[2], q[3]] })),
  ];
  const wide = new Set(CLUES.filter((c) => c.wide || !(c.reach < 1000)).map((c) => c.id));
  if (SKY.clue) wide.add(SKY.clue.id);
  for (const c of CLUES) { const z = items.filter((i) => i.clue === c.id).map((i) => mid(i.z)); if (z.length > 6 && Math.max(...z) - Math.min(...z) > 70) wide.add(c.id); }
  const narrow = (i) => i.clue && !wide.has(i.clue), ids = new Set(CLUES.map((c) => c.id));
  const clues = items.filter((i) => narrow(i) && ids.has(i.clue));
  /** Is there room at this spot, so that nothing hides a clue? */
  const clear = (x, z, r = 0.4) => !clues.some((c) => c.y[0] < 4.6 && x > c.x[0] - 2.4 - r && x < c.x[1] + 2.4 + r && z > c.z[0] - 0.9 - r && z < c.z[1] + 0.9 + r) && Math.hypot(x - START.x, z - START.z) > 1.6 + r;
  const flatOut = (i) => i.y[1] - i.y[0] < 0.01;
  /** Is anything in this block of air? */
  const taken = (x, y, z, ...but) => items.some((i) => over(i.x, x) && over(i.y, y) && over(i.z, z) && !but.includes(i.q));
  const blocked = (x, z, m = 0.3) => solid.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
  const inside = (x, z, m = 0) => areas.some(([a, b, c, d]) => x >= a + m && x <= b - m && z >= c + m && z <= d - m);
  const sides = quads.open ? {} : { R: row(items, 1), L: row(items, -1) };
  const strollers = [...free].filter((s) => !pigeons.some((p) => p.s === s));
  return { items, clues, narrow, wide, clear, taken, blocked, inside, sides, flatOut, strollers, over, groundAt, solid, areas, START };
}

/** The middle of the road at the start, as [from, to] across, or null where there is none. */
export function roadOf({ groundAt, sides, START, areas }) {
  const X = Math.min(...['R', 'L'].map((k) => sides[k]?.X ?? 25));
  if (X === 25) return null;
  const end = Math.max(...areas.map((a) => a[3])), low = (x) => [0.2, 0.5, 0.8].every((k) => { const z = START.z + 6 + (end - START.z - 6) * k, y = groundAt(x, z); return y > -0.12 && y < 0.09 && Math.abs(groundAt(x, z + 3) - y) < 0.05; });
  const kerbed = [-1, 1].some((s) => groundAt(s * (X - 0.4), START.z + 14) > 0.09);
  if (!kerbed) return null;
  let best = null, at = null;
  for (let x = -X; x <= X; x += 0.2) { if (low(x)) at = at ? [at[0], x] : [x, x]; else at = null; if (at && (!best || at[1] - at[0] > best[1] - best[0])) best = [...at]; }
  return best && best[1] - best[0] > 3.4 ? best : null;
}
