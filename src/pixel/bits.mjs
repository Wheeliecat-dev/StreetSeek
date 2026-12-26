// A kit for compact cities: one house front with many options, goods for any shop, towers from a list, and one call that furnishes a place.
import { INK, S, dome, each, make, over, rnd, spire, texture, tier } from './lands.mjs';
import { bike, cafe, crates, flowers, prop, shelf, stand, table } from './props.mjs';

const darker = (c, k = 0.82) => '#' + c.slice(1).match(/../g).map((v) => Math.round(parseInt(v, 16) * k).toString(16).padStart(2, '0')).join('');
const pick = (v, i) => (Array.isArray(v) ? v[i % v.length] : v);
/**
 * House fronts, as paint for looks(). trim: edges, glass, shut: shutters, iron: balconies, brick, beams: timber frame, arch: round windows,
 * band: line per floor, foot: colour of the lowest metre, tiles: pattern, wood: boards, doors, open: arches at street level. An option may be a list, one per look.
 */
export const front = (o = {}) => (c, i) => over((s, W, H, f) => {
  const { trim = '#f4f1ea', glass = '#4f6276', shut, iron, brick, beams, arch, band, foot, tiles, wood, doors = ['#5b3a28', '#2f5a48', '#33507a', '#7a2f2a'], open, ww = 0.95, wh = 1.75, bars = true } = Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'doors' ? v : (k === 'brick' || k === 'wood') && pick(v, i) === true ? darker(c) : pick(v, i)])), g = H - f.ground, b = W / f.n;
  s.rect(0, 0, W, H, c);
  if (brick) for (let y = 0, r = 0; y < H; y += 0.24, r++) { s.rect(0, y, W, 0.04, brick, 0.6); for (let x = (r % 2) * 0.3; x < W; x += 0.6) if (rnd(x * 5 + r) > 0.6) s.rect(x, y, 0.5, 0.2, brick, 0.3); } else if (wood) for (let y = 0; y < H; y += 0.26) s.rect(0, y, W, 0.05, wood, 0.6); else for (let k = 0; k < W * H * 0.4; k++) s.rect(rnd(k + i) * W, rnd(k + 90) * H, 0.45, 0.07, INK, 0.06);
  if (tiles) for (let y = 0; y < g; y += 0.5) for (let x = 0; x < W; x += 0.5) { s.rect(x + 0.17, y + 0.17, 0.18, 0.18, tiles); s.rect(x, y, 0.09, 0.09, tiles); }
  if (beams) for (let r = 0; r < f.floors - 1; r++) { const y = g - (r + 1) * f.floor; s.rect(0, y, W, 0.24, beams); s.rect(0, y + f.floor - 0.2, W, 0.24, beams); for (let k = 0; k <= f.n * 2; k++) s.rect(Math.min(W - 0.2, k * b / 2), y, 0.2, f.floor, beams); for (const [x, m] of [[0, 1], [W, -1]]) s.line(x, y + f.floor, x + m * b * 0.5, y, 0.18, beams); }
  if (band) for (let r = 0; r < f.floors; r++) s.rect(0, g - r * f.floor - 0.1, W, 0.2, band);
  s.rect(0, 0, W, 0.35, trim); s.rect(0, 0.35, W, 0.1, INK, 0.2);
  const pane = (x, y, w, h) => { const t = 0.13; if (arch) { s.ell(x, y, w / 2 + t, w / 2 + t, trim); s.ell(x, y, w / 2, w / 2, glass); } s.rect(x - w / 2 - t, y - (arch ? 0 : t), w + t * 2, h + t * 2, trim); s.rect(x - w / 2, y, w, h, glass); s.poly([[x - w / 2, y], [x, y], [x - w / 2, y + h * 0.6]], '#ffffff', 0.25); if (bars) { s.rect(x - 0.03, y - (arch ? w * 0.4 : 0), 0.06, h, trim); s.rect(x - w / 2, y + h * 0.4, w, 0.05, trim); } };
  each(s, W, H, f, (x, y, _b, r, k) => { const Y = y + (f.floor - wh) * 0.45; pane(x, Y, ww, iron && (k + r) % 2 === 0 ? f.floor - 0.35 - (Y - y) : wh); if (shut) for (const q of [-ww / 2 - 0.58, ww / 2 + 0.16]) { s.rect(x + q, Y, 0.42, wh, shut); for (let v = 0.15; v < wh; v += 0.22) s.rect(x + q, Y + v, 0.42, 0.05, INK, 0.18); } if (iron && (k + r) % 2 === 0) { const u = ww / 2 + 0.4; s.rect(x - u, y + f.floor - 1.05, u * 2, 0.06, iron); for (let q = -u; q <= u; q += 0.17) s.rect(x + q, y + f.floor - 1.05, 0.04, 0.95, iron); s.rect(x - u, y + f.floor - 0.12, u * 2, 0.12, trim); } });
  if (foot) s.rect(0, H - 0.9, W, 0.9, foot);
  for (let k = 0; k < f.n; k++) { const x = (k + 0.5) * b, w = Math.min(1.5, b - 0.5), h = Math.min(2.9, f.ground - 0.5); if (open) { const u = b * 0.4; s.rect(x - u, H - f.ground + u + 0.5, u * 2, f.ground, '#4a4250'); s.ell(x, H - f.ground + u + 0.5, u, u, '#4a4250'); s.ring(x, H - f.ground + u + 0.5, u, 0.12, trim); s.rect(x - u, H - 0.6, u * 2, 0.6, '#6d6470'); } else if ((k + i) % 2) { s.rect(x - w / 2 - 0.15, H - h - 0.15, w + 0.3, h + 0.15, trim); s.rect(x - w / 2, H - h, w, h, pick(doors, i + k)); s.rect(x - 0.03, H - h, 0.06, h, INK, 0.3); s.rect(x - w / 2 + 0.12, H - h + 0.15, w - 0.24, 0.45, '#a9c4d8'); s.rect(x + 0.1, H - 1.2, 0.08, 0.16, '#f2c84a'); } else pane(x, H - f.ground + 1, w, 1.7); }
});

