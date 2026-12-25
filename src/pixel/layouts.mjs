// Other shapes for a place than a straight street: slopes, bends, night, canals, crossings, roofs, and things for squares and harbours. Sizes are in metres.
import { INK, rnd } from './gfx.mjs';
import { face, texture } from './common.mjs';
import * as S from './street.mjs';
import { settle, spread } from './spread.mjs';
import { block, paintOn } from './town.mjs';

const { flat } = S;
const spanOf = (q, a) => { const v = q.p.map((p) => p[a]); return [Math.min(...v), Math.max(...v)]; };
/** Cuts a piece that runs far along z into lengths of about step, on whole repeats of its picture. */
function cut(q, step = 4) {
  const [z0, z1] = spanOf(q, 2); if (z1 - z0 < step * 1.5) return [q];
  const { p, uv = [1, 1], part = [0, 1] } = q, along = Math.abs(p[1][2] - p[0][2]) > Math.abs(p[3][2] - p[0][2]) ? 0 : 1, n = uv[along], plain = q.tex.levels[0].w <= 2, len = z1 - z0;
  if (!plain && n < 1.5) return [q];
  const unit = plain ? step : (len / n) * Math.max(1, Math.round((step * n) / len)), out = [], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (let a = 0; a < len - 0.01; a += unit) { const b = Math.min(len, a + unit), s = a / len, e = b / len, k = plain ? 1 : (b - a) / (len / n);
    out.push(along ? { ...q, part, uv: [uv[0], k], p: [mix(p[0], p[3], s), mix(p[1], p[2], s), mix(p[1], p[2], e), mix(p[0], p[3], e)] } : { ...q, part, uv: [k, uv[1]], p: [mix(p[0], p[1], s), mix(p[0], p[1], e), mix(p[3], p[2], e), mix(p[3], p[2], s)] }); }
  return out;
}
/** Keeps a world and changes where things are: moves(q) for the pieces, at(x, z, y) for what turns towards you. */
const remake = (w, quads, at) => {
  const birds = new Set(w.pigeons.map((g) => g.s)), all = w.sprites.map((s) => { const a = [s.x, s.z, s.y]; [s.x, s.z, s.y] = at(...a); return { s, a }; }).filter(({ s }) => !birds.has(s));
  const tick = (dt, me) => { for (const { s, a } of all) [s.x, s.z, s.y] = a; w.tick(dt, me); for (const o of all) { const { s } = o; o.a = [s.x, s.z, s.y]; [s.x, s.z, s.y] = at(...o.a); } };
  return { ...w, quads, tick, pigeons: w.pigeons.map((g) => { const [x, z, y] = at(...g.home); return Object.assign(g, { home: [x, z, y] }); }) };
};
/** A street that goes up and down. rise(z) is the height; houses stay level on a foot of stone, lift metres higher than the middle of their front. */
export function hill(w, rise, { foot = '#a39a93', lift = 0, clues } = {}) {
  // On a slope things can no longer move along the street, so this comes first.
  if (clues) spread({ ...w, CLUES: clues });
  const quads = [], houseAt = (side, x, z) => w.rows.find((r) => r.side === side && Math.abs(r.x - x) < 13 && z >= r.z - 0.02 && z <= r.z + r.w + 0.02);
  for (const q of w.quads) { const [x0, x1] = spanOf(q, 0), [z0, z1] = spanOf(q, 2), far = Math.max(-x0, x1), side = x0 + x1 > 0 ? 'R' : 'L', near = side === 'R' ? x1 : -x0, m = (z0 + z1) / 2, h = q.clue !== 'menu' && z1 - z0 < 14 && near > w.X - (spanOf(q, 1)[0] > 2.4 ? 1.7 : 0.31) && far < 80 && houseAt(side, near, m);
    if (h) { const d = rise(h.z + h.w / 2) + lift; quads.push({ ...q, p: q.p.map(([x, y, z]) => [x, y + d, z]) }); } else for (const c of cut(q)) quads.push({ ...c, p: c.p.map(([x, y, z]) => [x, y + rise(z), z]) }); }
  for (const r of w.rows) { const d = rise(r.z + r.w / 2) + lift, P = r.side === 'R' ? face.R(r.x, r.z, r.z + r.w) : face.L(-r.x, r.z); quads.push({ tex: flat(foot), light: r.side === 'R' ? 0.95 : 0.8, uv: [1, 1], sway: 0, p: [P(0, d, 0), P(r.w, d, 0), P(r.w, d - 1.6, 0), P(0, d - 1.6, 0)] }); }
  const g = w.groundAt; return { ...remake(w, clues ? settle(quads) : quads, (x, z, y = 0) => [x, z, y + rise(z)]), groundAt: (x, z) => g(x, z) + rise(z) };
}
/** A smooth slope through points [z, height]. */
export const slope = (pts) => (z) => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [a, h] = pts[i - 1], [b, k] = pts[i], t = (z - a) / (b - a); return h + (k - h) * t * t * (3 - 2 * t); } return pts.at(-1)[1]; };
/** Bends the street beyond a point: r is the radius, dir 1 to the right, turn how far in degrees. What lies past far stays where it is. */
export function bend(w, { from = 40, r = 60, dir = 1, turn = 70, far = 152, clues } = {}) {
  // The walk ends where the bend begins, so the extra houses come from behind the start.
  if (clues) spread({ ...w, CLUES: clues }, { ahead: false });
  const max = (turn * Math.PI) / 180, at = (x, z) => { const s = z - from; if (s <= 0 || z > far) return [x, z]; const a = Math.min(max, s / r), rest = s - a * r, X = x * dir; return [dir * (r * (1 - Math.cos(a)) + rest * Math.sin(a) + X * Math.cos(a)), from + r * Math.sin(a) + rest * Math.cos(a) - X * Math.sin(a)]; }, quads = [];
  for (const q of w.quads) { const [x0, x1] = spanOf(q, 0), [z0, z1] = spanOf(q, 2); if (z1 <= from || z0 > far || Math.max(-x0, x1) > r * 0.95) { quads.push(q); continue; } for (const c of cut(q)) quads.push({ ...c, p: c.p.map(([x, y, z]) => { const [X, Z] = at(x, Math.min(z, far)); return [X, y, Z]; }) }); }
  return remake(w, clues ? settle(quads) : quads, (x, z, y = 0) => [...at(x, z), y]);
}
const dimmed = new Map(), dim = (t, [r, g, b]) => { const key = `${r}${g}${b}`; if (!dimmed.has(t)) dimmed.set(t, {}); const m = dimmed.get(t); if (m[key]) return m[key]; const l = t.levels[0], d = new l.d.constructor(l.d); for (let i = 0; i < d.length; i += 4) { const lit = d[i] > 235 && d[i + 1] > 200 && d[i + 2] < 215 && d[i + 2] > 120 && d[i] - d[i + 2] > 45; if (!lit) { d[i] *= r; d[i + 1] *= g; d[i + 2] *= b; } } return (m[key] = { ...t, levels: [{ ...l, d }] }); };
/** After dark: only signs, shop windows and stalls keep their light. lit(q) says what does. */
export function night(w, lit, { dark = [0.3, 0.32, 0.5], warm = [0.62, 0.5, 0.5], near = 62, fog = [0.13, 0.13, 0.25] } = {}) {
  const one = (q, z, y, people) => lit(q) ? { ...q, light: 1.04 } : { ...q, light: Math.max(q.light, 0.9), tex: dim(q.tex, z > -18 && z < near && y < 3 ? warm : dark) };
  const quads = w.quads.flatMap((q) => (q.flat ? cut(q, 8) : [q])).map((q) => { const [z0, z1] = spanOf(q, 2), [y0] = spanOf(q, 1); return one(q, (z0 + z1) / 2, y0); });
  for (const s of w.sprites) { const f = one(s, s.z, s.y); s.light = f.light; s.tex = f.tex; }
  // People change their picture as they walk.
  const tick = (dt, me) => { w.tick(dt, me); for (const s of w.sprites) if (s.night !== s.tex) { s.night = s.tex = [...dimmed.values()].some((m) => Object.values(m).includes(s.tex)) ? s.tex : dim(s.tex, s.z < near ? [0.8, 0.7, 0.7] : dark); } };
  return { ...w, quads, tick, SKY: { ...w.SKY, fog, below: '#2a2840' } };
}

