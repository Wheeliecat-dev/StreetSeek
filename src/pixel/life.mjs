// Fills a city with ordinary life after it is built and spread out: people, traffic, little shops, things on the walls and the
// pavement, and alleys, side streets and courtyards between the houses. None of it is a clue, and none of it hides one.
// What is normal in each country is in lifekit.mjs.
import { rnd } from './gfx.mjs';
import { face, kit } from './common.mjs';
import { cat, place, sitter } from './parts.mjs';
import { shared } from './street.mjs';
import { benchTex, parasolTex, tableTex } from './scene.mjs';
import * as A from './lifekit.mjs';
import { openRows } from './lanes.mjs';
import { traffic } from './traffic.mjs';
import { fronts, mid, range, survey } from './survey.mjs';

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
  const levels = rooms.map((r) => world.groundAt(...((c) => [Math.sign(mid(r)) * ((S.rows[mid(r) > 0 ? 'R' : 'L']?.X ?? 9) - 0.4), c])(mid([r[2], r[3]]))));
  const inner = (x, z) => rooms.findIndex((r) => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]);
  const groundAt = (x, z) => { for (const s of [S.rows.R?.X, S.rows.L?.X]) if (s && Math.abs(x) > s - 0.05) { const i = inner(x, z); if (i >= 0) return levels[i]; } return world.groundAt(x, z); };
  const mouth = (z, x, m = 0.5) => used.some((u) => z > u[2] - m && z < u[3] + m && x * mid(u) > 0);
  const mine = (x, z, m = 0.3) => solid.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
  const stands = (x, z, m = 0.3) => (S.inside(x, z, 0.05) || Boolean(inRoom(x, z))) && !S.blocked(x, z, m) && !mine(x, z, m) && (Boolean(inRoom(x, z)) || S.firm(x, z));
  const walkX = range(world.areas.flatMap((a) => (a[3] === end ? [a[0], a[1]] : []))), rows = Object.values(sides).filter(Boolean).flatMap((s) => s.houses).flat(), [r0, r1] = rows.length ? range(rows) : [0, 0];
  // A street goes on beyond where you can walk, and so do the people.
  const paved = (x, z) => rows.length > 0 && z > r0 + 2 && z < r1 - 2 && x > walkX[0] && x < walkX[1] && (z > end || z < START.z) && Math.abs(world.groundAt(x, z) - world.groundAt(x, end - 2)) < 0.02;
  const passes = (x, z, m = 0.3) => (S.inside(x, z, 0.05) || Boolean(inRoom(x, z)) || paved(x, z)) && !S.blocked(x, z, m) && !mine(x, z, m) && S.firm(x, z);
  /** Can you still pass here, next to something that stands between a and b? */
  const passable = (z, a, b) => { let best = 0, run = 0; for (let x = walkX[0]; x <= walkX[1]; x += 0.15) { run = !(x > a - 0.3 && x < b + 0.3) && stands(x, z, 0.3) ? run + 0.15 : 0; best = Math.max(best, run); } return best > 0.9; };

  const drive = may.has('cars') ? traffic(S, land, seed) : null, isOpen = Boolean(world.quads.open);
  const onRoad = (x, m = 1.5, z = 0) => (isOpen ? S.roads.some((r) => x > r.x[0] - m + 1.5 && x < r.x[1] + m - 1.5 && z > r.z[0] - m + 1.5 && z < r.z[1] + m - 1.5) : drive?.lanes.some((l) => Math.abs(l - x) < m));
  const gets = (z, a, b, r) => (isOpen ? leaves(mid([a, b]), z, r ?? (b - a) / 2) : passable(z, a, b));
  const nearArea = (x, z, m) => S.inside(x, z, -m);
  /** In an open place: is there still a way past something this big? Where nobody can walk there always is. */
  const leaves = (x, z, r) => { if (!nearArea(x, z, r + 0.45)) return true; const ring = Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return stands(x + Math.cos(a) * (r + 0.75), z + Math.sin(a) * (r + 0.75), 0.32); }); if (ring.every(Boolean)) return true; let gaps = 0; ring.forEach((free, i) => { if (free && !ring[(i + 15) % 16]) gaps++; }); return gaps === 1 && ring.filter(Boolean).length > 5; };

  // On the house fronts
  const homes = [];
  /** The mouths of alleys and side streets stay free. */
  const inUsed = (x, z) => used.some((r) => over(x, [r[0] - 1.6, r[1] + 1.6]) && over(z, [r[2] - 0.6, r[3] + 0.6]));
  if (isOpen && may.has('walls')) for (const h of fronts(S)) { if (gone.has(h.q) || swaps.has(h.q)) continue; homes.push(h); dress(h, h.q.tex, h.q.uv); }
  if (may.has('walls')) for (const [name, side] of Object.entries(sides)) {
    if (!side) continue;
    const s = name === 'R' ? 1 : -1, { X } = side, light = s > 0 ? 1 : 0.86;
    for (const [a, b] of side.houses) {
      const f = S.items.find((i) => i.q.p && !gone.has(i.q) && i.x[1] - i.x[0] < 0.01 && Math.abs(i.x[0] - s * X) < 0.02 && Math.abs(i.z[0] - a) < 0.02 && Math.abs(i.z[1] - b) < 0.02 && i.y[1] - i.y[0] > 5);
      if (!f) continue;
      const q = swaps.get(f.q) ?? f.q, [z0, z1] = range(q.p.map((p) => p[2])), w = z1 - z0, y0 = f.y[0], H = f.y[1] - y0, P = s > 0 ? face.R(X, z0, z1) : face.L(-X, z0), at = (u) => P(u, 0)[2], block = (u, uw, y, h, o = 1.2) => S.taken(range([P(0, 0, o)[0], P(0, 0, 0.02)[0]]), [y, y + h], range([at(u), at(u + uw)]));
      homes.push({ s, X, P, w, H, z0, z1, y0, light, at, block, cut: q !== f.q, level: world.groundAt(s * (X - 0.4), mid([z0, z1])) });
      dress(homes.at(-1), q.tex);
    }
  }
  /** Pipes, flowers, washing and coolers on one house front. */
  function dress(h, tex, uv) {
    const { P, w, H, y0, light, block } = h;
  const lively = roll(), kind = lively < land.flowers ? 'flowers' : 'plain', near = isOpen ? h.near : mid([h.z0, h.z1]) > START.z - 14 && mid([h.z0, h.z1]) < end + 24, top = y0 + H;
  if (w > 3 && !block(w - 0.24, 0.16, y0 + 0.6, H - 1.6, 0.3)) { box(P, flat(land.trim), w - 0.22, y0 + 0.1, 0.11, H - (top > 12 ? 1 : 0.9), 0, 0.12, light); for (let y = 2; y < H - 1.2; y += 2.6) box(P, flat('#57556a'), w - 0.245, y0 + y, 0.16, 0.07, 0, 0.15, light); }
  if (!near) return;
  for (const v of (uv && (uv[0] > 1.01 || uv[1] > 1.01) ? [] : windows(tex, w, H))) {
    const y = y0 + v.y, r = roll();
    if (v.y < 3 || block(v.u - 0.1, v.w + 0.2, y - 0.75, v.h + 0.8)) continue;
    if (kind === 'flowers' && r < 0.75) box(P, A.bed(), v.u - 0.05, y - 0.28, v.w + 0.1, 0.42, 0.03, 0.3, light, { side: flat('#8a4a34'), top: flat('#3f8f52') });
    else if (r < land.coolers * 0.3) box(P, A.cooler(), v.u + v.w / 2 - 0.45, y - 0.72, 0.9, 0.58, 0.03, 0.4, light, { side: flat('#d8d3cc'), top: flat('#ece9e4') });
    else if (r < land.coolers * 0.3 + land.washing * 0.12 && v.y < 11) { put(P, A.washing(n % 9), v.u - 0.2, y - 0.95, v.w + 0.4, 0.95, 0.5, { light, uv: [(v.w + 0.4) / 4, 1], sway: 0.03 }); for (const u of [v.u - 0.2, v.u + v.w + 0.17]) box(P, flat('#8d8790'), u, y - 0.03, 0.03, 0.03, 0, 0.5, light); }
    else if (r > 0.965 - (v.y < 9 ? 0.03 : 0) && v.w > 0.7) h.look ??= { u: v.u + v.w / 2 - 0.35, y };
    else if (r > 0.95 - land.dish * 0.4 && r < 0.95) put(P, A.dish(), v.u + v.w + 0.05, y, 0.7, 0.7, 0.24, { light });
    else if (r > 0.55 && r < 0.72 && v.w < 1.5 && kind === 'plain') { box(P, flat('#c5613b'), v.u + 0.12, y - 0.02, 0.24, 0.2, 0.03, 0.22, light); put(P, A.pots[n % 4](), v.u - 0.02, y - 0.02, 0.5, 0.7, 0.13, { light }); }
  }
  // On the roof, which you see from across the street
  if (roll() < land.chimneys && !gabledTop(tex)) { const u = 0.8 + roll() * Math.max(0.1, w - 2.6), brick = flat(pick(['#a8584a', '#8f5a4a', '#b9a99a'])), y = top; box((a1, b1, c1 = 0) => P(a1, b1, c1), brick, u, y - 0.6, 0.95, 3.1, -3.9, -3.2, light); for (const d of [0.1, 0.55]) box(P, flat('#c5613b'), u + d, y + 2.5, 0.26, 0.5, -3.7, -3.4, light); if (roll() < land.smoke) { const [cx, , cz] = P(u + 0.25, 0, -3.55), t0 = roll() * 5; for (let i = 0; i < 3; i++) { const p = sprite(A.puff(), cx, y + 3, cz, 0.5, 0.5); let t = t0 + i * 1.6; acts.push((dt) => { t = (t + dt) % 4.8; const k = t / 4.8; p.y = y + 2.95 + k * 3; p.x = cx + k * 1.3; p.w = p.h = (0.35 + k * 1.1) * (k > 0.8 ? (1 - k) * 5 : 1); }); } } }
  else if (roll() < 0.35) { const [mx, , mz] = P(w * 0.4, 0, -3); sprite(A.mast(), mx, top - 0.2, mz, 1.4, 2.6); }
  if (roll() < 0.5) for (const u of [0.5]) if (!block(u - 0.1, 0.7, 2.4, 1.1, 0.9)) put(P, A.lampTex(), u, y0 + 2.6, 0.45, 0.62, 0.2, { light: 1.05 });
  }
  function gabledTop(tex) { const { w, d } = tex.levels[0]; return d[3] < 128 || d[(w - 1) * 4 + 3] < 128; }

  // Little shops where a house has only a wall
  let shops = 0;
  const goodsAt = (kind, P, u, w, level) => {
    const spot = (du, out, tex, sw, sh, q = 0.28) => { const [x, , z] = P(u + du, 0, out); if (!gets(z, x - q, x + q) || onRoad(x, 1.5, z)) return; sprite(tex, x, level, z, sw, sh); solid.push([x - q, x + q, z - q, z + q]); };
    if (kind === 'fruit' || kind === 'flowers' || kind === 'books' || kind === 'tins') { const cs = { fruit: [['#e4525c', '#c8333b'], ['#f2932e', '#ffb54c'], ['#7fb84a', '#4c9b57'], ['#ffd23c', '#e3b54a']], flowers: [['#ff9ec4', '#ffffff'], ['#e4525c', '#ffd86b'], ['#b86bc9', '#ff9ec4'], ['#ffd86b', '#ffffff']], books: [['#c4505c', '#3f6fa3'], ['#e8d6b4', '#5f8f6a'], ['#7a5c94', '#e3b54a'], ['#3f6fa3', '#ffffff']], tins: [['#8d97a6', '#c4505c'], ['#3f6fa3', '#8d97a6'], ['#e3b54a', '#8d97a6'], ['#4c9b57', '#8d97a6']] }[kind];
      const [x0, , za] = P(u + 0.15, 0, 0.75), [x1, , zb] = P(u + w - 1.75, 0, 0.12); if (!gets(mid([za, zb]), ...range([x0, x1]), Math.max(Math.abs(x1 - x0), Math.abs(zb - za)) / 2)) return;
      const m = Math.floor((w - 1.9) / 0.9); for (let i = 0; i < m; i++) { box(P, A.crate(), u + 0.15 + i * 0.9, level, 0.86, 0.5, 0.12, 0.75, 1, { side: flat('#8a5a34'), top: flat('#7a4a2a') }); K.quad(A.heap(cs[i % 4]), [P(u + 0.18 + i * 0.9, level + 0.78, 0.16), P(u + 0.98 + i * 0.9, level + 0.78, 0.16), P(u + 0.98 + i * 0.9, level + 0.5, 0.74), P(u + 0.18 + i * 0.9, level + 0.5, 0.74)]); } solid.push([...range([x0, x1]), ...range([za, zb])]); }
    if (kind === 'tables' || kind === 'stools') for (const du of [0.7, 2.1]) { spot(du, 0.85, tableTex(kind === 'tables' ? '#e9e4dc' : '#c8333b'), 0.8, 0.7); const [x, , z] = P(u + du + 0.62, 0, 0.9); if (gets(z, x - 0.2, x + 0.2)) { sprite(sitter(pick(['#e8d6b4', '#5f8f6a', '#c4505c', '#3f6fa3']), pick(land.hairs), pick(land.skins)), x, level, z, 0.7, 1.3); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); } }
  };
  for (const h of homes) {
    if (!land.shops.length || shops > 9 || (isOpen ? !h.near || !h.ground || h.ground.kind === 'water' || windows(h.q.tex, h.w, h.H).length < 3 || h.q.uv?.[0] > 1.01 : mid([h.z0, h.z1]) < START.z - 10 || h.z0 > end + 22) || h.w < 5 || roll() > 0.62) continue;
    const w = Math.min(4.4, h.w - 0.9), u = 0.5 + roll() * (h.w - w - 0.9);
    if (isOpen) { const [x, z] = h.span(u, w, 0, 1.6); if (Math.abs(h.y0 - h.level) > 0.2 || h.block(u - 0.1, w + 0.2, h.level + 0.3, 3.9, 1) || !S.clear(mid(x), mid(z), w / 2) || S.clues.some((c) => over(c.x, x, 0.6) && over(c.z, z, 0.6)) || inUsed(x, z)) continue; }
    const z = isOpen ? null : range([h.at(u), h.at(u + w)]);
    if (!isOpen && (h.block(u - 0.1, w + 0.2, 0.3, 3.9, 1) || h.y0 > 0.2 || mouth(mid(z), h.s, w / 2 - 0.4) || !S.clear(h.s * (h.X - 0.3), mid(z), w / 2) || S.clues.some((c) => over(c.z, z, 0.6) && Math.abs(Math.abs(mid(c.x)) - h.X) < 1.6))) continue;
    const kind = land.shops[(seed + shops * 5 + (shops >> 1)) % land.shops.length], [icon, back, show, front] = A.SHOPS[kind], y = h.level, { P, light } = h; shops++;
    put(P, place(w, back, show), u, y, w, 2.9, 0.07, { light }); box(P, flat(back), u, y + 2.95, w, 0.62, 0.02, 0.2, light); box(P, flat('#f4f1ea'), u + 0.1, y + 3.02, w - 0.2, 0.05, 0.2, 0.215, light);
    const sign = A.badge(icon, back); put(P, sign, u + w / 2 - 0.36, y + 2.9, 0.72, 0.72, 0.24, { light });
    for (const d of [-0.03, 0.03]) { const e = d < 0 ? 0.34 : -0.34, at = (o, yy) => P(u + w - 0.15 + d, yy, 0.62 + o); K.quad(sign, [at(-e, y + 4.1), at(e, y + 4.1), at(e, y + 3.42), at(-e, y + 3.42)]); }
    if (roll() < 0.6) { const c = pick(['#c4505c', '#4c7a5a', '#3f6fa3', '#e3b54a']); K.quad(A.awning(c), [P(u, y + 2.95, 0.22), P(u + w, y + 2.95, 0.22), P(u + w, y + 2.5, 1.15), P(u, y + 2.5, 1.15)], { light, uv: [w / 1.6, 1] }); }
    if (front) goodsAt(front, P, u, w, y);
  }

  // Things along the walls and the kerb
  const folk = A.townsfolk(land, seed);
  if (may.has('things') && homes.length && !isOpen) {
    const list = [[A.bin[seed % 3], 0.6, 1.05], [A.pots[seed % 4], 0.75, 1.15], [A.cabinet, 0.85, 1.15], [A.sacks, 1.1, 0.65], [A.pots[(seed + 2) % 4], 0.75, 1.15], [A.seat, 0.5, 0.9]];
    for (const h of homes) for (let i = 0; i < 2; i++) {
      if (h.z1 < START.z - 12 || h.z0 > end + 18 || roll() > 0.72) continue;
      const u = 0.4 + roll() * (h.w - 0.8), z = h.at(u), x = h.s * (h.X - 0.36), r = roll(), kinds = r < land.bikes * 0.35 ? [A.bikes[n % 5], 1.65, 1.05] : r > 1 - land.moto * 0.35 ? [A.moto[n % 4], 1.6, 1.05] : pick(list);
      if (mouth(z, h.s, 0.7) || !S.clear(x, z, 1.2) || S.blocked(x, z, 0.5) || mine(x, z, 0.75) || !passable(z, x - 0.25, x + 0.25) || S.taken([x - 0.5, x + 0.5], [0.3, 1.2], [z - 0.5, z + 0.5]) || Math.abs(world.groundAt(x, z) - h.level) > 0.02) continue;
      sprite(kinds[0](), x, h.level, z, kinds[1], kinds[2]); solid.push([x - 0.22, x + 0.22, z - 0.22, z + 0.22]);
    }
  }
  if (may.has('things')) furnish();
  /** An open place gets its things along the edges: against walls and railings, beside the paths, on the grass. */
  function furnish() {
    const [ax, az] = [range(world.areas.flatMap((a) => [a[0], a[1]])), range(world.areas.flatMap((a) => [a[2], a[3]]))], size = world.areas.reduce((t, [a, b, c, d]) => t + (b - a) * (d - c), 0), hot = land.chimneys === 0;
    const free = (x, z, r) => !S.blocked(x, z, r) && !mine(x, z, r) && S.clear(x, z, r + 0.4) && !onRoad(x, 2.2, z) && !inUsed([x, x], [z, z]) && !S.taken([x - r, x + r], [groundAt(x, z) + 0.25, groundAt(x, z) + 1.6], [z - r, z + r]) && Math.hypot(x - START.x, z - START.z) > 3;
    const post = (tex, x, z, w, h, y, q = 0.25) => { sprite(tex, x, y, z, w, h); solid.push([x - q, x + q, z - q, z + q]); }, sat = (x, z, y) => sprite(sitter(pick(['#e8d6b4', '#5f8f6a', '#c4505c', '#3f6fa3', '#7a5c94']), pick(land.hairs), pick(land.skins)), x, y, z, 0.7, 1.3);
    // Someone with a parasol and a few crates: the smallest shop there is
    const sellers = land.shops.length ? (hot ? 3 : 1) : 0, wares = [['#e4525c', '#c8333b'], ['#f2932e', '#ffb54c'], ['#7fb84a', '#4c9b57'], ['#ffd23c', '#e3b54a'], ['#ff9ec4', '#ffffff']];
    for (let i = 0, k = 0; i < 200 && k < sellers; i++) {
      const x = ax[0] + roll() * (ax[1] - ax[0]), z = START.z + 9 + roll() * (az[1] - START.z - 9), g = S.ground(x, z);
      if (!g || !['paved', 'earth', 'sand'].includes(g.kind) || !free(x, z, 1.3) || S.taken([x - 1.5, x + 1.5], [g.y + 0.2, g.y + 3], [z - 1, z + 1]) || !leaves(x, z, 1.25) || S.clues.some((c) => Math.abs(mid(c.x) - x) < 4 && Math.abs(mid(c.z) - z) < 4)) continue;
      const w = 1.72, P = face.S(z, x - w / 2); for (const q of [0, 1]) { box(P, A.crate(), q * 0.86, g.y, 0.86, 0.62, -0.6, 0, 1, { side: flat('#8a5a34'), top: flat('#7a4a2a') }); K.quad(A.heap(wares[(k * 2 + q + seed) % 5]), [P(q * 0.86 + 0.03, g.y + 0.86, -0.56), P(q * 0.86 + 0.83, g.y + 0.86, -0.56), P(q * 0.86 + 0.83, g.y + 0.6, -0.02), P(q * 0.86 + 0.03, g.y + 0.6, -0.02)]); }
      const c = pick(['#c4505c', '#4c7a5a', '#3f6fa3', '#e3b54a']); sprite(parasolTex(c), x + 0.1, g.y, z + 0.75, 2.6, 2.4); sat(x - 0.35, z + 0.95, g.y); solid.push([x - 0.9, x + 0.9, z, z + 1.15]); k++;
    }
    const list = [[A.bin[seed % 3], 0.6, 1.05], [A.pots[seed % 4], 0.75, 1.15], [A.cabinet, 0.85, 1.15], [A.pots[(seed + 2) % 4], 0.75, 1.15]], placed = [];
    let left = Math.round(Math.max(12, Math.min(34, size / 24), Math.min(64, size / 50)));
    for (let i = 0; i < 700 && left > 0; i++) {
      const x = ax[0] - 5 + roll() * (ax[1] - ax[0] + 10), z = START.z - 4 + roll() * (az[1] + 6 - START.z), within = S.inside(x, z, 0), g = S.ground(x, z);
      if (!g || ['water', 'road', 'snow'].includes(g.kind) || !free(x, z, 0.5)) continue;
      // Not close together, and not in front of a stall or anything else that is worth a look
      if (placed.some(([a, b]) => Math.hypot(a - x, b - z) < 2.3) || S.taken([x - 0.4, x + 0.4], [g.y + 0.5, g.y + 1.1], [z + 0.5, z + 3])) continue;
      const edge = !within || [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].some(([a, b]) => !stands(x + a, z + b, 0.1));
      if ((!edge && (g.kind !== 'grass' || roll() > 0.3)) || !leaves(x, z, 0.35)) continue;
      const r = roll();
      if (r < 0.3 && free(x, z, 1.05) && leaves(x, z, 0.9)) { sprite(benchTex, x, g.y, z, 1.8, 0.9); solid.push([x - 0.85, x + 0.85, z - 0.3, z + 0.3]); if (roll() < 0.75) sat(x - 0.35, z - 0.12, g.y); if (roll() < 0.45) sat(x + 0.38, z - 0.12, g.y); }
      else if (g.kind === 'sand') { if (r > 0.6) continue; post(A.pots[seed % 4](), x, z, 0.75, 1.15, g.y); } else if (r < 0.3 + land.bikes * 0.25 && !([[-0.8, 0], [0.8, 0], [0, -0.8], [0, 0.8]].every(([a, b]) => S.firm(x + a, z + b)))) continue; else if (r < 0.3 + land.bikes * 0.25) post(A.bikes[n % 5](), x, z, 1.65, 1.05, g.y, 0.4); else if (r > 1 - land.moto * 0.2 && g.kind === 'paved') post(A.moto[n % 4](), x, z, 1.6, 1.05, g.y, 0.4); else { const [t, w, h] = g.kind === 'grass' ? list[0] : pick(list); if (g.kind === 'grass' && r < 0.75) continue; post(t(), x, z, w, h, g.y); }
      placed.push([x, z]); left--;
    }
    // People who sit on the grass or the beach
    for (let i = 0, k = 0; i < 160 && k < 5; i++) {
      const x = ax[0] + roll() * (ax[1] - ax[0]), z = START.z + 6 + roll() * (az[1] - START.z - 6), g = S.ground(x, z);
      if (!g || !['grass', 'sand'].includes(g.kind) || !S.inside(x, z, 1) || !free(x, z, 1.4) || !leaves(x, z, 1.1) || placed.some(([a, b]) => Math.hypot(a - x, b - z) < 5)) continue;
      floor(A.cloth[(k + seed) % 3](), x - 1, x + 1, z - 0.75, z + 0.75, g.y + 0.025, 2, 1.5); sat(x - 0.45, z + 0.1, g.y - 0.3); if (roll() < 0.8) sat(x + 0.45, z + 0.25, g.y - 0.3); solid.push([x - 0.8, x + 0.8, z - 0.3, z + 0.5]); placed.push([x, z]); k++;
    }
    // Small plants where there is grass or earth. You walk through them.
    for (let i = 0, k = 0; i < 420 && k < Math.min(90, 40 + size / 60); i++) {
      const x = ax[0] - 9 + roll() * (ax[1] - ax[0] + 18), z = START.z - 6 + roll() * (az[1] + 14 - START.z), g = S.ground(x, z);
      if (!g || !['grass', 'earth', 'sand'].includes(g.kind) || (g.kind !== 'grass' && (S.inside(x, z, -0.3) || roll() > 0.5)) || S.blocked(x, z, 0.2) || onRoad(x, 2, z) || S.taken([x - 0.2, x + 0.2], [g.y + 0.2, g.y + 0.6], [z - 0.2, z + 0.2])) continue;
      sprite(A.tufts[g.kind === 'grass' ? n % 4 : 3](), x, g.y - 0.02, z, 0.6 + roll() * 0.4, 0.42); k++;
    }
  }
  if (may.has('ground')) {
    const m = Object.values(A.marks), size = [[0.8, 0.8], [0.7, 0.4], [1.8, 1], [1.6, 0.8], [1.8, 1.4], [0.8, 2.2], [2, 1.4]], hot = land.chimneys === 0, laid = [];
    const [x0, x1] = walkX; for (let i = 0; i < 60; i++) { const k = Math.floor(roll() * 7), [w, d] = size[k], x = x0 + roll() * (x1 - x0), z = START.z - 4 + roll() * (end + 10 - START.z), y = world.groundAt(x, z); if ((k === 5 && (roll() < 0.8 || drive?.lanes.length)) || (k === 2 && hot && (isOpen || roll() < 0.6))) continue; const g = S.ground(x, z)?.kind ?? (isOpen ? '' : 'paved'); if (g !== 'paved' && g !== 'road' && !(g === 'grass' && k === 4)) continue; const flatHere = [[-w, -d], [w, -d], [-w, d], [w, d]].every(([a, b]) => Math.abs(world.groundAt(x + a / 2, z + b / 2) - y) < 0.004 && passes(x + a / 2, z + b / 2, 0)); if (!flatHere || S.items.some((t) => !t.box && S.flatOut(t) && t.y[0] > y - 0.03 && t.y[0] < y + 0.08 && over(t.x, [x - w / 2, x + w / 2]) && over(t.z, [z - d / 2, z + d / 2]) && t.x[1] - t.x[0] < 3.5 && t.z[1] - t.z[0] < 12)) continue; const spotX = [x - w / 2, x + w / 2], spotZ = [z - d / 2, z + d / 2]; if (laid.some((q) => over(q[0], spotX) && over(q[1], spotZ))) continue; laid.push([spotX, spotZ]); floor(m[k](), x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + 0.022, w, d); }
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
  const scan = (fixed, along, step) => { const [[f0, f1], [a0, a1]] = [fixed, along]; for (let f = f0; f <= f1; f += step) { let from = null; for (let a = a0; a <= a1 + 0.4; a += 0.4) { const [x, z] = along.isX ? [a, f] : [f, a], ok = a <= a1 && passes(x, z, 0.32) && (isOpen ? !onRoad(x, 1.4, z) : along.isX || !onRoad(x, 1.4)); if (ok) from ??= a; else if (from !== null) { if (a - 0.4 - from > 9) lines.push({ f, a: from, b: a - 0.4, isX: along.isX }); from = null; } } } };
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
    if (onRoad(x, 2.2, z) || (!isOpen && drive?.lanes.length && world.groundAt(x, z) < 0.08) || inRoom(x, z) || ![[-0.7, 0], [0.7, 0], [0, 0.9], [0, -0.4]].every(([a, b]) => stands(x + a, z + b, 0.35)) || !S.clear(x, z, 0.9) || Math.hypot(x - START.x, z - START.z) < 4.5 || (rows.length && !passable(z, x - 0.7, x + 0.7)) || chosen.some((c) => !c.isX && Math.abs(c.f - x) < 0.95 && z > c.a && z < c.b && rows.length === 0)) continue;
    if (!rows.length && roll() < 0.25) play(x, z, groundAt(x, z)); else talk(x, z, groundAt(x, z)); groups--;
  }
  for (const h of homes) if (h.look && roll() < 0.6) { const who = folk[Math.floor(roll() * 12)]; put(h.P, who.bust, h.look.u, h.look.y - 0.02, 0.72, 0.72, 0.1, { light: h.light }); }

  // Birds high above
  if (may.has('air')) { const frames = A.bird(), c = [0, 34]; for (let i = 0; i < 6; i++) { const s = sprite(frames[0], 0, 0, 0, 1, 0.55); let t = i * 0.35 + roll() * 0.2; acts.push((dt) => { t += dt; const k = t * 0.16; s.x = c[0] + Math.cos(k) * (26 + i); s.z = c[1] + Math.sin(k * 1.0) * (22 + i * 1.5); s.y = 24 + Math.sin(t * 0.4 + i) * 1.5; s.tex = frames[Math.floor(t * 3.4 + i) % 2]; }); } }

  // Pigeons, where people drop crumbs
  const flocks = []; if (may.has('air') && isOpen) for (let i = 0, k = 0; i < 80 && k < 2; i++) { const [ax, az] = box0, x = ax[0] + roll() * (ax[1] - ax[0]), z = START.z + 6 + roll() * (az[1] - START.z - 6), g = S.ground(x, z); if (g?.kind !== 'paved' || !stands(x, z, 1.4) || !S.clear(x, z, 1)) continue; k++; for (let p = 0; p < 5; p++) flocks.push([x + (roll() - 0.5) * 2.6, z + (roll() - 0.5) * 2.2, g.y]); }
  // The same six people walk in every city that does not have its own, so they get faces that fit the country.
  const passers = world.sprites.filter((s) => !s.clue && !gone.has(s)), local = () => { for (const s of passers) { const who = shared.get(s.tex); if (who) s.tex = folk[(who[0] * 2 + seed) % 12][who[1]][who[2]]; } };

  // Walkers of the city itself only know the height where they start. On a slope or on steps they follow the ground.
  const birds = K.flock(flocks); for (const p of [...(world.pigeons ?? []), ...birds]) { const y = world.groundAt(p.home[0], p.home[1]); if (Math.abs(p.home[2] - y) < 0.8) p.s.y = p.home[2] = y; }
  // A group on a bridge or a slope does not stand level either.
  for (const s of K.sprites) if (s.h > 1.5 && s.h < 2.1 && s.w > 0.7 && s.w < 0.9 && Math.abs(s.y - groundAt(s.x, s.z)) < 0.4) s.y = groundAt(s.x, s.z);
  const grounded = S.strollers.filter((s) => s.h > 1.2 && s.h < 2.3 && s.w < 1.4 && Math.abs(s.y - world.groundAt(s.x, s.z)) < 0.4), follow = () => { for (const s of grounded) s.y = world.groundAt(s.x, s.z); };

  const quads = [...world.quads.filter((q) => !gone.has(q)).map((q) => swaps.get(q) ?? q), ...K.quads], old = world.tick;
  const alive = {
    ...world, quads, sprites: [...world.sprites.filter((s) => !gone.has(s)), ...K.sprites, ...(drive?.sprites ?? [])], solid: [...world.solid.filter((b) => !gone.has(b)), ...solid, ...(drive?.boxes ?? [])],
    areas: [...world.areas, ...rooms], groundAt, pigeons: [...(world.pigeons ?? []), ...birds], movers: drive?.movers ?? [],
    tick: (dt, me) => { old?.(dt, me); drive?.step(dt, me); for (const a of acts) a(dt, me); follow(); local(); }, life: { opened: open.K0, lanes: drive?.lanes ?? [], shops, fronts: homes.length, people: acts.length },
  };
  if (world.quads.open) quads.open = world.quads.open;
  for (const a of acts) a(0, START);
  local();
  ready.set(world.quads, alive); ready.set(quads, alive);
  return alive;
}