const flip = (c) => (c === '#ffffff' ? '#d3cbd6' : '#ffffff');
/** One thing on a shelf that stands on y. */
const GOODS = {
  shirt: (s, x, y, c) => { s.rrect(x - 0.2, y - 0.6, 0.4, 0.56, 0.05, c); s.poly([[x - 0.2, y - 0.6], [x - 0.36, y - 0.42], [x - 0.28, y - 0.32], [x - 0.18, y - 0.42]], c); s.poly([[x + 0.2, y - 0.6], [x + 0.36, y - 0.42], [x + 0.28, y - 0.32], [x + 0.18, y - 0.42]], c); s.ell(x, y - 0.6, 0.09, 0.05, INK, 0.5); },
  hat: (s, x, y, c) => { s.ell(x, y - 0.06, 0.3, 0.07, c); s.ell(x, y - 0.16, 0.18, 0.16, c); s.rect(x - 0.18, y - 0.13, 0.36, 0.05, INK, 0.4); },
  bottle: (s, x, y, c) => { s.rrect(x - 0.09, y - 0.38, 0.18, 0.38, 0.04, c); s.rect(x - 0.035, y - 0.55, 0.07, 0.2, c); s.rect(x - 0.09, y - 0.26, 0.18, 0.13, '#f4f1ea'); },
  jar: (s, x, y, c) => { s.rrect(x - 0.14, y - 0.32, 0.28, 0.32, 0.05, c); s.rect(x - 0.13, y - 0.39, 0.26, 0.08, '#8a5a34'); s.rect(x - 0.1, y - 0.22, 0.2, 0.1, '#fff4e0'); },
  cup: (s, x, y, c) => { s.rect(x - 0.13, y - 0.24, 0.26, 0.24, c); s.ring(x + 0.17, y - 0.13, 0.07, 0.03, c); s.rect(x - 0.1, y - 0.24, 0.2, 0.04, '#5b3a28'); s.line(x - 0.04, y - 0.3, x + 0.02, y - 0.42, 0.03, '#ffffff'); },
  plate: (s, x, y, c) => { s.ell(x, y - 0.25, 0.25, 0.25, c); s.ring(x, y - 0.25, 0.2, 0.04, flip(c)); for (let k = 0; k < 6; k++) s.ell(x + Math.cos(k) * 0.1, y - 0.25 + Math.sin(k) * 0.1, 0.035, 0.035, flip(c)); },
  ball: (s, x, y, c) => { s.ell(x, y - 0.13, 0.14, 0.13, c); s.ell(x - 0.04, y - 0.17, 0.04, 0.03, '#ffffff'); },
  box: (s, x, y, c) => { s.rect(x - 0.2, y - 0.3, 0.4, 0.3, c); s.rect(x - 0.03, y - 0.3, 0.06, 0.3, flip(c)); s.rect(x - 0.2, y - 0.18, 0.4, 0.05, flip(c)); },
  book: (s, x, y, c) => { s.rect(x - 0.13, y - 0.42, 0.26, 0.42, c); s.rect(x - 0.08, y - 0.34, 0.16, 0.05, '#fff4e0'); s.rect(x - 0.13, y - 0.42, 0.04, 0.42, INK, 0.3); },
  loaf: (s, x, y, c) => { s.ell(x, y - 0.1, 0.23, 0.11, c); for (const q of [-0.1, 0, 0.1]) s.line(x + q - 0.03, y - 0.06, x + q + 0.03, y - 0.16, 0.025, '#fff0cc'); },
  fish: (s, x, y, c) => { s.ell(x, y - 0.12, 0.26, 0.1, c); s.poly([[x + 0.2, y - 0.12], [x + 0.36, y - 0.24], [x + 0.36, y]], c); s.ell(x - 0.17, y - 0.14, 0.025, 0.025, INK); s.line(x - 0.1, y - 0.06, x + 0.15, y - 0.06, 0.03, '#ffffff'); },
  bag: (s, x, y, c) => { s.poly([[x - 0.17, y - 0.32], [x + 0.17, y - 0.32], [x + 0.22, y], [x - 0.22, y]], c); s.ring(x, y - 0.36, 0.11, 0.035, c); s.rect(x - 0.19, y - 0.16, 0.38, 0.05, flip(c)); },
  roll: (s, x, y, c) => { s.rect(x - 0.13, y - 0.58, 0.26, 0.58, c); for (let k = 0; k < 4; k++) s.rect(x - 0.13, y - 0.5 + k * 0.14, 0.26, 0.035, flip(c), 0.8); },
  bowl: (s, x, y, c) => { s.poly([[x - 0.22, y - 0.18], [x + 0.22, y - 0.18], [x + 0.11, y], [x - 0.11, y]], '#f4f1ea'); s.ell(x, y - 0.19, 0.21, 0.08, c); s.ell(x - 0.06, y - 0.22, 0.04, 0.03, '#4c9b57'); s.ell(x + 0.08, y - 0.2, 0.04, 0.03, '#ffffff'); },
  stick: (s, x, y, c) => { s.rect(x - 0.012, y - 0.5, 0.025, 0.5, '#e8d6b4'); for (let k = 0; k < 4; k++) s.ell(x, y - 0.17 - k * 0.095, 0.075, 0.05, c); },
  cone: (s, x, y, c) => { s.poly([[x - 0.24, y], [x + 0.24, y], [x, y - 0.42]], c); s.poly([[x + 0.05, y], [x + 0.24, y], [x, y - 0.42]], INK, 0.15); },
  pot: (s, x, y, c) => { s.ell(x, y - 0.18, 0.19, 0.18, c); s.rect(x - 0.08, y - 0.44, 0.16, 0.12, c); s.rect(x - 0.12, y - 0.47, 0.24, 0.05, flip(c)); s.rect(x - 0.18, y - 0.2, 0.36, 0.04, flip(c)); },
  mask: (s, x, y, c) => { s.ell(x, y - 0.27, 0.2, 0.26, c); for (const q of [-0.08, 0.08]) s.ell(x + q, y - 0.31, 0.045, 0.035, INK); s.ell(x, y - 0.13, 0.08, 0.03, '#c8283a'); s.rect(x - 0.02, y - 0.27, 0.04, 0.08, INK, 0.4); },
  doll: (s, x, y, c) => { s.poly([[x - 0.1, y - 0.34], [x + 0.1, y - 0.34], [x + 0.18, y], [x - 0.18, y]], c); s.ell(x, y - 0.44, 0.1, 0.11, '#f0c7a4'); s.ell(x, y - 0.51, 0.11, 0.06, flip(c)); },
  shoe: (s, x, y, c) => { s.poly([[x - 0.2, y], [x - 0.2, y - 0.22], [x - 0.06, y - 0.2], [x + 0.08, y - 0.1], [x + 0.26, y - 0.08], [x + 0.26, y]], c); s.rect(x - 0.2, y - 0.03, 0.46, 0.04, INK); },
  flower: (s, x, y, c) => { s.poly([[x - 0.1, y - 0.18], [x + 0.1, y - 0.18], [x + 0.07, y], [x - 0.07, y]], '#b8604a'); for (let k = 0; k < 5; k++) s.ell(x + Math.cos(k * 1.26) * 0.1, y - 0.36 + Math.sin(k * 1.26) * 0.1, 0.07, 0.07, c); s.ell(x, y - 0.36, 0.05, 0.05, '#ffd23c'); },
  lamp: (s, x, y, c) => { s.ell(x, y - 0.3, 0.17, 0.2, c); s.rect(x - 0.07, y - 0.52, 0.14, 0.05, '#c98a2f'); s.rect(x - 0.07, y - 0.12, 0.14, 0.05, '#c98a2f'); s.rect(x - 0.02, y - 0.08, 0.04, 0.08, '#c98a2f'); s.rect(x - 0.02, y - 0.46, 0.04, 0.32, '#ffffff', 0.4); },
};
const WIDE = { shirt: 0.8, hat: 0.68, fish: 0.72, box: 0.52, plate: 0.56, bowl: 0.54, loaf: 0.52, shoe: 0.6, bag: 0.52, cone: 0.54, pot: 0.46, mask: 0.48 };
/** Goods for a shop window (or a stall with st). Kinds and colours take turns: 'hat bag', ['#…', …]. draw may be your own (s, x, y, i). */
const paint = (kinds, colours) => { const k = typeof kinds === 'string' ? kinds.split(' ') : null; return [k ? (s, x, y, i) => GOODS[k[i % k.length]](s, x, y, colours[(i * 7 + (i >> 1)) % colours.length], i) : kinds, k ? Math.max(...k.map((q) => WIDE[q] ?? 0.42)) : colours ?? 0.6]; };
export const sh = (kinds, colours) => { const [draw, step] = paint(kinds, colours); return shelf(draw, { step }); };
export const st = (kinds, colours) => { const [draw, step] = paint(kinds, colours); return table(draw, step); };

