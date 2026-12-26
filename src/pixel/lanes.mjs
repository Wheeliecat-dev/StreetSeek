// Opens a row of houses: alleys, side streets, and gateways to a courtyard. Everything new is on empty ground behind the row.
import { INK, rnd } from './gfx.mjs';
import { face, plant, texture } from './common.mjs';
import { cat, lamp, pane, parking } from './parts.mjs';
import { cars } from './cars.mjs';
import { TREES } from './town.mjs';
import { benchTex } from './scene.mjs';
import { flat, pave } from './street.mjs';
import * as A from './lifekit.mjs';
import { mid } from './survey.mjs';

const picture = (w, h, d) => ({ levels: [{ w, h, d }] });
/** The columns of a picture from one place to another. */
function crop({ levels: [{ w, h, d }] }, from, to) { const n = Math.max(1, to - from), out = new Uint8ClampedArray(n * h * 4); for (let y = 0; y < h; y++) out.set(d.subarray((y * w + from) * 4, (y * w + from + n) * 4), y * n * 4); return picture(n, h, out); }
/** The same picture with a hole for a gateway, and a stone edge round it. */
function hole({ levels: [{ w, h, d }] }, from, to, high, edge) { const out = new Uint8ClampedArray(d); for (let y = h - high - 4; y < h; y++) for (let x = from - 4; x < to + 4; x++) { if (x < 0 || x >= w) continue; const at = (y * w + x) * 4, open = x >= from && x < to && y >= h - high; out.set(open ? [0, 0, 0, 0] : [...edge, 255], at); } return picture(w, h, out); }
const hex = (c) => `#${[0, 1, 2].map((i) => Math.round(c[i]).toString(16).padStart(2, '0')).join('')}`;
const tones = new Map();
/** The colour that a house front has most of. */
export function tone(tex) {
  if (tones.has(tex)) return tones.get(tex);
  const { w, h, d } = tex.levels[0], n = new Map();
  for (let y = Math.floor(h * 0.2); y < h * 0.8; y += 3) for (let x = 0; x < w; x += 3) { const i = (y * w + x) * 4; if (d[i + 3] < 200 || d[i] + d[i + 1] + d[i + 2] < 190) continue; const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; n.set(k, (n.get(k) ?? 0) + 1); }
  const [k] = [...n].sort((a, b) => b[1] - a[1])[0] ?? [0xc9bfb0], c = hex([k >> 16, (k >> 8) & 255, k & 255]);
  tones.set(tex, c);
  return c;
}
/** Does the picture have a clear corner at the top, as a gable has? */
export const gabled = ({ levels: [{ w, d }] }) => d[3] < 128 || d[(w - 1) * 4 + 3] < 128;
/** How much changes from row to row in one column, to find a strip of plain wall between windows. */
function busyAt({ levels: [{ w, h, d }] }, x, top) { let n = 0; for (let y = top + 3; y < h - 12; y += 3) { const i = (y * w + x) * 4, k = ((y - 3) * w + x) * 4; if (Math.abs(d[i] - d[k]) + Math.abs(d[i + 1] - d[k + 1]) + Math.abs(d[i + 2] - d[k + 2]) > 40) n++; } return n; }

