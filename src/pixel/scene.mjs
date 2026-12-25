// For places that are not a street: a square, a river bank, a bath, a platform, a hillside. Sizes are in metres.
// town() lays out a whole street. scene() gives an empty place and simple tools, and you say where everything goes.
import { BOLD, INK, THIN, rnd, textWidth } from './gfx.mjs';
import { face, kit, plant, texture } from './common.mjs';
import { board, car as oldCar, cat as catTex, lamp as lampTex, parking, place, sitter, skyline } from './parts.mjs';
import { PAINT, make } from './cars.mjs';
import * as S from './street.mjs';
import * as L from './landmarks.mjs';
import { AIR, TREES, block, cart, kiosk, label, metro, plateOf, water } from './town.mjs';

const { flat } = S, TOPS = ['#3f6fa3', '#c4505c', '#3b3848', '#5f8f6a', '#e8d6b4', '#7a5c94'], HAIR = ['#8d8790', '#5b3a2c', '#262531', '#d9b36a', '#8a4a1f'];
const cloth = (a, b = '#fff4e0', w = 0.8) => texture(w * 2, 1, 20, (s) => { if (Array.isArray(a)) [a, b] = a; s.rect(0, 0, w, 1, a); s.rect(w, 0, w, 1, b); });
export const benchTex = texture(1.8, 0.9, 30, (s) => { for (const y of [0.05, 0.22, 0.45]) s.rect(0, y, 1.8, 0.12, '#a8703c'); for (const x of [0.15, 1.55]) s.rect(x, 0.05, 0.1, 0.85, INK); });
export const parasolTex = (a, b = '#fff4e0') => texture(3, 2.7, 24, (s) => { const [c, d] = [a, b].flat(); s.rect(1.46, 0.5, 0.08, 2.2, '#8a5a34'); s.poly([[0, 0.85], [1.5, 0], [3, 0.85]], c); s.poly([[1, 0.85], [1.5, 0], [2, 0.85]], d); s.rect(0, 0.85, 3, 0.12, c); s.rect(1.2, 2.6, 0.6, 0.1, INK); });
export const tableTex = (c, check) => texture(1, 0.8, 40, (s) => { s.rect(0.05, 0, 0.9, 0.08, c); if (check) for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) s.rect(0.05 + i * 0.1, k * 0.1, 0.1, 0.1, (i + k) % 2 ? '#ffffff' : check); s.rect(0.46, 0.08, 0.08, 0.62, INK); s.rect(0.25, 0.7, 0.5, 0.07, INK); });
/** Round heaps of goods in boxes for a market table. */
export const heaps = (cs) => (s, w, h) => { const n = Math.round(w / 0.55); for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n, c = cs[i % cs.length]; s.rect(x - 0.25, h * 0.55, 0.5, h * 0.45, '#b98a5c'); for (let k = 0; k < 7; k++) s.ell(x - 0.18 + (k % 4) * 0.12, h * 0.5 - (k > 3 ? 0.1 : 0), 0.08, 0.08, k % 3 ? c : '#ffffff', k % 3 ? 1 : 0.35); for (let k = 0; k < 4; k++) s.ell(x - 0.18 + k * 0.12, h * 0.5, 0.08, 0.08, c); } };

/** The blind side of a house: a few small windows and a darker foot. */
const sideTex = (c, w, h, i) => texture(w, h, 12, (s) => { s.rect(0, 0, w, h, c); s.rect(0, h - 0.6, w, 0.6, '#5b5560', 0.25); for (let k = 0; k < w * h * 0.25; k++) s.rect(rnd(k + i) * w, rnd(k + i + 300) * h, 0.5, 0.09, '#5b4a55', 0.12); for (let y = h - 6.6; y > 1; y -= 3.4) for (const x of [w * 0.3, w * 0.68]) if (rnd(y * 3 + x + i) > 0.35) { s.rect(x - 0.5, y - 0.1, 1, 1.5, '#fff8ea', 0.8); s.rect(x - 0.38, y, 0.76, 1.25, '#3d5876'); } });