/** A building far away, from parts: [x, width, y0, y1, colour, dark, openings, top, its colour, its dark, its height]. top: spire, dome, gable, cren, hip. */
export const stack = (w, h, parts, extra, ppm = 9) => make(w, h, (s) => {
  for (const [x, W, y0, y1, c, d, n = 0, top, tc = '#8d93a6', td = '#6f758a', k = W * 0.6] of parts) {
    tier(s, x, W, y0, y1, c, d, n);
    if (top === 'spire') spire(s, x, W * 1.05, y1, y1 + k, tc, td); if (top === 'dome') dome(s, x, y1, W / 2, tc, td, (k * 2) / W);
    if (top === 'gable') { s.poly([[x - W / 2 - 0.4, -y1], [x + W / 2 + 0.4, -y1], [x, -y1 - k]], tc); s.poly([[x - W / 2 + 0.8, -y1], [x + W / 2 - 0.8, -y1], [x, -y1 - k + 0.6]], c); }
    if (top === 'hip') { s.poly([[x - W / 2 - 0.4, -y1], [x + W / 2 + 0.4, -y1], [x + W * 0.36, -y1 - k], [x - W * 0.36, -y1 - k]], tc); s.rect(x - W * 0.36, -y1 - k, W * 0.72, 0.25, td); }
    if (top === 'cren') for (let q = -W / 2 - 0.3; q < W / 2; q += 1.1) s.rect(x + q, -y1 - 0.8, 0.65, 0.85, c);
  }
  extra?.(s);
}, ppm);
/** A mountain with a light and a dark side. */
export const peak = (w, h, c = '#7d8a9a', d = '#66738a', snow = '#f4f6fa', at = 0) => make(w, h, (s) => { const p = []; for (let i = 0; i <= 24; i++) { const x = -w / 2 + (i * w) / 24, q = 1 - Math.abs(x - at) / (w / 2 + (x > at ? -at : at)); p.push([x, -Math.max(0, h * 0.97 * q ** 1.15 * (0.9 + rnd(i + w) * 0.13))]); } p[0][1] = p[24][1] = 0; s.poly(p, c); for (let i = 0; i < 23; i++) if (p[i][0] >= at) s.poly([[p[i][0], p[i][1]], [p[i + 1][0], p[i + 1][1]], [p[i + 1][0] - w * 0.05, 0], [p[i][0] - w * 0.05, 0]], d, 0.55); if (snow) for (let i = 1; i < 24; i++) { const t = -p[i][1] - h * 0.55; if (t > 0) s.poly([[p[i][0] - w / 24, p[i - 1][1]], [p[i][0], p[i][1]], [p[i][0] + w / 24, p[i + 1][1]], [p[i][0] + w * 0.012, p[i][1] + t * 0.7]], snow); } }, 6);
/** Towers of flats and offices in a row. */
export const blocks = (w, h, n, colours, seed = 1) => make(w, h, (s) => { for (let i = 0; i < n; i++) { const W = (w / n) * (0.8 + rnd(i + seed) * 0.5), x = Math.min(w / 2 - W, -w / 2 + (i * w) / n), H = h * (0.4 + rnd(i * 3 + seed) * 0.58), c = colours[i % colours.length]; s.rect(x, -H, W, H, c); s.rect(x + W * 0.75, -H, W * 0.25, H, INK, 0.15); for (let y = 1.2; y < H - 1; y += 1.7) for (let q = 0.5; q < W - 0.8; q += 1.4) s.rect(x + q, -H + y, 0.85, 0.85, rnd(q * 5 + y + i) > 0.25 ? '#5d7488' : '#ffe9a8'); } }, 7);