/** The plain side or back of a house: a few windows, a pipe, patches and a door. */
function blind(w, h, colour, seed, { door = true, dense = 0.5 } = {}) {
  const dim = A.shade(colour, 0.88), pale = A.shade(colour, 0.94);
  return texture(w, h, 20, (s) => {
    s.rect(0, 0, w, h, pale); for (let i = 0; i < w * h * 0.4; i++) s.rect(rnd(i + seed) * w, rnd(i + seed + 300) * h, 0.4, 0.05, i % 2 ? dim : colour);
    for (let i = 0; i < 3; i++) { const x = rnd(i + seed * 3) * (w - 1.5), y = h - 1.2 - rnd(i + seed) * 2.5; for (let r = 0; r < 4; r++) for (let k = 0; k < 3 - (r % 2); k++) s.rect(x + k * 0.42 + (r % 2) * 0.2, y + r * 0.2, 0.38, 0.16, r % 2 ? '#a86a58' : '#9a5c4c'); }
    s.rect(0, 0, w, 0.16, dim); s.rect(0, h - 0.5, w, 0.5, A.shade(colour, 0.76));
    for (let y = h - 6.2, f = 0; y > 0.8; y -= 3.2, f++) for (let x = 1; x < w - 1.4; x += 2.4) if (rnd(x * 3 + f * 7 + seed) < dense) { s.rect(x - 0.1, y - 0.1, 1.1, 1.6, '#e9e4dc'); pane(s, x, y, 0.9, 1.4, 2, '#f4f1ea', rnd(x + f + seed) > 0.6 ? 0.7 : 0); s.rect(x - 0.12, y + 1.45, 1.14, 0.1, dim); }
    if (door && w > 3) for (let x = 2 + rnd(seed) * 1.5, i = 0; x < w - 2; x += 5.2, i++) { s.rect(x - 0.1, h - 2.5, 1.2, 2.5, '#e9e4dc'); s.rect(x, h - 2.4, 1, 2.4, ['#5d6f5a', '#7a4a3a', '#4a5a6d', '#8a7a4a'][Math.floor(rnd(seed + i) * 4)]); s.rect(x + 0.14, h - 2.2, 0.72, 0.5, '#a9c4d8'); s.rect(x + 0.8, h - 1.2, 0.07, 0.12, '#f2c84a'); if (x + 3.4 < w) { s.rect(x + 2.1, h - 2.3, 1, 1, '#e9e4dc'); s.rect(x + 2.18, h - 2.22, 0.84, 0.84, INK); for (let k = 0; k < 4; k++) s.rect(x + 2.25 + k * 0.22, h - 2.22, 0.05, 0.84, '#8d8790'); } }
    for (const x of [0.35, w - 0.5]) { s.rect(x, 0.1, 0.12, h - 0.3, '#8d8790'); for (let y = 1; y < h; y += 2.4) s.rect(x - 0.03, y, 0.18, 0.07, '#6d6b7a'); }
  });
}