/**
 * o: air, sky, skyClue, below, start: { x, z, yaw, pitch }, areas, birds, base (for houses), plate, skins, y (height of the ground, 0).
 * build(T) fills the place. T.level() says how high the ground is; the last one that fits counts.
 */
export function scene(o, build) {
  const K = kit(), { quad, put, box, sprite, solid } = K, levels = [], car = parking(K), Y = o.y ?? 0;
  const at = (x, z) => { for (let i = levels.length - 1; i >= 0; i--) { const [a, b, c, d, y] = levels[i]; if (x >= a && x <= b && z >= c && z <= d) return typeof y === 'function' ? y(x, z) : y; } return Y; };
  const lift = (P, y) => (y ? (u, v, out) => P(u, v + y, out) : P), LIGHT = { R: 1, L: 0.9, S: 0.96, N: 0.86 };
  /** The wall that looks to the left (R), right (L), to you (S) or away (N). from is the lowest x or z. */
  const wall = (side, a, from, w, y = 0) => lift(side === 'R' ? face.R(a, from, from + w) : side === 'L' ? face.L(a, from) : side === 'S' ? face.S(a, from) : face.N(a, from, from + w), y);
  const T = {
    K, at, wall, solid, sprite, quad,
    level: (...q) => levels.push(q),
    floor: (tex, x0, x1, z0, z1, y = Y, size = [3, 3], q = {}) => K.floor(tex, x0, x1, z0, z1, y, ...size, q),
    /** A ground you can walk on: a floor and its height. */
    deck: (tex, x0, x1, z0, z1, y, size = [3, 3], q = {}) => { K.floor(tex, x0, x1, z0, z1, y, ...size, q); levels.push([x0, x1, z0, z1, y]); },
    water: (x0, x1, z0, z1, y = -1.4, tex = water(), clue) => K.floor(tex, x0, x1, z0, z1, y, 12, 12, { clue }),
    /** An upright plane between two points. */
    plane: (tex, x0, z0, x1, z1, y0, y1, size = [1, 1], q = {}) => quad(tex, [[x0, y1, z0], [x1, y1, z1], [x1, y0, z1], [x0, y0, z0]], { uv: [Math.hypot(x1 - x0, z1 - z0) / size[0], (y1 - y0) / size[1]], ...q }),
    rail(x0, z0, x1, z1, y = Y, c = '#4a5a58', h = 1) { const t = texture(1, 1, 24, (s) => { s.rect(0, 0, 1, 0.08, c); s.rect(0, 0.88, 1, 0.05, c); for (let x = 0; x < 1; x += 0.25) s.rect(x, 0, 0.05, 1, c); }); T.plane(t, x0, z0, x1, z1, y, y + h, [1, h]); T.bar(x0, z0, x1, z1); },
    /** Something you cannot walk through, without a picture. */
    bar: (x0, z0, x1, z1, q = 0.12) => solid.push([Math.min(x0, x1) - q, Math.max(x0, x1) + q, Math.min(z0, z1) - q, Math.max(z0, z1) + q]),
    block: (x0, x1, z0, z1, y0, y1, q) => block(K, x0, x1, z0, z1, y0, y1, q),
    /** Steps along z from height y0 to y1. */
    steps(tex, x0, x1, z0, z1, y0, y1, n = Math.round(Math.abs(y1 - y0) / 0.17), edge = 0.8) { const d = (z1 - z0) / n, h = (y1 - y0) / n; for (let i = 0; i < n; i++) { const z = z0 + i * d, y = y0 + (i + 1) * h; K.floor(tex, x0, x1, z, z + d, y, 3, 3); const e = h > 0 ? z : z; quad(tex, [[x0, Math.max(y, y - h), e], [x1, Math.max(y, y - h), e], [x1, Math.min(y, y - h), e], [x0, Math.min(y, y - h), e]], { light: edge, uv: [(x1 - x0) / 3, 0.06] }); } levels.push([x0, x1, z0, z1, (x, z) => y0 + (y1 - y0) * Math.min(1, Math.max(0, (z - z0) / (z1 - z0) + 0.5 / n))]); },
    /** A house that stands by itself, with a roof you can see from all sides. it: what it has at street level, as in town(). */
    house(side, a, from, spec, it, { y = 0, deep = 9, solid: hard = true, clue = 'houses', flatRoof, ridge = 2.6 } = {}) {
      const q = { w: 12, n: 4, floors: 4, ground: 4.2, floor: 3.4, ...o.base, ...spec }, f = S.facade(q), light = LIGHT[side], P = wall(side, a, from, f.w, y), c = { clue, light }; Object.assign(f, { n: q.n, floors: q.floors, ground: q.ground, floor: q.floor, roofC: q.roof ?? '#a8584a', paint: q.paint }); q.paint?.(f); o.paint?.(f, q);
      put(P, f.tex, 0, 0, f.w, f.h, 0, c); const B = f.body - (f.gable ? 0 : 0.05), w = f.w, D = -deep, blind = sideTex(q.wall, deep, B, Math.round(from + a)); for (const u of [0.03, w - 0.03]) quad(blind, [P(u, B, 0), P(u, B, D), P(u, 0, D), P(u, 0, 0)], { ...c, light: light * (u > 1 ? 0.86 : 0.92) }); quad(blind, [P(w, B, D), P(0, B, D), P(0, 0, D), P(w, 0, D)], { ...c, light: light * 0.86 });
      if (f.gable) for (const u of [-0.05, w + 0.05]) quad(f.roof, [P(u, B, -0.06), P(w / 2, B + f.gh * 0.75, -0.06), P(w / 2, B + f.gh * 0.75, D), P(u, B, D)], { ...c, light: u > 0 ? 0.95 : 0.8 });
      else if (flatRoof ?? f.modern) quad(flat('#b9b1b0'), [P(0, B, D), P(w, B, D), P(w, B, 0), P(0, B, 0)], c);
      else { const e = Math.min(w, deep) * 0.35, m = D / 2; for (const [p, l] of [[[P(e, B + ridge, m), P(w - e, B + ridge, m), P(w + 0.3, B, 0.35), P(-0.3, B, 0.35)], 1], [[P(w - e, B + ridge, m), P(e, B + ridge, m), P(-0.3, B, D - 0.3), P(w + 0.3, B, D - 0.3)], 0.8], [[P(e, B + ridge, m), P(e, B + ridge, m), P(-0.3, B, 0.35), P(-0.3, B, D - 0.3)], 0.88], [[P(w - e, B + ridge, m), P(w - e, B + ridge, m), P(w + 0.3, B, D - 0.3), P(w + 0.3, B, 0.35)], 0.92]]) quad(f.roof, p, { ...c, light: l * light }); }
      if (hard) { const p = P(0, 0, 0), r = P(w, 0, D); T.bar(p[0], p[2], r[0], r[2], 0); }
      const H = { P, f, side, light, w, y, a, from }; for (const d of [].concat(q.deco ?? o.deco ?? [])) d(P, f, Math.abs(Math.round(from)), light, K); if (it) T.front(H, it); return H;
    },
    /** Houses next to each other. list: [look, street level] or a look. Gives the houses back. */
    row(side, a, from, list, q) { let u = from; return list.map((h) => { const [spec, it] = Array.isArray(h) ? h : [h], H = T.house(side, a, u, spec, it, q); u += H.w; return H; }); },
    /** Shop, sign, picture, tables on a wall H = { P, w, light }. */
    front(H, it) {
      const { P, light } = H, W = it.w ?? 6.2, u0 = it.u ?? 0.4, c = { clue: it.clue };
      if (it.name) { if (H.w < u0 + W) console.log('shop wider than its house', it.name); if (textWidth(BOLD, it.name, 2) > W * 40 - 6) console.log('too wide:', it.name); const Q = (u, y, d) => P(u + u0, y, d); put(Q, place(W, it.back, it.show ?? S.goods(['#e4525c', '#ffc52e', '#4c9b57'])), 0, 0.06, W, 2.9, 0.07, { ...c, light }); box(Q, board(it.name, W, it.back, it.ink ?? '#ffffff'), 0, 3.02, W, 0.75, 0.02, 0.24, light, { ...c, side: flat(it.back), top: flat(it.back) }); if (it.awning) quad(cloth(it.awning), [Q(0, 3, 0.25), Q(W, 3, 0.25), Q(W, 2.5, 1.4), Q(0, 2.5, 1.4)], { ...c, light, uv: [W / 1.6, 1] }); if (it.plants !== false) { const p = P(u0 + W + 0.45, 0, 0.5); S.post(K, plant, p[0], p[2], 0.7, 1.2, undefined, 0.2, p[1]); } }
      if (it.sign) T.sign(H, it.su ?? (it.name ? u0 + W + 0.5 : 0.5), it.sy ?? 3.1, it.sign, it.signClue ?? 'sign', it.signO);
      if (it.wall) { const q = it.wall; if ((q.u ?? 0.5) + q.w > H.w) console.log('picture does not fit', q.clue); put(P, q.tex, q.u ?? 0.5, q.y ?? 1.2, q.w, q.h, q.d ?? 0.06, { clue: q.clue, light }); }
      if (it.cafe) for (const k of [1.3, 4.3]) { const p = P(u0 + k, 0, 1.7); T.table(p[0], p[2], it.cafe, it.clue, p[1]); }
      if (it.menu) { const p = P(it.mu ?? u0 + W + 1.1, 0, 1); T.menu(p[0] - 0.7, p[2], it.menu, p[1]); }
    },
    sign(H, u, y, lines, clue, look) { const l = label(lines, look); if (H.w && u + l.w > H.w) console.log('sign does not fit', lines[0], (H.w - u - l.w).toFixed(2)); box(H.P, l.tex, u, y, l.w, l.h, 0.02, 0.08, H.light ?? 1, { clue, side: flat(l.edge), top: flat(l.edge) }); return l; },
    /** A signpost: { rows, x, z, clue, back, ink, high }. */
    way(q) { const l = label(q.rows, q), y = at(q.x + l.w / 2, q.z); S.twoSided(K, l.tex, q.x, q.z, y + (q.high ?? 2.3), l.w, l.h, q.clue, 0); for (const e of [0.1, l.w - 0.16]) { put(face.S(q.z, q.x + e), flat('#6d6b7a'), 0, y, 0.06, (q.high ?? 2.3) + 0.05, 0.01); } T.bar(q.x + 0.1, q.z, q.x + l.w - 0.1, q.z, 0.08); },
    table(x, z, [c, check] = ['#ffffff'], clue, y = at(x, z)) { sprite(tableTex(c, check), x, y, z, 1, 0.8, { clue }); solid.push([x - 0.6, x + 0.6, z - 0.4, z + 0.4]); for (const d of [-0.68, 0.68]) if (rnd(x * 7 + z * 3 + d) > 0.2) T.sit(x + d, z - 0.1, { y, clue }); },
    sit: (x, z, { y = at(x, z), clue, top = TOPS[Math.floor(rnd(x * 5 + z) * 6)], hair = HAIR[Math.floor(rnd(x + z * 3) * 5)], skin = o.skins?.[Math.floor(rnd(x * 3 + z) * o.skins.length)] } = {}) => sprite(sitter(top, hair, skin), x, y, z, 0.7, 1.3, { clue }),
    /** A menu board. Prices are the lines with a digit. */
    menu(x, z, rows, y = at(x, z), look = {}) { const mw = Math.max(1.3, (Math.max(...rows.map((t) => textWidth(THIN, t, 1))) + 10) / 48), h = 0.12 + rows.length * 0.24, tex = S.sign(mw, h, 48, look.back ?? '#2b2a38', '#8a5a34', rows.map((t, k) => [t, 5 + k * 11, /\d/.test(t) ? '#ffdf94' : '#ffffff', 1, THIN])); box(face.S(z, x), tex, 0, y + 0.1, mw, h, -0.06, 0, 1, { clue: 'menu', side: flat('#8a5a34'), top: flat('#8a5a34') }); solid.push([x, x + mw, z - 0.12, z + 0.12]); },
    /** A market stall with a cloth roof. show(s, w, h) fills the table. person: someone behind it. */
    stall(x, z, { name, back = '#3f7d4c', ink = '#ffffff', roof = back, w = 3.2, d = 1.6, show = heaps(['#d8202f', '#f2932e', '#4c9b57', '#ffc52e']), clue, y = at(x, z), person = true, alt } = {}) {
      const table = texture(w, 1.15, 32, (s) => { s.rect(0, 0.45, w, 0.7, back); s.rect(0, 0.45, w, 0.06, '#f4f1ea'); if (name) { if (textWidth(BOLD, name, 1) > w * 32 - 4) console.log('stall too narrow', name); S.write(s, BOLD, name, w / 2, 0.66, ink, 1 / 32, 0.5, w * 32 - 4); } s.at(0, 0, 1, () => show(s, w, 0.62)); });
      put(face.S(z, x), table, 0, y, w, 1.15, 0, { clue }); put(face.N(z + d, x, x + w), table, 0, y, w, 1.15, 0, { clue, light: 0.88 }); for (const u of [x, x + w]) T.plane(flat(back), u, z, u, z + d, y, y + 0.7, [1, 1], { clue, light: 0.85 }); K.floor(flat('#b98a5c'), x, x + w, z, z + d, y + 0.7, 1, 1, { clue }); const c = cloth(roof, alt); quad(c, [[x - 0.2, y + 2.75, z + d / 2], [x + w + 0.2, y + 2.75, z + d / 2], [x + w + 0.2, y + 2.25, z - 0.6], [x - 0.2, y + 2.25, z - 0.6]], { clue, uv: [w / 1.6, 1] }); quad(c, [[x - 0.2, y + 2.75, z + d / 2], [x + w + 0.2, y + 2.75, z + d / 2], [x + w + 0.2, y + 2.25, z + d + 0.6], [x - 0.2, y + 2.25, z + d + 0.6]], { clue, light: 0.85, uv: [w / 1.6, 1] }); for (const a of [x, x + w]) for (const b of [z, z + d]) sprite(flat('#8d8790'), a, y, b, 0.07, 2.4, { clue }); if (person) sprite(S.folk[Math.floor(rnd(x + z) * 6)].front[0], x + w * 0.6, y, z + d * 0.55, 0.8, 1.75, { clue }); solid.push([x, x + w, z, z + d]);
    },
    cart: (x, z, q) => cart(K, x, z, q), kiosk: (x, z, q) => kiosk(K, x, z, q), metro: (x, z, q) => metro(K, x, z, q),
    parasol(x, z, c, d, clue, y = at(x, z)) { sprite(parasolTex(c, d), x, y, z, 3, 2.7, { clue }); },
    bench(x, z, who, clue, y = at(x, z)) { sprite(benchTex, x, y, z, 1.8, 0.9, { clue }); solid.push([x - 0.8, x + 0.8, z - 0.3, z + 0.3]); if (who) T.sit(x - 0.35, z - 0.12, { y, clue }); if (who > 1) T.sit(x + 0.35, z - 0.12, { y, clue }); },
    tree(kind, x, z, w = 4.4, h = 7, y = at(x, z)) { sprite(TREES[kind] ?? kind, x, y - 0.02, z, w, h); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); },
    lamp: (x, z, tex = lampTex, w = tex === lampTex ? 1.6 : 0.9, h = tex === lampTex ? 6.5 : 4.4) => S.post(K, tex, x, z, w, h, undefined, 0.15, at(x, z)),
    thing: (tex, x, z, w, h, clue, q = 0.3, y = at(x, z)) => S.post(K, tex, x, z, w, h, clue, q, y),
    /** dir 1 drives away from you. */
    car(model, colour, text, x, z, dir = 1, c = {}) { const n = K.quads.length, t = model === 'old' ? oldCar(...(PAINT[colour] ?? colour)) : make(model, ...PAINT[colour], c); car(t, x, z, dir, at(x + 0.8, z + 2) + 0.01, text && (typeof text === 'object' ? text : plateOf({ ...o.plate, ...c.plate, text }))); if (c.clue) for (const q of K.quads.slice(n)) q.clue ??= c.clue; },
    vehicle: (q, x, z, p) => S.vehicle(K, S.wagon({ len: 24, ...q }), x, z, p),
    /** A tram, bus or boat that you see from the side. It drives to the right, or to the left with flip. */
    across(q, x, z, { y = at(x, z), h = 3.4, clue, flip } = {}) { const t = S.wagon({ len: 24, w: 2.4, ...q }), a = flip ? x + t.len : x, b = flip ? x : x + t.len, c = { clue }; for (const [d, l] of [[z, 0.96], [z + t.w, 0.86]]) { quad(t.side, [[x, y + h, d], [x + t.len, y + h, d], [x + t.len, y, d], [x, y, d]], { ...c, light: l }); } quad(t.front, [[b, y + h, z], [b, y + h, z + t.w], [b, y, z + t.w], [b, y, z]], c); quad(t.rear, [[a, y + h, z + t.w], [a, y + h, z], [a, y, z], [a, y, z + t.w]], c); K.floor(t.top, x, x + t.len, z, z + t.w, y + h - 0.2, 1, 1, c); solid.push([x, x + t.len, z, z + t.w]); },
    sight: (m, x, z, clue, c) => L.stand(K, m, x, z, clue, c),
    flag(tex, x, z, y, h, w, high, clue) { sprite(flat('#e9e6e0'), x, y, z, 0.12, high, { clue }); quad(tex, [[x, y + high, z], [x + w, y + high, z], [x + w, y + high - h, z], [x, y + high - h, z]], { clue, sway: 0.1 }); },
    cat: (x, z, clue) => sprite(catTex, x, at(x, z), z, 0.7, 0.6, { clue }),
    stand: (i, x, z, clue, back) => sprite((typeof i === 'number' ? S.folk[i] : i)[back ? 'back' : 'front'][0], x, at(x, z), z, 0.8, 1.8, { clue }),
    /** [person, x, z0, z1, from, dir, speed, y] */
    crowd: (list) => S.crowd(K, list.map(([i, x, a, b, from, dir = 1, speed = 1.1, y]) => [i, x, a, b, from, dir, speed, y ?? at(x, from)])),
  };
  build(T);
  const [air, soft] = AIR[o.air ?? 'clear'], back = o.below ?? '#a8a5b0';
  // No street: spread.mjs in the live version must not move the houses here.
  K.quads.open = true;
  return { quads: K.quads, sprites: K.sprites, solid, tick: K.tick, pigeons: K.flock((o.birds ?? []).map(([x, z, y]) => [x, z, y ?? at(x, z)])), areas: o.areas, START: { x: 0, z: -9, yaw: 0, pitch: 0.06, ...o.start }, groundAt: at, SKY: { tex: skyline(air, soft, (s) => { if (o.sky) o.sky(s); else for (let i = 0; i < 90; i++) s.rect(-180 + i * 4, -1 - rnd(i) * 1.3, 4, 3, i % 2 ? '#b0aeb8' : '#bab8c2'); }), top: 62, below: back, clue: o.skyClue ?? { id: 'none', az: [0, 0], el: [0, 0] } } };
}