/** Houses next to each other from looks H. list: number, or [number, name, colour, show, clue, more of the shop]; without a name only the last counts. */
export const houses = (T, side, a, from, H, list, q) => T.row(side, a, from, list.map((e) => { if (!Array.isArray(e)) return H[e % H.length]; const h = H[e[0] % H.length], [, name, back, show, clue, more] = e; return [h, name ? { name, back, show, clue, w: Math.min(6.2, (h.w ?? 12) - 0.8), ...more } : more]; }), q);
/** Flags from coloured bands: 'h' lying, 'v' standing. extra draws on it. */
export const flagOf = (dir, colours, extra, w = 2, h = 1.3) => S.flag(w, h, (s) => { const n = colours.length; colours.forEach((c, i) => (dir === 'h' ? s.rect(0, (i * h) / n, w, h / n + 0.02, c) : s.rect((i * w) / n, 0, w / n + 0.02, h, c))); extra?.(s, w, h); });
/**
 * Furnishes a place in one call. lamps, benches: [x, z, guests], trees: [kind, x, z, w, h], bikes: [x, z, colour], flowers, crates, cats: [x, z],
 * tables: [x, z] with cloths and shade, stand: [who, x, z, back], lanes: [x, z0, z1, how many walkers], autos: arguments of T.auto.
 */