/** A picture on an upright piece from one point to another; you can see it from both sides. */
export const pane2 = (K, tex, [x0, z0], [x1, z1], y, h, o = {}) => { K.quad(tex, [[x0, y + h, z0], [x1, y + h, z1], [x1, y, z1], [x0, y, z0]], o); };
/** The ground as you would draw it on a map: draw(s) works in metres from the left near corner, y runs away from you. */
export const plan = (K, x0, x1, z0, z1, draw, { ppm = 10, y = 0.13, clue } = {}) => { const W = x1 - x0, D = z1 - z0, t = texture(W, D, ppm, (s) => draw(s, W, D, (x, z) => [x - x0, z1 - z])); K.quad(t, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], { flat: 1, clue }); return t; };
/** Water in the middle of a town with left: 'canal', with walls, a rail and bridges at [z0, z1]. */
export function canal(T, { tex, wall = '#a39c98', rail = '#8d8790', bridges = [], clue, deck = '#b9b1a8', level = -0.75 } = {}) {
  const { K, ROAD, FROM, TO } = T, stone = S.pave(wall, '#948d8c', '#6f6a70', 0.9, 0.4), bar = texture(2, 1, 24, (s) => { s.rect(0, 0, 2, 0.09, rail); s.rect(0, 0.5, 2, 0.06, rail); for (const x of [0, 1]) s.rect(x, 0, 0.1, 1, rail); });
  K.floor(tex, -ROAD, ROAD, FROM - 12, TO + 40, level, 12, 12, { flat: undefined, clue });
  const stops = [FROM - 12, ...bridges.flat(), TO + 16];
  for (const s of [-1, 1]) { K.quad(stone, [[s * ROAD, 0.12, FROM - 12], [s * ROAD, 0.12, TO + 16], [s * ROAD, level, TO + 16], [s * ROAD, level, FROM - 12]], { uv: [60, 0.5], light: s > 0 ? 1 : 0.82 }); for (let i = 0; i < stops.length; i += 2) { const [a, b] = [stops[i], stops[i + 1]]; if (b - a < 1) continue; K.quad(bar, [[s * (ROAD + 0.12), 1.12, a], [s * (ROAD + 0.12), 1.12, b], [s * (ROAD + 0.12), 0.12, b], [s * (ROAD + 0.12), 0.12, a]], { uv: [Math.round((b - a) / 2), 1] }); } }
  for (const [a, b] of bridges) { K.floor(flat(deck), -ROAD, ROAD, a, b, 0.121, 9, 9); K.floor(flat('#6d655f'), -ROAD, ROAD, a, b, -0.25, 9, 9); for (const z of [a, b]) { K.quad(flat(deck), [[-ROAD, 0.12, z], [ROAD, 0.12, z], [ROAD, -0.25, z], [-ROAD, -0.25, z]], { light: 0.9 }); K.quad(bar, [[-ROAD, 1.12, z], [ROAD, 1.12, z], [ROAD, 0.12, z], [-ROAD, 0.12, z]], { uv: [Math.round(ROAD), 1] }); } }
}
/** Where you can walk beside such water. */
export const banks = (X, ROAD, bridges, from = -13, to = 38) => [[-X + 0.4, -ROAD - 0.4, from, to], [ROAD + 0.4, X - 0.4, from, to], ...bridges.map(([a, b]) => [-X + 0.4, X - 0.4, a + 0.35, b - 0.35])];
/** A roof of light panels over a street of shops. */
export function roof(K, X, z0, z1, { y = 6.2, top = 8, c = '#f0ead8', rib = '#8d8790', clue, step = 4 } = {}) { const t = texture(3, step, 20, (s, w, h) => { s.rect(0, 0, w, h, c); for (let x = 0; x < w; x += 0.75) s.rect(x, 0, 0.05, h, '#d3cbb8'); s.rect(0, 0, w, 0.16, rib); }); for (const s of [-1, 1]) K.quad(t, [[0, top, z1], [s * X, y, z1], [s * X, y, z0], [0, top, z0]], { uv: [2, (z1 - z0) / step], clue, light: s > 0 ? 1.03 : 0.94 }); for (let z = z0 + 0.05; z <= z1; z += step * 2) K.quad(flat(rib), [[-X, y, z], [X, y, z], [X, y - 0.14, z], [-X, y - 0.14, z]], { clue }); for (const z of [z0, z1]) for (const s of [-1, 1]) K.quad(flat(c), [[0, top, z], [s * X, y, z], [s * X, y - 0.1, z], [0, y - 0.1, z]], { clue }); }
/** A crossing with cut corners. Both sides of the street need a gap from z0 of 2 * c + road metres. */
export function crossing(T, z0, { c = 7, road = 20, list = T.list, roadTex, deco, signs, walk = 4.5 } = {}) {
  const { K, X, ROAD } = T, z1 = z0 + c, z2 = z1 + road, z3 = z2 + c, asphalt = roadTex ?? S.asphalt(6, null);
  for (const s of [-1, 1]) { const x = (d) => s * (X + d);
    const corner = (f, a, b, k) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = (u, y, out = 0) => { const t = u / f.w, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; return [a[0] + dx * t * L + dz * out * k, y, a[1] + dz * t * L - dx * out * k]; }; K.put(P, f.tex, 0, 0, f.w, f.h, 0, { clue: 'houses', light: s > 0 ? 1 : 0.92 }); deco?.(P, f, 1, 1, K); return P; };
    const A = s > 0 ? [[x(c), z1], [x(0), z0]] : [[x(0), z0], [x(c), z1]], B = s > 0 ? [[x(0), z3], [x(c), z2]] : [[x(c), z2], [x(0), z3]];
    const P1 = corner(list[1], ...A, 1), P2 = corner(list[2], ...B, 1); signs?.(s, P1, P2, list[1], list[2]);
    for (let i = 0, d = c; d < 90; i++) { const f = list[(i * 2 + 3) % list.length], g = list[(i + 1) % list.length]; for (const [z, h, N] of [[z1, f, true], [z2, g, false]]) { const a = s > 0 ? x(d) : x(d) - h.w, P = N ? face.N(z, a, a + h.w) : face.S(z, a); K.put(P, h.tex, 0, 0, h.w, h.h, 0, { clue: 'houses', light: N ? 0.86 : 0.95 }); deco?.(P, h, i, 0.92, K); } d += Math.min(f.w, g.w); }
    // The side street: a road between two pavements, and the wide corner in front of the cut
    K.floor(asphalt, s > 0 ? ROAD : -95, s > 0 ? 95 : -ROAD, z1 + walk, z2 - walk, 0.14, 6, 6);
  }
}
/** A house front on a line from a to b, for squares and towers that stand free. */
export const wallFrom = ([x0, z0], [x1, z1]) => { const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L; return (u, y, out = 0) => [x0 + dx * u + dz * out, y, z0 + dz * u - dx * out]; };
/** A building that stands free, with fronts of street.facade on all sides. */
export function free(K, f, side, x, z, { clue = 'houses', y = 0, solid = true, deep } = {}) { const d = deep ?? side.w, w = f.w; K.put(face.S(z, x), f.tex, 0, y, w, f.h, 0, { clue, light: 0.98 }); K.put(face.N(z + d, x, x + w), f.tex, 0, y, w, f.h, 0, { clue, light: 0.86 }); K.put(face.R(x, z, z + d), side.tex, 0, y, d, side.h, 0, { clue }); K.put(face.L(x + w, z), side.tex, 0, y, d, side.h, 0, { clue, light: 0.88 }); K.quad(flat('#b9b1b0'), [[x, y + f.body, z + d], [x + w, y + f.body, z + d], [x + w, y + f.body, z], [x, y + f.body, z]], {}); if (solid) K.solid.push([x, x + w, z, z + d]); }

