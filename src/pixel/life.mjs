// Fills a city with ordinary life after it is built and spread out: people, traffic, little shops, things on the walls and the
// pavement, and alleys, side streets and courtyards between the houses. None of it is a clue, and none of it hides one.
// What is normal in each country is in lifekit.mjs.
import { rnd } from './gfx.mjs';
import { face, kit } from './common.mjs';
import { cat, place, sitter } from './parts.mjs';
import { tableTex } from './scene.mjs';
import * as A from './lifekit.mjs';
import { openRows } from './lanes.mjs';
import { traffic } from './traffic.mjs';
import { mid, range, survey } from './survey.mjs';

const { flat } = A;
const ready = new WeakMap();

/** The windows of a house front, in metres from its top left corner. They are where the colour of glass is. */
const views = new WeakMap();
function windows(tex, w, h) {
  if (views.has(tex)) return views.get(tex);
  const { w: W, h: H, d } = tex.levels[0], glass = (x, y) => { const i = (y * W + x) * 4, k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; return k === 0x3d5876 || k === 0x6d93b3; }, seen = new Uint8Array(W * H), parts = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (seen[y * W + x] || !glass(x, y)) continue;
    let x1 = x, y1 = y; while (x1 + 1 < W && glass(x1 + 1, y)) x1++; while (y1 + 1 < H && glass(x, y1 + 1)) y1++;
    for (let b = y; b <= y1; b++) for (let a = x; a <= x1; a++) seen[b * W + a] = 1;
    if ((x1 - x) * (y1 - y) > 12) parts.push([x, x1 + 1, y, y1 + 1]);
  }
  // The frame divides a window in parts.
  for (let i = 0; i < parts.length; i++) for (let k = i + 1; k < parts.length; k++) { const a = parts[i], b = parts[k]; if (a[0] - 5 <= b[1] && b[0] - 5 <= a[1] && a[2] - 4 <= b[3] && b[2] - 4 <= a[3]) { parts[i] = [Math.min(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3])]; parts.splice(k, 1); k = i; } }
  const out = parts.map(([a, b, c, e]) => ({ u: (a * w) / W, w: ((b - a) * w) / W, y: h - (e * h) / H, h: ((e - c) * h) / H })).filter((v) => v.w > 0.6 && v.w < 2.6 && v.h > 0.9 && v.h < 2.8);
  views.set(tex, out);
  return out;
}

/** Someone who walks along a line of points and back, for ever, and steps aside for you. */
function walker(who, path, { speed = 1.1, at = 0, sprite, groundAt, dog, wait = 0 }) {
  const legs = path.slice(1).map((p, i) => { const a = path[i], n = Math.hypot(p[0] - a[0], p[1] - a[1]); return { a, n, dx: (p[0] - a[0]) / n, dz: (p[1] - a[1]) / n }; }).filter((l) => l.n > 0.05), total = legs.reduce((t, l) => t + l.n, 0);
  const g = { s: at % total, dir: rnd(at + 1) > 0.5 ? 1 : -1, off: 0, gone: rnd(at) * 5, still: 0 }, spot = (s) => { let rest = s; for (const l of legs) { if (rest <= l.n || l === legs.at(-1)) return { x: l.a[0] + l.dx * rest, z: l.a[1] + l.dz * rest, l }; rest -= l.n; } return null; };
  const me0 = sprite(who.front[0], 0, 0, 0, who.w, who.h), pet = dog && sprite(dog.right[0], 0, 0, 0, 0.85, 0.6);
  return (dt, me) => {
    if (g.still > 0) g.still -= dt;
    const { x, z, l } = spot(g.s), hx = l.dx * g.dir, hz = l.dz * g.dir, mx = me.x - x, mz = me.z - z, ahead = mx * hx + mz * hz, beside = mx * hz - mz * hx, near = Math.abs(beside) < 1.15 && ahead > -0.6 && ahead < 3;
    const to = near ? (beside > 0 ? beside - 1.15 : beside + 1.15) : 0; g.off += Math.max(-1.7 * dt, Math.min(1.7 * dt, to - g.off));
    if (g.still <= 0) { g.s += g.dir * speed * dt; g.gone += speed * dt; if (g.s >= total || g.s <= 0) { g.s = Math.max(0, Math.min(total, g.s)); g.dir *= -1; g.still = wait * (0.5 + rnd(g.gone)); } }
    const px = x + hz * g.off, pz = z - hx * g.off, vx = px - me.x, vz = pz - me.z, d = Math.hypot(vx, vz) || 1, toMe = -(vx * hx + vz * hz) / d, right = (hx * vz - hz * vx) / d, view = toMe > 0.75 ? 'front' : toMe < -0.75 ? 'back' : right > 0 ? 'right' : 'left', foot = g.still > 0 ? 0 : Math.floor(g.gone * 1.8) % 2;
    Object.assign(me0, { x: px, z: pz, y: groundAt(px, pz), tex: who[view][foot] });
    if (pet) { const qx = px + hx * 0.75 + hz * 0.4, qz = pz + hz * 0.75 - hx * 0.4; Object.assign(pet, { x: qx, z: qz, y: groundAt(qx, qz), tex: dog[right > 0 ? 'right' : 'left'][Math.floor(g.gone * 4) % 2] }); }
  };
}