export function fill(T, o) {
  for (const p of o.lamps ?? []) T.lamp(...p); for (const p of o.benches ?? []) T.bench(...p); for (const p of o.trees ?? []) T.tree(...p); for (const p of o.cats ?? []) T.cat(...p); for (const p of o.autos ?? []) T.auto(...p);
  for (const [x, z, c = '#3f6fa3'] of o.bikes ?? []) prop(T, bike(c), x, z, 1.7, 1.1, undefined, 0.5); for (const [x, z] of o.flowers ?? []) prop(T, flowers, x, z, 1.8, 1.1, undefined, 0.8); for (const [x, z, c = '#d8703a'] of o.crates ?? []) prop(T, crates('#c08a50', '#8a5a34', c), x, z, 1.4, 1.1, undefined, 0.6);
  if (o.tables) cafe(T, o.tables, o.cloths, o.shade); stand(T, o.stand ?? []); let who = o.first ?? 0;
  T.go((o.lanes ?? []).flatMap(([x, a, b, n = 1]) => Array.from({ length: n }, (_, k) => [who++ % 6, x + (k % 2) * 0.25, a, b, a + ((k + 0.5) * (b - a)) / n, k % 2 ? -1 : 1, 0.7 + ((who * 3) % 5) * 0.12])));
}
/** A menu board that carries a clue of its own. */
export const menu = (T, clue, x, z, rows) => { const n = T.K.quads.length; T.menu(x, z, rows); for (const q of T.K.quads.slice(n)) if (q.clue === 'menu') q.clue = clue; };
/** A wide building as a flat front that does not turn with the camera. side as in row: S faces who walks north, R stands on the right, a is its line, at the middle. */
export const view = (T, m, side, a, at, clue, { k = 1, y = 0 } = {}) => { const h = (m.w * k) / 2, [x0, z0, x1, z1] = { S: [at - h, a, at + h, a], N: [at + h, a, at - h, a], R: [a, at + h, a, at - h], L: [a, at - h, a, at + h] }[side]; T.K.quad(m.tex, [[x0, y + m.h * k, z0], [x1, y + m.h * k, z1], [x1, y, z1], [x0, y, z0]], { clue }); };
/** A figure from the front with its feet on (x, y), 1.8 k high: for statues, guards, musicians. robe: long clothes, hat(s, x, y, k) draws from the crown. */
export const man = (s, x, y, k = 1, { skin = '#e8b48c', top = '#3f6fa3', legs = '#3b3848', hair = '#3b2a26', robe, sleeve = top, arms = 'down', hat, belt } = {}) => {
  const p = (a, b, w, h, c) => s.rect(x + a * k, y - b * k, w * k, h * k, c);
  if (robe) s.poly([[x - 0.22 * k, y - 1.3 * k], [x + 0.22 * k, y - 1.3 * k], [x + 0.32 * k, y - 0.06 * k], [x - 0.32 * k, y - 0.06 * k]], robe); else { p(-0.19, 0.75, 0.16, 0.75, legs); p(0.03, 0.75, 0.16, 0.75, legs); }
  p(-0.21, 0.07, 0.18, 0.07, INK); p(0.03, 0.07, 0.18, 0.07, INK); s.rrect(x - 0.25 * k, y - 1.36 * k, 0.5 * k, 0.68 * k, 0.08 * k, top); if (belt) p(-0.25, 0.86, 0.5, 0.08, belt);
  for (const q of [-1, 1]) { const up = arms === 'up' || (arms === 'one' && q > 0), X = x + q * 0.31 * k; if (arms === 'front') { s.line(X, y - 1.24 * k, x + q * 0.12 * k, y - 0.95 * k, 0.12 * k, sleeve); s.ell(x + q * 0.08 * k, y - 0.94 * k, 0.06 * k, 0.06 * k, skin); } else { s.line(X, y - 1.26 * k, X + q * (up ? 0.16 : 0.04) * k, y - (up ? 1.66 : 0.78) * k, 0.12 * k, sleeve); s.ell(X + q * (up ? 0.17 : 0.04) * k, y - (up ? 1.7 : 0.72) * k, 0.07 * k, 0.07 * k, skin); } }
  s.ell(x, y - 1.55 * k, 0.16 * k, 0.19 * k, skin); if (hair) { s.ell(x, y - 1.68 * k, 0.18 * k, 0.1 * k, hair); for (const q of [-0.17, 0.12]) p(q, 1.68, 0.05, 0.16, hair); } for (const q of [-0.09, 0.05]) p(q, 1.58, 0.04, 0.05, INK); hat?.(s, x, y - 1.72 * k, k);
};
/** People drawn with man(), as something to put down: list of [x, options]. */
export const people = (list, W = 1.2, h = 2, extra) => texture(W, h, 40, (s) => { for (const [x, o] of list) man(s, x, h, 1, o); extra?.(s, W, h); });