// House fronts, used as paint in a list of houses
const over = (draw) => (f) => paintOn(f.tex, 22, (s, w, h) => draw(s, w, h, f));
/** A Korean house: plaster between dark wood on a foot of stone, and heavy tiles that curl up. */
export const hanok = ({ wall = '#f0ead8', wood = '#6d4a38', stone = '#b9b1a8', tile = '#4a4e5a' } = {}) => over((s, w, h) => { s.rect(0, 0, w, h, wall); s.rect(0, h - 1.5, w, 1.5, stone); for (let y = 0; y < 4; y++) for (let x = (y % 2) * 0.35; x < w; x += 0.7) s.rect(x, h - 1.5 + y * 0.375, 0.65, 0.33, y % 2 ? '#a89f98' : '#c4bcb2'); for (let x = 0; x <= w; x += w / 4) s.rect(Math.min(x, w - 0.2), 1.1, 0.2, h - 2.6, wood); s.rect(0, h - 1.65, w, 0.18, wood); s.rect(0, 1.75, w, 0.15, wood); const d = w * 0.5 + 0.35; s.rect(d - 0.15, 1.9, 1.9, h - 1.9, wood); s.rect(d, 2.05, 0.75, h - 2.1, '#8a5f44'); s.rect(d + 0.82, 2.05, 0.75, h - 2.1, '#8a5f44'); s.ring(d + 0.62, h - 1.3, 0.09, 0.03, '#d9b36a'); s.ring(d + 0.95, h - 1.3, 0.09, 0.03, '#d9b36a'); for (const x of [0.6, w * 0.77]) { s.rect(x, 2.1, 1.1, 1, '#fbf4e0'); for (let k = 0; k <= 1.1; k += 0.18) s.rect(x + k, 2.1, 0.04, 1, wood); for (let k = 0; k <= 1; k += 0.25) s.rect(x, 2.1 + k, 1.1, 0.04, wood); } s.rect(0, 0, w, 1.15, tile); for (let x = 0.05; x < w; x += 0.34) { s.rect(x, 0, 0.1, 1.05, '#6b7080'); s.ell(x + 0.05, 1.08, 0.1, 0.1, '#8a8f9c'); } s.rect(0, 1.18, w, 0.12, '#3b3a46'); });
/** A grey courtyard wall of Beijing with a red gate. */
export const siheyuan = ({ brick = '#94938f', joint = '#84837f', gate = '#a8302a', tile = '#6a6f74' } = {}) => over((s, w, h) => { s.rect(0, 0, w, h, brick); for (let y = 0, r = 0; y < h; y += 0.22, r++) { s.rect(0, y, w, 0.03, joint); for (let x = (r % 2) * 0.25; x < w; x += 0.5) s.rect(x, y, 0.03, 0.22, joint); } const g = w * 0.55; for (const x of [0.8, 2.6]) if (x + 1 < g - 0.4) { s.rect(x - 0.08, h - 2.75, 1.06, 0.9, '#5d5c58'); s.rect(x, h - 2.67, 0.9, 0.74, '#3f5a54'); for (let k = 0; k < 0.9; k += 0.22) s.rect(x + k, h - 2.67, 0.04, 0.74, '#b9a07a'); } s.rect(g - 0.5, h - 3.1, 3, 3.1, '#7d7c78'); s.rect(g, h - 2.5, 2, 2.5, gate); s.rect(g + 0.98, h - 2.5, 0.05, 2.5, '#6d1f1c'); for (const x of [g + 0.8, g + 1.2]) s.ring(x, h - 1.2, 0.09, 0.035, '#e8c25c'); for (const x of [g - 0.36, g + 2.08]) s.rect(x, h - 2.35, 0.28, 1.7, '#d8342c'); s.rect(g, h - 2.86, 2, 0.32, '#2f6a5a'); for (const x of [g + 0.2, g + 0.75, g + 1.3]) s.rect(x, h - 2.8, 0.3, 0.2, '#e8c25c'); s.rect(g - 0.6, h - 0.35, 3.2, 0.35, '#b9b4ac'); s.rect(0, 0, w, 0.85, tile); for (let x = 0.03; x < w; x += 0.24) { s.rect(x, 0, 0.09, 0.8, '#868b8f'); s.ell(x + 0.045, 0.82, 0.08, 0.07, '#9a9fa2'); } });
/** A lane house of Shanghai: brick, a stone frame around a black double door, and wooden shutters. */
export const shikumen = ({ brick = '#a8604a', joint = '#92503d', stone = '#d9cdb8', shut = '#7a3b2e' } = {}) => over((s, w, h, f) => { s.rect(0, 0, w, h, brick); for (let y = 0, r = 0; y < h; y += 0.26, r++) { s.rect(0, y, w, 0.03, joint); for (let x = (r % 2) * 0.3; x < w; x += 0.6) s.rect(x, y, 0.03, 0.26, joint); } for (const y of [0, h - f.ground - 0.1]) { s.rect(0, y, w, 0.3, stone); } const d = w / 2 - 0.9; s.rect(d - 0.35, h - 3.5, 2.5, 3.5, stone); s.poly([[d - 0.55, h - 3.5], [d + 2.35, h - 3.5], [d + 0.9, h - 4.15]], stone); s.ell(d + 0.9, h - 3.6, 0.3, 0.16, '#b9a88c'); s.rect(d, h - 2.9, 1.8, 2.9, '#26252e'); s.rect(d + 0.88, h - 2.9, 0.04, 2.9, '#4a4860'); for (const x of [d + 0.68, d + 1.1]) s.ring(x, h - 1.4, 0.1, 0.035, '#d9b36a'); for (let r = 0; r < f.floors - 1; r++) for (const x of [w * 0.2, w * 0.7]) { const y = h - f.ground - (r + 1) * f.floor + 0.8; s.rect(x - 0.75, y - 0.1, 1.7, 1.75, stone); s.rect(x - 0.65, y, 0.4, 1.5, shut); s.rect(x + 0.45, y, 0.4, 1.5, shut); s.rect(x - 0.25, y, 0.7, 1.5, '#5b7a94'); s.rect(x + 0.08, y, 0.05, 1.5, '#f4f1ea'); } });
/** Mud brick of central Arabia: small triangles as vents, stepped battlements, a door with painted panels. */
export const mud = ({ wall = '#cfa878', dark = '#b38c5e', edge = '#f0e2c8', door = '#7a4a2c' } = {}) => over((s, w, h) => { s.rect(0, 0, w, h, wall); for (let i = 0; i < w * h * 0.6; i++) s.rect(rnd(i) * w, rnd(i + 80) * h, 0.4, 0.05, dark); for (let x = 0; x < w; x += 0.9) { s.poly([[x + 0.1, 0.75], [x + 0.45, 0], [x + 0.8, 0.75]], edge); } s.rect(0, 0.75, w, 0.12, edge); for (const y of [h * 0.3, h * 0.48]) for (let x = 0.7; x < w - 0.5; x += 1.1) s.poly([[x, y + 0.4], [x + 0.2, y], [x + 0.4, y + 0.4]], '#5b4030'); const d = w * 0.55; s.rect(d - 0.12, h - 2.62, 1.64, 2.62, edge); s.rect(d, h - 2.5, 1.4, 2.5, door); for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) { s.rect(d + 0.1 + k * 0.65, h - 2.4 + r * 0.6, 0.55, 0.45, ['#c8502c', '#3f7f6a', '#e3b54a', '#3b3848'][(r + k) % 4]); s.ell(d + 0.375 + k * 0.65, h - 2.18 + r * 0.6, 0.14, 0.14, edge); } s.rect(1.2, h - 2.4, 0.8, 1, '#5b4030'); for (let k = 0; k < 0.8; k += 0.2) s.rect(1.2 + k, h - 2.4, 0.05, 1, door); });