/** Gives back a new world with everything in it. The same world gives the same result. */
export function enliven(world, id) {
  if (ready.has(world.quads)) return ready.get(world.quads);
  const land = A.landOf(id), { may } = land;
  if (!may.size) { ready.set(world.quads, world); return world; }
  const S = survey(world), K = kit(), { put, box, floor, sprite, solid } = K, acts = [], seed = [...id].reduce((t, c) => t * 31 + c.charCodeAt(0), 7) % 9973, { START, sides, over } = S;
  let n = 0; const roll = () => rnd(seed + ++n * 1.7), pick = (l) => l[Math.floor(roll() * l.length)];
  const end = Math.max(...world.areas.map((a) => a[3]));

  // Alleys and side streets come first: what is added later must not stand in front of them.
  const open = openRows(world, S, land, id);
  if (may.has('lanes')) open.build(K);
  const { gone, swaps, rooms, used, spots, runs } = open;
  const inRoom = (x, z) => rooms.find((r) => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]);
  const levels = rooms.map((r) => world.groundAt(...((c) => [Math.sign(mid(r)) * ((Object.values(sides).find((s) => s)?.X ?? 9) - 0.4), c])(mid([r[2], r[3]]))));
  const inner = (x, z) => rooms.findIndex((r) => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]);
  const groundAt = (x, z) => { for (const s of [sides.R?.X, sides.L?.X]) if (s && Math.abs(x) > s - 0.05) { const i = inner(x, z); if (i >= 0) return levels[i]; } return world.groundAt(x, z); };
  const mouth = (z, x, m = 0.5) => used.some((u) => z > u[2] - m && z < u[3] + m && x * mid(u) > 0);
  const mine = (x, z, m = 0.3) => solid.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
  const stands = (x, z, m = 0.3) => (S.inside(x, z, 0.05) || Boolean(inRoom(x, z))) && !S.blocked(x, z, m) && !mine(x, z, m);
  const walkX = range(world.areas.flatMap((a) => (a[3] === end ? [a[0], a[1]] : []))), rows = Object.values(sides).filter(Boolean).flatMap((s) => s.houses).flat(), [r0, r1] = rows.length ? range(rows) : [0, 0];
  // A street goes on beyond where you can walk, and so do the people.
  const paved = (x, z) => rows.length > 0 && z > r0 + 2 && z < r1 - 2 && x > walkX[0] && x < walkX[1] && (z > end || z < START.z) && Math.abs(world.groundAt(x, z) - world.groundAt(x, end - 2)) < 0.02;
  const passes = (x, z, m = 0.3) => (S.inside(x, z, 0.05) || Boolean(inRoom(x, z)) || paved(x, z)) && !S.blocked(x, z, m) && !mine(x, z, m);
  /** Can you still pass here, next to something that stands between a and b? */
  const passable = (z, a, b) => { let best = 0, run = 0; for (let x = walkX[0]; x <= walkX[1]; x += 0.15) { run = !(x > a - 0.3 && x < b + 0.3) && stands(x, z, 0.3) ? run + 0.15 : 0; best = Math.max(best, run); } return best > 0.9; };

  const drive = may.has('cars') && !world.quads.open ? traffic(S, land, seed) : null;
  const onRoad = (x, m = 1.5) => drive?.lanes.some((l) => Math.abs(l - x) < m);

  // On the house fronts
  const homes = [];
  if (may.has('walls')) for (const [name, side] of Object.entries(sides)) {
    if (!side) continue;
    const s = name === 'R' ? 1 : -1, { X } = side, light = s > 0 ? 1 : 0.86;
    for (const [a, b] of side.houses) {
      const f = S.items.find((i) => i.q.p && !gone.has(i.q) && i.x[1] - i.x[0] < 0.01 && Math.abs(i.x[0] - s * X) < 0.02 && Math.abs(i.z[0] - a) < 0.02 && Math.abs(i.z[1] - b) < 0.02 && i.y[1] - i.y[0] > 5);
      if (!f) continue;
      const q = swaps.get(f.q) ?? f.q, [z0, z1] = range(q.p.map((p) => p[2])), w = z1 - z0, y0 = f.y[0], H = f.y[1] - y0, P = s > 0 ? face.R(X, z0, z1) : face.L(-X, z0), at = (u) => P(u, 0)[2], block = (u, uw, y, h, o = 1.2) => S.taken(range([P(0, 0, o)[0], P(0, 0, 0.02)[0]]), [y, y + h], range([at(u), at(u + uw)]));
      homes.push({ s, X, P, w, H, z0, z1, y0, light, at, block, cut: q !== f.q, level: world.groundAt(s * (X - 0.4), mid([z0, z1])) });
      const lively = roll(), kind = lively < land.flowers ? 'flowers' : 'plain', near = mid([z0, z1]) > START.z - 14 && mid([z0, z1]) < end + 24;
      if (w > 3 && !block(w - 0.24, 0.16, y0 + 0.6, H - 1.6, 0.3)) { box(P, flat(land.trim), w - 0.22, y0 + 0.1, 0.11, H - (f.y[1] > 12 ? 1 : 0.9), 0, 0.12, light); for (let y = 2; y < H - 1.2; y += 2.6) box(P, flat('#57556a'), w - 0.245, y0 + y, 0.16, 0.07, 0, 0.15, light); }
      if (!near) continue;
      for (const v of windows(q.tex, w, H)) {
        const y = y0 + v.y, r = roll();
        if (v.y < 3 || block(v.u - 0.1, v.w + 0.2, y - 0.75, v.h + 0.8)) continue;
        if (kind === 'flowers' && r < 0.75) box(P, A.bed(), v.u - 0.05, y - 0.28, v.w + 0.1, 0.42, 0.03, 0.3, light, { side: flat('#8a4a34'), top: flat('#3f8f52') });
        else if (r < land.coolers * 0.3) box(P, A.cooler(), v.u + v.w / 2 - 0.45, y - 0.72, 0.9, 0.58, 0.03, 0.4, light, { side: flat('#d8d3cc'), top: flat('#ece9e4') });
        else if (r < land.coolers * 0.3 + land.washing * 0.12 && v.y < 11) { put(P, A.washing(n % 9), v.u - 0.2, y - 0.95, v.w + 0.4, 0.95, 0.5, { light, uv: [(v.w + 0.4) / 4, 1], sway: 0.03 }); for (const u of [v.u - 0.2, v.u + v.w + 0.17]) box(P, flat('#8d8790'), u, y - 0.03, 0.03, 0.03, 0, 0.5, light); }
        else if (r > 0.965 - (v.y < 9 ? 0.03 : 0) && v.w > 0.7) homes.at(-1).look ??= { u: v.u + v.w / 2 - 0.35, y };
        else if (r > 0.95 - land.dish * 0.4 && r < 0.95) put(P, A.dish(), v.u + v.w + 0.05, y, 0.7, 0.7, 0.24, { light });
        else if (r > 0.55 && r < 0.72 && v.w < 1.5 && kind === 'plain') { box(P, flat('#c5613b'), v.u + 0.12, y - 0.02, 0.24, 0.2, 0.03, 0.22, light); put(P, A.pots[n % 4](), v.u - 0.02, y - 0.02, 0.5, 0.7, 0.13, { light }); }
      }
      // On the roof, which you see from across the street
      if (roll() < land.chimneys && !gabledTop(q.tex)) { const u = 0.8 + roll() * Math.max(0.1, w - 2.6), brick = flat(pick(['#a8584a', '#8f5a4a', '#b9a99a'])), y = f.y[1]; box((a1, b1, c1 = 0) => P(a1, b1, c1), brick, u, y - 0.6, 0.95, 3.1, -3.9, -3.2, light); for (const d of [0.1, 0.55]) box(P, flat('#c5613b'), u + d, y + 2.5, 0.26, 0.5, -3.7, -3.4, light); if (roll() < land.smoke) { const [cx, , cz] = P(u + 0.25, 0, -3.55), t0 = roll() * 5; for (let i = 0; i < 3; i++) { const p = sprite(A.puff(), cx, y + 3, cz, 0.5, 0.5); let t = t0 + i * 1.6; acts.push((dt) => { t = (t + dt) % 4.8; const k = t / 4.8; p.y = y + 2.95 + k * 3; p.x = cx + k * 1.3; p.w = p.h = (0.35 + k * 1.1) * (k > 0.8 ? (1 - k) * 5 : 1); }); } } }
      else if (roll() < 0.35) { const [mx, , mz] = P(w * 0.4, 0, -3); sprite(A.mast(), mx, f.y[1] - 0.2, mz, 1.4, 2.6); }
      if (roll() < 0.5) for (const u of [0.5]) if (!block(u - 0.1, 0.7, 2.4, 1.1, 0.9)) put(P, A.lampTex(), u, y0 + 2.6, 0.45, 0.62, 0.2, { light: 1.05 });
    }
  }
  function gabledTop(tex) { const { w, d } = tex.levels[0]; return d[3] < 128 || d[(w - 1) * 4 + 3] < 128; }

  // Little shops where a house has only a wall
  let shops = 0;
  const goodsAt = (kind, P, u, w, level) => {
    const spot = (du, out, tex, sw, sh, q = 0.28) => { const [x, , z] = P(u + du, 0, out); if (!passable(z, x - q, x + q) || onRoad(x)) return; sprite(tex, x, level, z, sw, sh); solid.push([x - q, x + q, z - q, z + q]); };
    if (kind === 'fruit' || kind === 'flowers' || kind === 'books' || kind === 'tins') { const cs = { fruit: [['#e4525c', '#c8333b'], ['#f2932e', '#ffb54c'], ['#7fb84a', '#4c9b57'], ['#ffd23c', '#e3b54a']], flowers: [['#ff9ec4', '#ffffff'], ['#e4525c', '#ffd86b'], ['#b86bc9', '#ff9ec4'], ['#ffd86b', '#ffffff']], books: [['#c4505c', '#3f6fa3'], ['#e8d6b4', '#5f8f6a'], ['#7a5c94', '#e3b54a'], ['#3f6fa3', '#ffffff']], tins: [['#8d97a6', '#c4505c'], ['#3f6fa3', '#8d97a6'], ['#e3b54a', '#8d97a6'], ['#4c9b57', '#8d97a6']] }[kind];
      const [x0, , za] = P(u + 0.15, 0, 0.75), [x1, , zb] = P(u + w - 1.75, 0, 0.12); if (!passable(mid([za, zb]), ...range([x0, x1]))) return;
      const m = Math.floor((w - 1.9) / 0.9); for (let i = 0; i < m; i++) { box(P, A.crate(), u + 0.15 + i * 0.9, level, 0.86, 0.5, 0.12, 0.75, 1, { side: flat('#8a5a34'), top: flat('#7a4a2a') }); K.quad(A.heap(cs[i % 4]), [P(u + 0.18 + i * 0.9, level + 0.78, 0.16), P(u + 0.98 + i * 0.9, level + 0.78, 0.16), P(u + 0.98 + i * 0.9, level + 0.5, 0.74), P(u + 0.18 + i * 0.9, level + 0.5, 0.74)]); } solid.push([...range([x0, x1]), ...range([za, zb])]); }
    if (kind === 'tables' || kind === 'stools') for (const du of [0.7, 2.1]) { spot(du, 0.85, tableTex(kind === 'tables' ? '#e9e4dc' : '#c8333b'), 0.8, 0.7); const [x, , z] = P(u + du + 0.62, 0, 0.9); if (passable(z, x - 0.2, x + 0.2)) { sprite(sitter(pick(['#e8d6b4', '#5f8f6a', '#c4505c', '#3f6fa3']), pick(land.hairs), pick(land.skins)), x, level, z, 0.7, 1.3); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); } }
  };
  for (const h of homes) {
    if (!land.shops.length || shops > 9 || mid([h.z0, h.z1]) < START.z - 10 || h.z0 > end + 22 || h.w < 5 || roll() > 0.62) continue;
    const w = Math.min(4.4, h.w - 0.9), u = 0.5 + roll() * (h.w - w - 0.9), z = range([h.at(u), h.at(u + w)]);
    if (h.block(u - 0.1, w + 0.2, 0.3, 3.9, 1) || h.y0 > 0.2 || mouth(mid(z), h.s, w / 2 - 0.4) || !S.clear(h.s * (h.X - 0.3), mid(z), w / 2) || S.clues.some((c) => over(c.z, z, 0.6) && Math.abs(Math.abs(mid(c.x)) - h.X) < 1.6)) continue;
    const kind = land.shops[(seed + shops * 5 + (shops >> 1)) % land.shops.length], [icon, back, show, front] = A.SHOPS[kind], y = h.level, { P, light } = h; shops++;
    put(P, place(w, back, show), u, y, w, 2.9, 0.07, { light }); box(P, flat(back), u, y + 2.95, w, 0.62, 0.02, 0.2, light); box(P, flat('#f4f1ea'), u + 0.1, y + 3.02, w - 0.2, 0.05, 0.2, 0.215, light);
    const sign = A.badge(icon, back); put(P, sign, u + w / 2 - 0.36, y + 2.9, 0.72, 0.72, 0.24, { light });
    { const [x, , zz] = P(u + w - 0.15, 0, 0.62); for (const d of [-0.03, 0.03]) K.quad(sign, (d < 0 ? [-0.34, 0.34] : [0.34, -0.34]).flatMap((e, i) => (i ? [[x + e, y + 4.1, zz + d], [x + e, y + 3.42, zz + d]] : [[x + e, y + 3.42, zz + d], [x + e, y + 4.1, zz + d]])).slice(1).concat([[x + (d < 0 ? -0.34 : 0.34), y + 3.42, zz + d]])); }
    if (roll() < 0.6) { const c = pick(['#c4505c', '#4c7a5a', '#3f6fa3', '#e3b54a']); K.quad(A.awning(c), [P(u, y + 2.95, 0.22), P(u + w, y + 2.95, 0.22), P(u + w, y + 2.5, 1.15), P(u, y + 2.5, 1.15)], { light, uv: [w / 1.6, 1] }); }
    if (front) goodsAt(front, P, u, w, y);
  }

  // Things along the walls and the kerb
  const folk = A.townsfolk(land, seed);
  if (may.has('things') && homes.length) {
    const list = [[A.bin[seed % 3], 0.6, 1.05], [A.pots[seed % 4], 0.75, 1.15], [A.cabinet, 0.85, 1.15], [A.sacks, 1.1, 0.65], [A.pots[(seed + 2) % 4], 0.75, 1.15], [A.seat, 0.5, 0.9]];
    for (const h of homes) for (let i = 0; i < 2; i++) {
      if (h.z1 < START.z - 12 || h.z0 > end + 18 || roll() > 0.72) continue;
      const u = 0.4 + roll() * (h.w - 0.8), z = h.at(u), x = h.s * (h.X - 0.36), r = roll(), kinds = r < land.bikes * 0.35 ? [A.bikes[n % 5], 1.65, 1.05] : r > 1 - land.moto * 0.35 ? [A.moto[n % 4], 1.6, 1.05] : pick(list);
      if (mouth(z, h.s, 0.7) || !S.clear(x, z, 1.2) || S.blocked(x, z, 0.5) || mine(x, z, 0.75) || !passable(z, x - 0.25, x + 0.25) || S.taken([x - 0.5, x + 0.5], [0.3, 1.2], [z - 0.5, z + 0.5]) || Math.abs(world.groundAt(x, z) - h.level) > 0.02) continue;
      sprite(kinds[0](), x, h.level, z, kinds[1], kinds[2]); solid.push([x - 0.22, x + 0.22, z - 0.22, z + 0.22]);
    }
  }
  if (may.has('ground')) {
    const m = Object.values(A.marks), size = [[0.8, 0.8], [0.7, 0.4], [1.8, 1], [1.6, 0.8], [1.8, 1.4], [0.8, 2.2], [2, 1.4]], hot = land.chimneys === 0;
    const [x0, x1] = walkX; for (let i = 0; i < 60; i++) { const k = Math.floor(roll() * 7), [w, d] = size[k], x = x0 + roll() * (x1 - x0), z = START.z - 4 + roll() * (end + 10 - START.z), y = world.groundAt(x, z); if ((k === 5 && (roll() < 0.8 || drive?.lanes.length)) || (k === 2 && hot && roll() < 0.6)) continue; const flatHere = [[-w, -d], [w, -d], [-w, d], [w, d]].every(([a, b]) => Math.abs(world.groundAt(x + a / 2, z + b / 2) - y) < 0.004 && passes(x + a / 2, z + b / 2, 0)); if (!flatHere || S.items.some((t) => !t.box && S.flatOut(t) && t.y[0] > y - 0.03 && t.y[0] < y + 0.08 && over(t.x, [x - w / 2, x + w / 2]) && over(t.z, [z - d / 2, z + d / 2]) && t.x[1] - t.x[0] < 3.5 && t.z[1] - t.z[0] < 12)) continue; floor(m[k](), x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + 0.022, w, d); }
  }

  // Strings of lights and flags across the street
  if (may.has('air') && homes.length && sides.R && sides.L && land.shops.length) for (let z = START.z + 17, k = 0; z < end; z += 26, k++) {
    const [xr, xl] = [sides.R.X, -sides.L.X]; if (xr - xl > 18 || S.taken([xl + 0.2, xr - 0.2], [4.8, 6.6], [z - 0.7, z + 0.7]) || mouth(z, 1) || mouth(z, -1) || S.clues.some((c) => c.y[1] > 3.8 && Math.abs(mid(c.z) - z) < 3)) continue;
    const t = k % 2 ? A.bulbs() : A.bunting(), parts = 8, sag = (i) => 6.2 - 0.9 * (1 - ((i / parts) * 2 - 1) ** 2); for (let i = 0; i < parts; i++) { const a = xl + ((xr - xl) * i) / parts, b = xl + ((xr - xl) * (i + 1)) / parts; K.quad(t, [[a, sag(i), z], [b, sag(i + 1), z], [b, sag(i + 1) - 0.45, z], [a, sag(i) - 0.45, z]], { uv: [(b - a) / 3, 1], sway: 0.04 }); }
  }

  // People
  const make = (who, path, o = {}) => acts.push(walker(who, path, { sprite, groundAt, at: roll() * 200, speed: 0.85 + roll() * 0.55, ...o }));
  const crowd = land.shops.length ? 1 : 0.6, lines = [];
  /** Long free lines along the street, or across an open place. */
  const scan = (fixed, along, step) => { const [[f0, f1], [a0, a1]] = [fixed, along]; for (let f = f0; f <= f1; f += step) { let from = null; for (let a = a0; a <= a1 + 0.4; a += 0.4) { const [x, z] = along.isX ? [a, f] : [f, a], ok = a <= a1 && passes(x, z, 0.32) && (along.isX || !onRoad(x, 1.4)); if (ok) from ??= a; else if (from !== null) { if (a - 0.4 - from > 9) lines.push({ f, a: from, b: a - 0.4, isX: along.isX }); from = null; } } } };
  const box0 = [range(world.areas.flatMap((a) => [a[0], a[1]])), range(world.areas.flatMap((a) => [a[2], a[3]]))];
  if (rows.length) scan(walkX, [Math.max(r0 + 3, START.z - 34), Math.min(r1 - 3, end + 45)], 0.35); else { scan(box0[0], box0[1], 0.9); scan(box0[1], Object.assign([...box0[0]], { isX: true }), 1.7); }
  const chosen = []; let room = Math.round((rows.length ? Math.min(24, (end - START.z) * 0.27) : 18) * crowd);
  const score = (l) => (l.b - l.a) * (rows.length && Math.abs(world.groundAt(l.f, mid([l.a, l.b])) - (homes[0]?.level ?? 0)) > 0.05 ? 0.35 : 1);
  for (const l of lines.sort((p, q) => score(q) - score(p))) { if (room <= 0) break; if (chosen.some((c) => c.isX === l.isX && Math.abs(c.f - l.f) < 0.75 && c.a < l.b && l.a < c.b)) continue; chosen.push(l); const m = Math.min(4, Math.max(1, Math.round((l.b - l.a) / 24))); for (let i = 0; i < m && room > 0; i++, room--) { const who = folk[Math.floor(roll() * 12)], len = (l.b - l.a) / m, a = l.a + len * i * 0.8, b = Math.min(l.b, a + len * 1.2), path = l.isX ? [[a, l.f], [b, l.f]] : [[l.f, a], [l.f, b]], r = roll(); make(who, path, { dog: r < 0.12 * land.dogs ? A.dog[n % 3]() : undefined, wait: roll() < 0.3 ? 3 : 0 }); if (r > 0.8) make(folk[r > 0.93 ? 12 + (n % 2) : Math.floor(roll() * 12)], path.map(([x, z]) => (l.isX ? [x + 0.1, z + 0.55] : [x + 0.55, z])), { at: 0, speed: 1 }); } }
  for (const [i, run] of runs.entries()) make(folk[(i * 5 + seed) % 12], run, { wait: 4 });

  // People who stand and talk, a child with a ball, a cat
  const talk = (x, z, y) => { const first = Math.floor(roll() * 12), a = folk[first], b = folk[(first + 1 + Math.floor(roll() * 5)) % 12], three = roll() > 0.65 && folk[(first + 7 + Math.floor(roll() * 5)) % 12], list = [[a, -0.42, 0], [b, 0.42, 0.12]]; if (three) list.push([three, 0.05, 0.7]); const t0 = roll() * 6, all = list.map(([who, dx, dz]) => ({ who, s: sprite(who.front[0], x + dx, y, z + dz, who.w, who.h) })); solid.push([x - 0.6, x + 0.6, z - 0.2, z + (three ? 0.85 : 0.3)]); let t = t0; acts.push((dt, me) => { t += dt; const turn = Math.floor(t / 2.6) % all.length; all.forEach(({ who, s }, i) => { const side = i < 2 && Math.abs(me.z - z) > Math.abs(me.x - x) ? (i === 0) === (me.z < z) ? 'right' : 'left' : 'front'; s.tex = i === turn && Math.floor(t * 1.6) % 2 ? who.wave : who[side][0]; }); }); };
  const play = (x, z, y) => { const who = folk[12 + (n % 2)], s = sprite(who.front[0], x, y, z, who.w, who.h), b = sprite(A.ball(), x + 0.5, y, z - 0.1, 0.26, 0.26); let t = roll() * 9; solid.push([x - 0.25, x + 0.25, z - 0.25, z + 0.25]); acts.push((dt) => { t += dt; b.y = y + 0.1 + Math.abs(Math.sin(t * 3.4)) * 0.75; s.tex = Math.sin(t * 3.4) ** 2 > 0.6 ? who.wave : who.front[0]; }); };
  for (const p of spots) { if (S.blocked(p.x, p.z, 0.1)) continue; if (p.kind === 'talk') talk(p.x, p.z, p.y); else if (p.kind === 'play') play(p.x, p.z, p.y); else if (p.kind === 'cat') sprite(cat, p.x, p.y, p.z, 0.6, 0.5); else sprite(sitter(pick(['#e8d6b4', '#5f8f6a', '#7a5c94']), pick(land.hairs), pick(land.skins)), p.x - 0.1, p.y + 0.02, p.z - 0.25, 0.75, 1.35); }
  let groups = Math.round(7 * crowd);
  for (let i = 0; i < 160 && groups > 0; i++) {
    const [ax, az] = rows.length ? [walkX, [START.z, end]] : box0, x = ax[0] + roll() * (ax[1] - ax[0]), z = az[0] + roll() * (az[1] - az[0]);
    if (onRoad(x, 2.2) || (drive?.lanes.length && world.groundAt(x, z) < 0.08) || inRoom(x, z) || ![[-0.7, 0], [0.7, 0], [0, 0.9], [0, -0.4]].every(([a, b]) => stands(x + a, z + b, 0.35)) || !S.clear(x, z, 0.9) || Math.hypot(x - START.x, z - START.z) < 4.5 || (rows.length && !passable(z, x - 0.7, x + 0.7)) || chosen.some((c) => !c.isX && Math.abs(c.f - x) < 0.95 && z > c.a && z < c.b && rows.length === 0)) continue;
    if (!rows.length && roll() < 0.25) play(x, z, groundAt(x, z)); else talk(x, z, groundAt(x, z)); groups--;
  }
  for (const h of homes) if (h.look && roll() < 0.6) { const who = folk[Math.floor(roll() * 12)]; put(h.P, who.bust, h.look.u, h.look.y - 0.02, 0.72, 0.72, 0.1, { light: h.light }); }

  // Birds high above
  if (may.has('air')) { const frames = A.bird(), c = [0, 34]; for (let i = 0; i < 6; i++) { const s = sprite(frames[0], 0, 0, 0, 1, 0.55); let t = i * 0.35 + roll() * 0.2; acts.push((dt) => { t += dt; const k = t * 0.16; s.x = c[0] + Math.cos(k) * (26 + i); s.z = c[1] + Math.sin(k * 1.0) * (22 + i * 1.5); s.y = 24 + Math.sin(t * 0.4 + i) * 1.5; s.tex = frames[Math.floor(t * 3.4 + i) % 2]; }); } }

  const quads = [...world.quads.filter((q) => !gone.has(q)).map((q) => swaps.get(q) ?? q), ...K.quads], old = world.tick;
  const alive = {
    ...world, quads, sprites: [...world.sprites.filter((s) => !gone.has(s)), ...K.sprites, ...(drive?.sprites ?? [])], solid: [...world.solid.filter((b) => !gone.has(b)), ...solid, ...(drive?.boxes ?? [])],
    areas: [...world.areas, ...rooms], groundAt, movers: drive?.movers ?? [],
    tick: (dt, me) => { old?.(dt, me); drive?.step(dt, me); for (const a of acts) a(dt, me); }, life: { opened: open.K0, lanes: drive?.lanes ?? [], shops, people: acts.length },
  };
  if (world.quads.open) quads.open = world.quads.open;
  for (const a of acts) a(0, START);
  ready.set(world.quads, alive); ready.set(quads, alive);
  return alive;
}