/** A wide public building seen from the front: rows of n windows, a roof, a gabled middle part (ped) and a door. extra draws on top. */
export const hall = (W, H, c, { n = 9, rows = 3, roof, rh = 4, trim = '#fbf4e4', glass = '#5d6a84', arch, ped, door = '#4a3f3a', extra, ppm = 9, up = 4 } = {}) => make(W + 4, H + (roof ? rh : 0) + up + (ped ? 4 : 0), (s) => {
  s.rect(-W / 2, -H, W, H, c); const b = W / n, h = H / rows; if (roof) s.poly([[-W / 2 - 0.6, -H], [W / 2 + 0.6, -H], [W / 2 - rh * 0.7, -H - rh], [-W / 2 + rh * 0.7, -H - rh]], roof);
  if (ped) { s.rect(-ped / 2, -H - 0.8, ped, H + 0.8, trim); s.rect(-ped / 2 + 0.5, -H, ped - 1, H, c); s.poly([[-ped / 2 - 0.6, -H - 0.8], [ped / 2 + 0.6, -H - 0.8], [0, -H - 0.8 - ped * 0.24]], trim); s.poly([[-ped / 2 + 1, -H - 1.1], [ped / 2 - 1, -H - 1.1], [0, -H - 0.8 - ped * 0.19]], c); }
  for (let r = 0; r < rows; r++) { s.rect(-W / 2, -(r + 1) * h, W, 0.35, trim); for (let i = 0; i < n; i++) { const x = -W / 2 + (i + 0.5) * b, w = b * 0.42, y = -r * h - h * 0.2, k = h * 0.56; if (r === 0 && Math.abs(x) < b * 0.6) { s.rect(x - w * 0.7, -h * 0.75, w * 1.4, h * 0.75, door); if (arch) s.ell(x, -h * 0.75, w * 0.7, w * 0.7, door); continue; } s.rect(x - w / 2 - 0.2, y - k - 0.2, w + 0.4, k + 0.4, trim); s.rect(x - w / 2, y - k, w, k, glass); if (arch) { s.ell(x, y - k, w / 2 + 0.2, w / 2 + 0.2, trim); s.ell(x, y - k, w / 2, w / 2, glass); } } }
  extra?.(s);
}, ppm);
/** Rounded hills behind each other, the last colour in front, with trees or roofs from dots. */
export const hills = (W, H, colours, { seed = 1, dots, n = 90 } = {}) => make(W, H, (s) => { colours.forEach((c, k) => { const h = H * (0.95 - k * 0.27), p = [[-W / 2, 0]]; for (let i = 0; i <= 20; i++) p.push([-W / 2 + (i * W) / 20, -Math.min(H, h * (0.55 + 0.42 * Math.sin(i * (0.5 + k * 0.13) + seed + k * 2) ** 2) * Math.min(1, 0.35 + Math.min(i, 20 - i) / 6))]); s.poly([...p, [W / 2, 0]], c); }); if (dots) for (let i = 0; i < n; i++) { const w = W / 70 + rnd(i) * (W / 90); s.rect(-W / 2 + rnd(i + seed) * (W - w), -rnd(i + 40) * H * 0.38 - w, w, w * 0.8, dots[i % dots.length]); } }, 5);
/** A street with houses on one or both sides. w: half its width, g: paving, road: [x0, x1]. */
export const lane = (T, H, { w = 5.6, g, road, left, right, from = -22, back = 60, end = 130, rx = w, to = right ? rx + back : rx, asphalt = S.asphalt(8, null) } = {}) => { T.floor(g, -w - back, to, -80, end, 0, [3, 3]); if (road) T.floor(asphalt, road[0], road[1], -80, end, 0.02, [8, 8]); if (left) houses(T, 'L', -w, from, H, left, {}); if (right) houses(T, 'R', rx, from, H, right, {}); };
/** Water to the right of x, with a wall and an edge you cannot cross. */
export const quay = (T, { x = 7, to = 60, y = -1.8, c = ['#4f8a94', '#5a96a0', '#74aab0'], wall = '#a89c8c', a = -14, b = 60, rail, clue } = {}) => { T.water(x, to, -140, 220, y, S.pave(...c, 4, 0.6), clue); T.plane(S.pave(wall, wall, '#7a7068', 1.4, 0.7), x, 220, x, -140, y, 0, [3, 2]); T.solid.push([x - 0.4, x + 0.4, a, b]); if (rail) T.rail(x - 0.3, a, x - 0.3, b, 0, rail, 1); };
/** A tram, or with bus a bus. */
export const tram = (T, x, z, clue, o) => S.vehicle(T.K, S.wagon({ len: 11, w: 2.4, body: '#d8283a', low: '#b01f2f', band: '#ffffff', modern: true, wire: !o.bus, ...o }), x, z, { clue, y: o.y ?? 0.05 });
/** People of bronze or stone on a plinth, seen from the front. men: [x, options for man()]. label is a drawing on the plinth. */
export const statue = (men, { W = 2.4, H = 4.2, plinth = 1.7, c = '#6a7f74', dark = '#55685f', base = '#b8b0a4', k = 1.3, extra } = {}) => texture(W, H, 30, (s) => { const y = H - plinth; s.rect(0.1, y, W - 0.2, plinth, base); s.rect(0, y, W, 0.16, '#d0c8bc'); s.rect(0, H - 0.25, W, 0.25, '#9a9286'); for (const [x, o] of men) man(s, x, y, k, { skin: c, top: c, legs: dark, hair: dark, sleeve: dark, ...o }); extra?.(s, y); });
