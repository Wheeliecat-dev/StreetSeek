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
  // How far each walker goes, so that no car drives through one.
  const trails = new Map([...free].map((s) => [s, [[s.x, s.x], [s.z, s.z]]]));
  if (quads.open && free.size) for (let i = 0; i < 150; i++) { tick(0.4, { x: 999, z: 999 }); for (const [s, [x, z]] of trails) { x[0] = Math.min(x[0], s.x); x[1] = Math.max(x[1], s.x); z[0] = Math.min(z[0], s.z); z[1] = Math.max(z[1], s.z); } }
  sprites.forEach((s, i) => { [s.x, s.z, s.tex] = before[i]; });
  for (const p of pigeons) free.add(p.s);

  const flatOut = (i) => i.y[1] - i.y[0] < 0.01;
  const items = [
    ...quads.map((q) => ({ q, clue: q.clue, x: range(q.p.map((p) => p[0])), y: range(q.p.map((p) => p[1])), z: range(q.p.map((p) => p[2])) })),
    ...sprites.filter((s) => !free.has(s)).map((q) => ({ q, clue: q.clue, x: [q.x - q.w / 2, q.x + q.w / 2], y: [q.y, q.y + q.h], z: [q.z - 0.15, q.z + 0.15], sprite: true })),
    ...solid.map((q) => ({ q, box: true, x: [q[0], q[1]], y: [0.12, 1.5], z: [q[2], q[3]] })),
  ];
  const wide = new Set(CLUES.filter((c) => c.wide || !(c.reach < 1000)).map((c) => c.id));
  if (SKY.clue) wide.add(SKY.clue.id);
  // The style of the houses is on all of them, and a flower box does not hide it.
  if (quads.open) wide.add('houses');
  for (const c of CLUES) { const z = items.filter((i) => i.clue === c.id).map((i) => mid(i.z)); if (z.length > 6 && Math.max(...z) - Math.min(...z) > 70) wide.add(c.id); }
  const narrow = (i) => i.clue && !wide.has(i.clue), ids = new Set(CLUES.map((c) => c.id));
  const clues = items.filter((i) => narrow(i) && ids.has(i.clue));
  /** Is there room at this spot, so that nothing hides a clue? */
  const clear = (x, z, r = 0.4) => !clues.some((c) => c.y[0] < 4.6 && x > c.x[0] - 2.4 - r && x < c.x[1] + 2.4 + r && z > c.z[0] - 0.9 - r && z < c.z[1] + 0.9 + r) && Math.hypot(x - START.x, z - START.z) > 1.6 + r;
  /** Is anything in this block of air? */
  const taken = (x, y, z, ...but) => items.some((i) => over(i.x, x) && over(i.y, y) && over(i.z, z) && !but.includes(i.q));
  const blocked = (x, z, m = 0.3) => solid.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
  const inside = (x, z, m = 0) => areas.some(([a, b, c, d]) => x >= a + m && x <= b - m && z >= c + m && z <= d - m);
  const rows = { R: row(items, 1), L: row(items, -1) }, sides = quads.open ? {} : rows;
  const floors = items.filter((i) => i.q.p && flatOut(i)).map((i) => ({ ...i, area: (i.x[1] - i.x[0]) * (i.z[1] - i.z[0]) }));
  /** What you stand on here: { y, kind }, or null where there is no ground, only the sky or a gap. */
  const ground = (x, z) => { const y = groundAt(x, z); let best = null; for (const f of floors) if (x >= f.x[0] && x <= f.x[1] && z >= f.z[0] && z <= f.z[1] && f.y[0] < y + 0.12 && f.area > 3 && (!best || f.y[0] >= best.y[0])) best = f; return best && best.y[0] > y - 0.06 ? { y: Math.max(y, best.y[0]), kind: spot(best.q, x, z) } : null; };
  /** Is there a floor at height y, and not only water or a street far below? Where nothing at all is drawn, the ground of the sky counts. */
  const tops = items.filter((i) => i.q.p && (i.x[1] - i.x[0]) * (i.z[1] - i.z[0]) > 3 && (flatOut(i) || i.y[1] - i.y[0] < 0.5 * Math.max(i.x[1] - i.x[0], i.z[1] - i.z[0])));
  const firm = (x, z, y = groundAt(x, z)) => { let low = false; for (const f of tops) if (x >= f.x[0] && x <= f.x[1] && z >= f.z[0] && z <= f.z[1]) { if (f.y[1] >= y - 0.25 && f.y[0] <= y + 0.25) return true; if (f.y[1] < y) low = true; } return !low; };
  const roads = !quads.open ? [] : floors.filter((f) => { const [a, b] = [f.x[1] - f.x[0], f.z[1] - f.z[0]]; return f.y[0] > -0.1 && f.y[0] < 0.1 && Math.max(a, b) >= 50 && Math.min(a, b) >= 3.6 && Math.min(a, b) <= 16 && matter(f.q.tex) === 'road'; });
  const strollers = [...free].filter((s) => !pigeons.some((p) => p.s === s));
  return { items, clues, narrow, wide, clear, taken, blocked, inside, sides, rows, roads, ground, firm, trails, open: Boolean(quads.open), flatOut, strollers, over, groundAt, solid, areas, START };
}