/** Returns what to take out of the world, what to put in, and where you can walk then. */
export function openRows(world, S, land, id) {
  const { items, narrow, rows: sides, over, groundAt, areas, START, solid } = S, K0 = [];
  const gone = new Set(), swaps = new Map(), rooms = [], used = [], spots = [], runs = [];
  const seed0 = [...id].reduce((t, c) => t * 31 + c.charCodeAt(0), 7) % 9973, end = Math.max(...areas.map((a) => a[3]));
  let count = 0;
  return { gone, swaps, rooms, used, spots, runs, K0, build };

  function build(K) {
    const { quad, put, box, floor, sprite } = K, park = parking(K);
    const strolling = new Set(S.strollers), walkway = pave('#b5aca9', '#a59c9b', '#8a8385', 0.5, 0.35), stones = pave('#9c948f', '#8c8581', '#6f6a69', 0.3, 0.25), tar = texture(6, 6, 16, (s) => { s.rect(0, 0, 6, 6, '#84828f'); for (let i = 0; i < 260; i++) s.rect(rnd(i) * 6, rnd(i + 500) * 6, 0.12, 0.06, i % 2 ? '#8e8c99' : '#7a7886'); });
    for (const [name, side] of Object.entries(sides)) {
      if (!side) continue;
      const s = name === 'R' ? 1 : -1, { X } = side;
      const near = (i) => (i.x[0] * i.x[1] < 0 ? 0 : Math.min(Math.abs(i.x[0]), Math.abs(i.x[1]))), far = (i) => Math.max(i.x[0] * s, i.x[1] * s);
      const fronts = side.houses.map((h) => { const f = items.find((i) => i.q.p && i.x[1] - i.x[0] < 0.01 && Math.abs(Math.abs(i.x[0]) - X) < 0.02 && i.x[0] * s > 0 && Math.abs(i.z[0] - h[0]) < 0.02 && Math.abs(i.z[1] - h[1]) < 0.02 && i.y[1] - i.y[0] > 5); return { h, f }; }).filter(({ f }) => f && !narrow(f));
      const facades = fronts.filter(({ f }) => !gabled(f.q.tex) || true).map(({ f }) => ({ tex: f.q.tex, w: f.z[1] - f.z[0], h: f.y[1], clue: f.clue })).filter((f, i, l) => l.findIndex((g) => g.tex === f.tex) === i);
      if (!facades.length) continue;
      const level = (z) => groundAt(s * (X - 0.4), z);
      // How deep the houses are
      const deep = Math.min(12, Math.max(6, ...items.filter((i) => i.q.p && far(i) > X + 3 && near(i) < X + 0.4 && i.z[1] - i.z[0] < 0.1 && i.x[0] * s > 0 && far(i) < X + 13).map((i) => far(i) - X)));
      /** What belongs to a house between a and b, or null where something is in the way. */
      const parts = (a, b, whole, top = 99) => {
        const own = [];
        for (const i of items) {
          if (i.z[1] <= a + 0.06 || i.z[0] >= b - 0.06 || strolling.has(i.q) || gone.has(i.q)) continue;
          const d0 = near(i), d1 = far(i);
          if (d1 < X - 1.7 || d1 < 0) continue;
          if (S.flatOut(i) && i.y[0] < 0.3) continue;
          // On a slope the pavement is not level, but it is still the ground.
          if (i.q.p && i.y[1] - i.y[0] < 0.5 && i.x[1] - i.x[0] > 1.5 && i.z[1] - i.z[0] > 1.5 && i.y[0] < level(mid(i.z)) + 0.2) continue;
          if (i.y[0] >= top) continue;
          if (d0 === 0 && i.x[0] * i.x[1] < 0) { if (i.y[0] > 4 && i.y[1] - i.y[0] < 2) continue; return null; }
          if (d0 > X + deep + 0.2) continue;
          if (narrow(i) || i.clue === 'arcade' || i.clue === 'plate') return null;
          const wide = i.z[0] < a - 0.12 || i.z[1] > b + 0.12;
          if (wide) {
            if (!i.box && !i.sprite && i.z[1] - i.z[0] > 26 && i.y[0] > 3.4 && d0 < X - 0.3) continue;
            if (i.sprite) { if (d1 < X - 0.4) continue; return null; }
            // A side wall of the neighbour touches this one.
            if (whole || i.box || i.z[1] - i.z[0] < (b - a) * 0.6) return null;
          }
          own.push({ i, wide });
        }
        return own;
      };
      const room = (d0, d1, z0, z1, own) => {
        const x = s > 0 ? [d0, d1] : [-d1, -d0], mine = new Set(own.map((o) => o.i));
        if (used.some((u) => u[0] < x[1] + 0.6 && u[1] > x[0] - 0.6 && u[2] < z1 + 0.6 && u[3] > z0 - 0.6)) return false;
        return !items.some((i) => !mine.has(i) && !i.box && !gone.has(i.q) && over(i.x, x) && over(i.z, [z0, z1]) && !(S.flatOut(i) && i.y[0] < level(mid([z0, z1])) + 0.06) && !(near(i) < X + deep + 0.2 && far(i) < X + deep + 0.3) && !(i.sprite && i.y[0] > 6));
      };
      /** How far from the houses you can walk, or 0 where the way to them is not free. */
      const d1 = (p, q) => (s > 0 ? [p, q] : [-q, -p]);
      const reach = (z) => { for (let d = 1.3; d < 3.4; d += 0.3) { if ([0.6, 1.3, d].some((q) => q <= d && S.blocked(s * (X - q), z, 0.3))) return 0; if (S.inside(s * (X - d), z)) return d > 1.4 && S.taken(d1(X - d, X - 1.6), [0.4, 2], [z - 0.8, z + 0.8]) ? 0 : d; } return 0; };
      const even = (a, b) => Math.abs(level(a) - level(b)) < 0.04;
      // Along the opening a wall faces either way; across it the wall faces the street, or away from it.
      const xs = (d0, d1) => (s > 0 ? [d0, d1] : [-d1, -d0]);
      const up = (z, d0, d1) => face.N(z, ...xs(d0, d1)), down = (z, d0, d1) => face.S(z, ...xs(d0, d1));
      const toStreet = (d, z0, z1) => (s > 0 ? face.R(d, z0, z1) : face.L(-d, z0)), away = (d, z0, z1) => (s > 0 ? face.L(d, z0) : face.R(-d, z0, z1));
      const L = { up: 0.86, down: 0.92, street: s > 0 ? 1 : 0.82, away: s > 0 ? 0.82 : 1 };
      const ground = (tex, d0, d1, z0, z1, y, w = 3, o = {}) => floor(tex, ...xs(d0, d1), z0, z1, y, w, w, o);
      const wallOf = (P, w, h, colour, light, seed, o) => put(P, blind(w, h, colour, seed, o), 0, 0, w, h, 0, { light });
      const post = (tex, d, z, w, h, y, q = 0.2, o = {}) => { sprite(tex, s * d, y, z, w, h, o); if (q) K.solid.push([s * d - q, s * d + q, z - q, z + q]); };
      const lampOn = (P, u, y = 2.6) => put(P, A.lampTex(), u, y, 0.5, 0.7, 0.18, { light: 1.05 });
      const wash = (d0, z0, z1, y, k) => { const n = z1 - z0; quad(A.washing(k), [[s * d0, y + 1.1, z0], [s * d0, y + 1.1, z1], [s * d0, y, z1], [s * d0, y, z0]], { uv: [n / 4, 1], sway: 0.06 }); };
      const take = (own, z0, z1) => { for (const { i, wide } of own) if (!wide) gone.add(i.q); else if (i.q.p) { const lower = mid(i.z) < mid([z0, z1]); swaps.set(i.q, { ...i.q, p: i.q.p.map(([x, y, z]) => [x, y, lower ? Math.min(z, z0) : Math.max(z, z1)]) }); } };
      const things = (d0, d1, z0, z1, y, seed, n) => { // along the walls
        const list = [() => A.bin[seed % 3](), () => A.sacks(), () => A.pots[seed % 4](), () => A.bikes[seed % 5](), () => A.pots[(seed + 1) % 4](), () => A.seat(), () => A.cabinet()], size = [[0.6, 1.1], [1.1, 0.65], [0.7, 1.1], [1.7, 1.1], [0.8, 1.2], [0.5, 0.9], [0.8, 1.1]];
        for (let i = 0; i < n; i++) { const k = (i * 3 + seed) % list.length, d = d0 + ((i + 0.6) * (d1 - d0)) / n, low = (i + seed) % 2; if (k === 3 && !land.bikes) continue; const [w, h] = size[k], off = Math.max(0.38, k === 3 ? 0 : w / 2 - 0.08), z = low ? z0 + off : z1 - off;
          // A bike leans along the wall. As a sprite it would turn into it.
          if (k === 3) { quad(list[k](), [[s * d - w / 2, y + h, z], [s * d + w / 2, y + h, z], [s * d + w / 2, y, z], [s * d - w / 2, y, z]]); K.solid.push([s * d - w / 2, s * d + w / 2, z - 0.15, z + 0.15]); } else post(list[k](), d, z, w, h, y, 0.22); }
      };

      const kinds = {
        /** A gap at one end of a house. */
        alley({ h: [a, b], f }, seed) {
          if (gabled(f.q.tex) || b - a < 7.5) return false;
          const t = f.q.tex.levels[0], ppm = t.w / (b - a), low = rnd(seed) > 0.5, down0 = s < 0;
          let best = null;
          for (let w = 2.6; w <= 4.2; w += 0.09) { const z = low ? a + w : b - w, u = down0 ? z - a : b - z, n = busyAt(f.q.tex, Math.min(t.w - 1, Math.round(u * ppm)), 0); if (!best || n < best.n) best = { n, w, z, u }; }
          const { z: cut, w } = best, [z0, z1] = low ? [a, cut] : [cut, b], c = mid([z0, z1]), depth = 13 + Math.floor(rnd(seed + 3) * 5);
          if (!even(a, b) || !reach(c)) return false;
          const all = parts(z0, z1);
          if (!all) return false;
          const own = all.filter((o) => o.i !== f), y = level(c);
          if (!room(X + deep + 0.3, X + depth + 0.5, z0, z1, all)) return false;
          // The front keeps the part next to the gap.
          const px = Math.round(best.u * ppm), first = (down0 ? low : !low), tex = first ? crop(f.q.tex, px, t.w) : crop(f.q.tex, 0, px);
          own.forEach((o) => { o.wide = o.i.z[0] < z0 - 0.12 || o.i.z[1] > z1 + 0.12; });
          take(own, z0, z1);
          swaps.set(f.q, { ...f.q, tex, p: f.q.p.map(([x, yy, z]) => [x, yy, low ? Math.max(z, cut) : Math.min(z, cut)]) });
          const colour = tone(f.q.tex), H = f.y[1], tall = Math.max(H, 7), e = 0.05;
          wallOf(up(z0 + e, X, X + depth), depth, H, colour, L.up, seed); wallOf(down(z1 - e, X, X + depth), depth, H, A.shade(colour, 0.95), L.down, seed + 5);
          const end = toStreet(X + depth, z0, z1); wallOf(end, w, tall, A.shade(colour, 0.97), L.street, seed + 9, { door: false }); put(end, A.murals[seed % 4](), 0.15, y + 0.35, w - 0.3, 2.7, 0.03, { light: L.street });
          ground(stones, X - 0.02, X + depth, z0, z1, y + 0.012, 3, { light: 0.93 });
          quad(flat('#6f6a75'), [[s * (X + 0.2), y + 0.02, c + 0.1], [s * (X + depth), y + 0.02, c + 0.1], [s * (X + depth), y + 0.02, c - 0.1], [s * (X + 0.2), y + 0.02, c - 0.1]], { flat: 1 });
          if (rnd(seed + 1) < Math.max(0.35, land.washing)) for (const [k, d] of [4, 7.5, 10.5].entries()) wash(X + d, z0 + 0.05, z1 - 0.05, 4.4 + (k % 2) * 1.5, seed + k); else quad(A.bulbs(), [[s * (X + 0.4), 3.9, z0 + 0.1], [s * (X + depth - 1), 3.9, z1 - 0.1], [s * (X + depth - 1), 3.5, z1 - 0.1], [s * (X + 0.4), 3.5, z0 + 0.1]], { uv: [depth / 3, 1] });
          lampOn(up(z0 + e, X, X + depth), 2.2); lampOn(down(z1 - e, X, X + depth), depth * 0.55);
          for (const u of [3.4, 7.6]) if (land.coolers > rnd(seed + u)) box(up(z0 + e, X, X + depth), A.cooler(), u, 3.2 + (u > 5 ? 2.6 : 0), 0.9, 0.6, 0, 0.35, 0.86, { side: flat('#d8d3cc'), top: flat('#ece9e4') });
          things(X + 1.8, X + depth - 1.4, z0, z1, y, seed, 5);
          rooms.push([...xs(X - reach(c) - 0.1, X + depth - 0.45), z0 + 0.32, z1 - 0.32]); used.push([...xs(X, X + depth + 0.5), z0, z1]);
          runs.push([[s * (X - 1.1), c], [s * (X + depth - 1.2), c]]); spots.push({ x: s * (X + depth - 2.2), z: c + 0.5, y, kind: rnd(seed + 8) > 0.5 ? 'cat' : 'talk' });
          return true;
        },
        /** A whole house goes, and a side street with houses of its own begins there. */
        street({ h: [a, b], f }, seed) {
          const w = b - a, c = mid([a, b]);
          if (w < 4.6 || !even(a, b) || !reach(c)) return false;
          const own = parts(a, b, true);
          if (!own) return false;
          let depth = 38; while (depth > 20 && !room(X + deep + 0.3, X + depth + 1, a - 1, b + 1, own)) depth -= 6;
          if (depth <= 20) return false;
          take(own, a, b);
          const y = level(c), e = 0.05, fit = facades.filter((g) => g.h <= f.y[1] + 1.2), list = fit.length ? fit : [facades[0]];
          for (const [P, light, k] of [[up(a + e, X, X + depth), L.up, 0], [down(b - e, X, X + depth), L.down, 2]]) { let u = 0; for (let i = 0; u < depth - 0.1; i++) { const g = list[(i + k + seed) % list.length], n = Math.min(g.w, depth - u), t = g.tex.levels[0]; put(P, n < g.w - 0.01 ? crop(g.tex, 0, Math.round((t.w * n) / g.w)) : g.tex, u, 0, n, g.h, 0, { light, clue: g.clue }); if (gabled(g.tex)) put(P, flat(tone(g.tex)), u, 0, n, g.h * 0.72, -0.05, { light }); box(P, flat('#8d8790'), u + n - 0.16, 0.2, 0.12, g.h - 0.7, 0, 0.12, light); u += n; } }
          { const g = list[(seed + 1) % list.length], P = toStreet(X + depth, c - g.w, c + g.w); for (const u of [0, g.w]) put(P, g.tex, u, 0, g.w, g.h, 0, { light: L.street, clue: g.clue }); }
          const walk = w > 6.6 ? 1.35 : 0; ground(tar, X, X + depth, a + walk, b - walk, y - (walk ? 0.06 : -0.012), 6);
          if (walk) for (const [z0, z1] of [[a, a + walk], [b - walk, b]]) { ground(walkway, X - 0.02, X + depth, z0, z1, y + 0.012); const z = z0 === a ? z1 : z0; quad(flat('#c9c4cc'), [[s * X, y + 0.014, z + 0.07], [s * (X + depth), y + 0.014, z + 0.07], [s * (X + depth), y + 0.014, z - 0.07], [s * X, y + 0.014, z - 0.07]], { flat: 1 }); }
          else ground(stones, X - 0.02, X + depth, a, b, y + 0.015);
          if (w > 8 && land.cars.length) for (const [i, d] of [7, 21].entries()) { // parked along the kerb, turned a quarter
            const n = K.quads.length, m = K.solid.length, [t] = cars([[land.cars[(seed + i) % land.cars.length], ['silver', 'blue', 'red', 'grey', 'white', 'green'][(seed + i * 2) % 6]]]);
            park(t, 0, 0, i ? 1 : -1, 0); const at = b - walk - 1.95, turn = ([x, yy, z]) => [s * (X + d + z), y + yy, at + (s > 0 ? 1.85 - x : x)];
            for (const q of K.quads.slice(n)) q.p = q.p.map(turn); K.solid.length = m; K.solid.push([...xs(X + d, X + d + 5), at, at + 1.85]);
          }
          for (const [i, d] of [4.5, 16, 28].entries()) { const P = i % 2 ? down(b - e, X, X + depth) : up(a + e, X, X + depth); lampOn(P, s > 0 === (i % 2 > 0) ? d : depth - d, 3); }
          things(X + 2.5, X + depth - 6, a, b, y, seed, w > 6.6 ? 9 : 6);
          if (w > 6.6) { const tree = land.lht === undefined && !land.wears ? 'lime' : 'plane'; for (const d of [13.5, 31]) post(TREES[tree] ?? TREES.lime, d + X, a + walk - 0.15, 3, 5.2, y, 0.18); }
          if (land.washing > 0.45) for (const [k, d] of [9, 24].entries()) wash(X + d, a + 0.05, b - 0.05, 5.6 + k, seed + k); else if (rnd(seed + 2) > 0.5) quad(A.bunting(), [[s * (X + 12), 6, a + 0.1], [s * (X + 12), 6, b - 0.1], [s * (X + 12), 5.5, b - 0.1], [s * (X + 12), 5.5, a + 0.1]], { uv: [w / 3, 1], sway: 0.05 });
          rooms.push([...xs(X - reach(c) - 0.1, X + depth - 0.45), a + 0.32, b - 0.32]); used.push([...xs(X, X + depth + 1), a, b]);
          const z1 = a + (walk ? 0.95 : w * 0.4), z2 = b - (walk ? 0.95 : w * 0.4); runs.push([[s * (X - 1.1), z1], [s * (X + depth - 1.2), z1]], [[s * (X + depth - 2), z2], [s * (X - 0.9), z2]]);
          spots.push({ x: s * (X + depth * 0.45), z: c - 0.4, y, kind: 'talk' }, { x: s * (X + depth * 0.7), z: c, y, kind: 'play' });
          return true;
        },
        /** A gateway through a house, with a courtyard behind it. */
        court({ h: [a, b], f }, seed) {
          const t = f.q.tex.levels[0], ppm = t.w / (b - a), W = 2.6, high = 3, H = f.y[1];
          if (b - a < 4.8 || !even(a, b)) return false;
          let best = null;
          for (let z = a + 0.7; z + W < b - 0.7; z += 0.25) { const at = (q) => Math.max(0, Math.min(t.w - 1, Math.round((s < 0 ? q - a : b - q) * ppm))), n = busyAt(f.q.tex, at(z), t.h - 70) + busyAt(f.q.tex, at(z + W), t.h - 70); if ((!best || n < best.n) && reach(z + W / 2) && parts(z, z + W, false, high + 0.4)?.every((o) => o.i === f || !o.wide || near(o.i) > X - 0.1)) best = { n, z }; }
          if (!best) return false;
          const z0 = best.z, z1 = z0 + W, c = mid([z0, z1]), y = level(c), D = X + deep, c0 = c - 4.8 - rnd(seed) * 1.5, c1 = c + 4.8 + rnd(seed + 1) * 1.5, depth = 10 + Math.floor(rnd(seed + 2) * 3), own = parts(z0, z1, false, high + 0.4);
          if (!room(D + 0.3, D + depth + 0.6, c0, c1, own)) return false;
          for (const { i, wide } of own) if (i !== f && !wide && near(i) < X + 0.3) gone.add(i.q);
          const [ua, ub] = s < 0 ? [z0 - a, z1 - a] : [b - z1, b - z0], colour = tone(f.q.tex), edge = [1, 3, 5].map((i) => parseInt(A.shade(colour, 0.72).slice(i, i + 2), 16));
          swaps.set(f.q, { ...f.q, tex: hole(f.q.tex, Math.round(ua * ppm), Math.round(ub * ppm), Math.round((high * t.h) / (f.y[1] - f.y[0])), edge) });
          // The passage
          const inner = blind(deep, high, colour, seed, { dense: 0, door: false }); put(up(z0, X, D), inner, 0, 0, deep, high, 0, { light: 0.72 }); put(down(z1, X, D), inner, 0, 0, deep, high, 0, { light: 0.76 });
          ground(flat(A.shade(colour, 0.9)), X, D, z0, z1, high, 3, { light: 0.62, flat: undefined }); ground(stones, X - 0.02, D, z0, z1, y + 0.012, 3, { light: 0.8 });
          put(up(z0, X, D), A.lampTex(), deep * 0.5, 2.1, 0.5, 0.7, 0.16, { light: 1.05 });
          { const P = toStreet(X + 0.12, z0, z1); for (const u of [0.02, W - 0.62]) box(P, texture(0.6, 2.2, 30, (q) => { for (let i = 0; i < 5; i++) q.rect(i * 0.13, 0, 0.05, 2.2, '#2f3438'); for (const v of [0.1, 1, 2.05]) q.rect(0, v, 0.6, 0.06, '#2f3438'); }), u, y, 0.03, 2.2, -0.62, 0, 0.9); }
          // The courtyard
          const fit = facades.filter((g) => g.h <= H + 2 && !gabled(g.tex)), list = fit.length ? fit : facades, tall = Math.min(H, 13);
          ground(walkway, D, D + depth, c0, c1, y + 0.012);
          const back = away(D + 0.02, c0, c1), at = s > 0 ? [z0 - c0, z1 - c0] : [c1 - z1, c1 - z0], tex = blind(c1 - c0, tall, colour, seed + 4, { dense: 0.8, door: false }), bt = tex.levels[0]; put(back, hole(tex, Math.round((at[0] * bt.w) / (c1 - c0)), Math.round((at[1] * bt.w) / (c1 - c0)), Math.round((high * bt.h) / tall), edge), 0, 0, c1 - c0, tall, 0, { light: L.away });
          for (const [P, n, light, k] of [[up(c0, D, D + depth), depth, L.up, 0], [down(c1, D, D + depth), depth, L.down, 1], [toStreet(D + depth, c0, c1), c1 - c0, L.street, 2]]) { const g = list[(k + seed) % list.length], q = g.tex.levels[0]; if (k < 2) wallOf(P, n, tall, A.shade(tone(g.tex), 0.98), light, seed + k * 7, { dense: 0.85 }); else { let u = 0; while (u < n - 0.1) { const m = Math.min(g.w, n - u); put(P, m < g.w - 0.01 ? crop(g.tex, 0, Math.round((q.w * m) / g.w)) : g.tex, u, 0, m, g.h, 0, { light, clue: g.clue }); u += m; } } }
          const dc = D + depth * 0.55; post(land.wears || land.lht ? plant : TREES[['lime', 'pink', 'gold', 'chestnut'][seed % 4]] ?? TREES.lime, dc, c + 2.4, ...(land.wears || land.lht ? [1.6, 2.6] : [3.6, 5.6]), y, 0.25);
          post(benchTex, dc + 0.4, c - 2.9, 1.7, 0.85, y, 0.5); post(A.bin[1](), D + 0.9, c1 - 0.6, 0.6, 1.1, y); post(A.bin[0](), D + 0.9, c1 - 1.4, 0.6, 1.1, y); if (land.bikes) for (let i = 0; i < 3; i++) post(A.bikes[(i + seed) % 5](), D + depth - 0.7 - i * 0.15, c1 - 1 - i * 0.75, 1.7, 1.1, y, 0.3); for (let i = 0; i < 4; i++) post(A.pots[(i + seed) % 4](), D + 2.4 + i * 1.7, c0 + 0.5, 0.75, 1.15, y, 0.2);
          wash(D + depth - 2.2, c0 + 0.05, c1 - 0.05, 4.8, seed); wash(D + 3, c0 + 0.05, c1 - 0.05, 7.6, seed + 3); lampOn(toStreet(D + depth, c0, c1), (c1 - c0) / 2 + 1.4, 2.7);
          rooms.push([...xs(X - reach(c) - 0.1, D + 0.6), z0 + 0.3, z1 - 0.3], [...xs(D + 0.32, D + depth - 0.4), c0 + 0.35, c1 - 0.35]); used.push([...xs(X, D), z0, z1], [...xs(D, D + depth + 0.5), c0, c1]);
          runs.push([[s * (X - 1.1), c], [s * (dc - 0.6), c], [s * (dc - 0.6), c - 1.6]]); spots.push({ x: s * (dc + 0.5), z: c - 2.6, y, kind: 'sit' }, { x: s * (D + 2.2), z: c + 2.6, y, kind: 'cat' }, { x: s * (D + depth - 2.4), z: c + 0.6, y, kind: 'play' });
          return true;
        },
      };

      const order = s > 0 ? ['alley', 'street', 'court', 'alley', 'street'] : ['court', 'alley', 'street', 'court', 'alley'], mine = []; let courts = 0;
      for (let k = 0, z = START.z + (s > 0 ? 6 : 12); z < end - 4 && mine.length < 5; k++, z += 15) {
        const near0 = fronts.filter(({ h }) => mid(h) > START.z + 1 && mid(h) < end - 1.5 && Math.abs(mid(h) - z) < 9 && mine.every((m) => mid(h) - mid(m) > 7 || mid(m) - mid(h) > 7)).sort((p, q) => Math.abs(mid(p.h) - z) - Math.abs(mid(q.h) - z));
        const want = [order[k % 5], ...['street', 'alley', 'court'].filter((n) => n !== order[k % 5])];
        search: for (const kind of want) for (const house of near0) { if (kind === 'court' && courts > 1) continue; if (kinds[kind](house, seed0 + k * 17 + (s > 0 ? 0 : 5))) { mine.push(house.h); count++; if (kind === 'court') courts++; K0.push(`${name}:${kind}@${Math.round(mid(house.h))}`); break search; } }
      }
    }
    return count;
  }
}