// Things for squares and quays
/** A parasol with a table and guests. */
export const parasol = (K, x, z, { c = '#f4f1ea', d = '#c8333b', clue, skin = '#e2b08a' } = {}) => { K.sprite(texture(3, 2.7, 34, (s) => { s.rect(1.46, 0.3, 0.08, 2.3, '#8a7a6a'); for (let i = 0; i < 6; i++) s.poly([[1.5, 0], [i * 0.5, 0.75], [i * 0.5 + 0.5, 0.75]], i % 2 ? c : d); s.rect(0, 0.74, 3, 0.12, d); s.rect(0.95, 1.85, 1.1, 0.07, '#c9c4cc'); s.rect(1.46, 1.9, 0.08, 0.7, '#6d6b7a'); s.rect(1.1, 1.68, 0.09, 0.17, '#e3b54a'); s.rect(1.7, 1.7, 0.12, 0.15, '#ffffff'); for (const [a, t, h] of [[0.55, '#3f6fa3', '#3b2a22'], [2.4, '#e8d6b4', '#262531']]) { s.rrect(a - 0.2, 1.62, 0.42, 0.55, 0.1, t); s.ell(a, 1.45, 0.14, 0.17, skin); s.ell(a, 1.36, 0.16, 0.1, h); s.rect(a - 0.18, 2.12, 0.38, 0.12, '#3c4a78'); s.rect(a - 0.16, 2.2, 0.12, 0.42, '#3c4a78'); s.rect(a + 0.06, 2.2, 0.12, 0.42, '#3c4a78'); } }), x, 0.12, z, 3, 2.7, { clue }); K.solid.push([x - 0.9, x + 0.9, z - 0.5, z + 0.5]); };
/** A bench. */
export const bench = (K, x, z, c = '#8a5a34') => { K.sprite(texture(1.8, 0.9, 30, (s) => { for (const y of [0.05, 0.22]) s.rect(0, y, 1.8, 0.12, c); s.rect(0, 0.48, 1.8, 0.1, c); for (const x of [0.15, 1.55]) s.rect(x, 0.05, 0.08, 0.85, '#3b3848'); }), x, 0.12, z, 1.8, 0.9, {}); K.solid.push([x - 0.8, x + 0.8, z - 0.2, z + 0.2]); };
/** A boat beside a quay: draw(s, len, h) paints its side; top is the colour of its deck, w its width. */
export function boat(K, x, z, len, h, draw, { y = -1.5, w = 3, clue, top = '#b9854e', deck = 0.5, light = 1, flip, crew } = {}) { const t = texture(len, h, 26, (s, L, H) => draw(s, L, H)), a = flip ? z + len : z, b = flip ? z : z + len; if (crew) K.quad(texture(len, h, 26, (s, L, H) => crew(s, L, H)), [[x, y + h, a], [x, y + h, b], [x, y, b], [x, y, a]], { clue, light }); for (const [q, l] of [[x + w / 2, 1], [x - w / 2, 0.9]]) K.quad(t, [[q, y + h, a], [q, y + h, b], [q, y, b], [q, y, a]], { clue, light: l * light }); K.quad(flat(top), [[x - w / 2, y + h * deck, z + len * 0.96], [x + w / 2, y + h * deck, z + len * 0.96], [x + w / 2, y + h * deck, z + len * 0.05], [x - w / 2, y + h * deck, z + len * 0.05]], { clue, light: 0.95 * light }); }
/** The hull of a wooden boat, for draw in boat(). */
export const hull = (s, L, H, y, c, line = '#ffffff', curl = 0.35) => { s.poly([[0, y - curl], [L * 0.12, y], [L * 0.88, y], [L, y - curl * 1.4], [L * 0.9, H], [L * 0.1, H]], c); s.poly([[0, y - curl], [L * 0.12, y], [L * 0.88, y], [L, y - curl * 1.4], [L, y - curl * 1.4 + 0.14], [L * 0.88, y + 0.14], [L * 0.12, y + 0.14], [0, y - curl + 0.14]], line); };
/** Washing on poles from one side to the other. */
export const washing = (K, X, zs, { y = 4.6, clue, pole = '#c9a45c' } = {}) => zs.forEach((z, i) => { const w = X * 2, t = texture(w, 1.3, 30, (s) => { s.rect(0, 0, w, 0.06, pole); for (let k = 0, x = 0.35; x < w - 0.6; k++) { const c = ['#e4525c', '#ffffff', '#3f6fa3', '#ffc52e', '#8fb8c4', '#d8a0b4'][(k + i * 2) % 6], a = 0.45 + rnd(k + i) * 0.35, h = 0.6 + rnd(k * 3 + i) * 0.55; s.rect(x, 0.03, a, h, c); if (k % 3 === 0) { s.rect(x - 0.12, 0.03, a + 0.24, 0.24, c); } x += a + 0.14 + rnd(k + 5) * 0.2; } }); K.quad(t, [[-X, y + 1.3 + (i % 2) * 0.7, z], [X, y + 1.3 + (i % 2) * 0.7, z], [X, y + (i % 2) * 0.7, z], [-X, y + (i % 2) * 0.7, z]], { clue, sway: 0.03, light: 0.98 }); });
/** A low wall, a hedge or a fence along z. */
export const lowWall = (K, x, z0, z1, h, c, { w = 0.3, cap = '#d9d3c8', clue, gaps = [] } = {}) => { let a = z0; for (const [p, q] of [...gaps, [z1, z1]]) { if (p > a) { block(K, x - w / 2, x + w / 2, a, p, 0.1, h, { front: typeof c === 'string' ? flat(c) : c, side: typeof c === 'string' ? flat(c) : c, top: flat(cap), clue }); } a = q; } };