/** What a floor is made of, by its average colour. */
const matters = new WeakMap();
function matter(tex) {
  if (matters.has(tex)) return matters.get(tex);
  const { d } = tex.levels[0]; let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 128) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  const kind = named(r / (n || 1), g / (n || 1), b / (n || 1));
  matters.set(tex, kind);
  return kind;
}
function named(r, g, b) {
  const near = (...c) => Math.abs(r - c[0]) + Math.abs(g - c[1]) + Math.abs(b - c[2]) < 14;
  return near(132, 130, 148) ? 'road' : b > r + 22 ? 'water' : g > r + 14 ? 'grass' : r > 226 && b > 226 ? 'snow' : r - b > 58 ? (r > 220 ? 'sand' : 'earth') : 'paved';
}
/** One picture can hold a lawn with its paths and pond: then the colour around the spot counts. */
function spot(q, x, z) {
  const all = matter(q.tex), [a, b, , d] = q.p, { w, h, d: px } = q.tex.levels[0], [nu, nv] = q.uv ?? [1, 1];
  if (!['grass', 'earth', 'sand'].includes(all) || q.p.length !== 4) return all;
  const along = (e, n) => { const [ex, ez] = [e[0] - a[0], e[2] - a[2]], l = ex * ex + ez * ez; return l ? (((x - a[0]) * ex + (z - a[2]) * ez) / l) * n : 0; };
  const [u, v] = [along(b, nu), along(d, nv)], wrap = (t, n) => ((Math.floor(t) % n) + n) % n, sum = [0, 0, 0]; let n = 0;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const k = (wrap(v * h + j, h) * w + wrap(u * w + i, w)) * 4; if (px[k + 3] > 128) { for (let c = 0; c < 3; c++) sum[c] += px[k + c]; n++; } }
  const here = n ? named(sum[0] / n, sum[1] / n, sum[2] / n) : all;
  return here === 'snow' || (all !== 'grass' && here !== 'water') ? all : here;
}

/** The walls of an open place that have a front to the player, with the same tools as the houses in a street. */
export function fronts(S) {
  const out = [], gap = (x, z) => Math.min(...S.areas.map(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d))));
  for (const i of S.items) {
    const { q } = i;
    if (!q.p || q.p.length !== 4 || S.narrow(i) || q.sway || i.y[1] - i.y[0] < 5) continue;
    const [tl, tr, br, bl] = q.p, dx = br[0] - bl[0], dz = br[2] - bl[2], w = Math.hypot(dx, dz);
    if (w < 3.5 || w > 22 || Math.abs(tl[1] - tr[1]) > 0.01 || Math.abs(bl[1] - br[1]) > 0.01 || Math.hypot(tl[0] - bl[0], tl[2] - bl[2]) > 0.01 || (Math.abs(dx) > 0.01 && Math.abs(dz) > 0.01)) continue;
    const ux = dx / w, uz = dz / w, P = (u, y, o = 0) => [bl[0] + ux * u + uz * o, y, bl[2] + uz * u - ux * o], [mx, , mz] = P(w / 2, 0, 1.2), [bx, , bz] = P(w / 2, 0, -1.2), away = gap(mx, mz);
    if (away > 16 || away > gap(bx, bz) || S.blocked(mx, mz, 0)) continue;
    const [fx, , fz] = P(w / 2, 0, 0.5), level = S.groundAt(fx, fz), y0 = bl[1], H = tl[1] - y0;
    if (y0 > level + 1.2 || y0 < level - 1.2) continue;
    const at = (u, o) => P(u, 0, o), span = (u, uw, a, b) => { const p = [at(u, a), at(u + uw, a), at(u, b), at(u + uw, b)]; return [range(p.map((c) => c[0])), range(p.map((c) => c[2]))]; };
    const block = (u, uw, y, h, o = 1.2) => { const [x, z] = span(u, uw, 0.02, o); return S.taken(x, [y, y + h], z); };
    out.push({ q, P, w, H, y0, level, light: q.light ?? 1, block, span, near: away < 12, ground: S.ground(fx, fz), z0: i.z[0], z1: i.z[1] });
  }
  return out;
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
