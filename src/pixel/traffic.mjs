// Cars, bicycles and motorbikes that drive through a street. They wait for you when you stand in the road.
import { rnd } from './gfx.mjs';
import { kit } from './common.mjs';
import { cyclist, parking } from './parts.mjs';
import { make, PAINT } from './cars.mjs';
import { rider } from './asia.mjs';
import { mid, range, roadOf } from './survey.mjs';

const COLOURS = ['white', 'grey', 'silver', 'black', 'blue', 'red', 'green', 'white', 'silver', 'sand'];
/** A car around its own middle, with its front to +z. */
function model(kind, colour) {
  const K = kit(), t = make(kind, ...PAINT[colour]), m = t.shape;
  parking(K)(t, -m.W / 2, -m.L / 2, 1, 0);
  return { quads: K.quads, L: m.L, W: m.W };
}
/** A line with round corners, as a point and a direction for every distance. */
function route(points) {
  const out = [], R = 4;
  points.forEach((p, i) => {
    const a = points[i - 1], b = points[i + 1];
    if (!a || !b) return out.push(p);
    const to = (q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * R) / d, p[1] + ((q[1] - p[1]) * R) / d]; }, [c, e] = [to(a), to(b)];
    for (let k = 0; k <= 10; k++) { const t = k / 10; out.push([0, 1].map((n) => c[n] * (1 - t) ** 2 + 2 * p[n] * t * (1 - t) + e[n] * t * t)); }
  });
  const legs = out.slice(1).map((p, i) => ({ a: out[i], b: p, n: Math.hypot(p[0] - out[i][0], p[1] - out[i][1]) })).filter((l) => l.n > 0.01), total = legs.reduce((t, l) => t + l.n, 0);
  return { total, at(s) { let rest = s; for (const l of legs) { if (rest <= l.n || l === legs.at(-1)) { const k = rest / l.n; return { x: l.a[0] + (l.b[0] - l.a[0]) * k, z: l.a[1] + (l.b[1] - l.a[1]) * k, dx: (l.b[0] - l.a[0]) / l.n, dz: (l.b[1] - l.a[1]) / l.n }; } rest -= l.n; } return null; } };
}

/** The free lanes of a street, for cars, or for bicycles and motorbikes only. */
function lanesOf(S, land, slim) {
  const road = roadOf(S);
  if (!road) return [];
  const { items, sides, solid, START, strollers } = S, houses = [sides.R, sides.L].filter(Boolean).flatMap((s) => s.houses), [from, to] = range(houses.flat()), c = mid(road), found = [];
  for (const dir of [1, -1]) {
    const s = (land.lht ? -1 : 1) * dir; // which half of the road
    let best = null;
    for (let x = c + s * 0.5; Math.abs(x - c) < mid([0, road[1] - road[0]]) - 0.7; x += s * 0.1) {
      const half = slim ? 0.5 : 1.02, near = (i, m) => i.x[0] < x + m && i.x[1] > x - m;
      if (solid.some((b) => b[0] < x + half + 0.12 && b[1] > x - half - 0.12 && b[3] > from + 1 && b[2] < to - 1)) continue;
      if (found.some((l) => Math.abs(l.x - x) < half * 2 + 0.2)) continue;
      if (strollers.some((w) => Math.abs(w.x - x) < (slim ? 1 : 1.3)) || Math.abs(START.x - x) < (slim ? 1.3 : 1.9)) continue;
      const walls = items.filter((i) => !i.box && near(i, half) && i.y[1] - i.y[0] > 0.7 && i.y[0] < 2.6), inner = walls.filter((i) => mid(i.z) > from + 1 && mid(i.z) < to - 1);
      if (inner.length) continue;
      const room = solid.reduce((t, b) => (b[3] > from && b[2] < to ? Math.min(t, Math.abs(b[0] - x), Math.abs(b[1] - x)) : t), 9);
      if (!best || room > best.room) best = { x, room, front: Math.min(...walls.filter((i) => mid(i.z) >= to - 1).map((i) => i.z[0])), back: Math.max(...walls.filter((i) => mid(i.z) <= from + 1).map((i) => i.z[1])) };
    }
    if (!best) continue;
    // Where houses close the street, there must be room for a cross street in front of them.
    const { x, front, back } = best, side = x >= c ? 1 : -1, open = 90;
    if ((front < Infinity && front - to < 5) || (back > -Infinity && from - back < 5)) continue;
    const far = front < Infinity ? [[x, mid([to, Math.min(front, to + 14)])], [side * 48, mid([to, Math.min(front, to + 14)])]] : [[x, to + open]], close = back > -Infinity ? [[side * 48, mid([from, Math.max(back, from - 14)])], [x, mid([from, Math.max(back, from - 14)])]] : [[x, from - open]];
    const line = [...close, ...far];
    found.push({ x, path: route(dir > 0 ? line : line.toReversed()), dir, slim });
  }
  return found;
}

/** The free lanes of the roads in an open place. A road there can also run across the view. */
function openLanes(S, land, slim) {
  const { items, solid, START, strollers, trails, roads, over } = S, found = [], half = slim ? 0.5 : 1.02, side = (i, k) => (k ? i.z : i.x);
  const from = (r) => Math.hypot(Math.max(r.x[0] - START.x, 0, START.x - r.x[1]), Math.max(r.z[0] - START.z, 0, START.z - r.z[1]));
  for (const r of roads.toSorted((a, b) => from(a) - from(b))) {
    if (found.length >= 4 || from(r) > 60) break;
    const along = r.x[1] - r.x[0] > r.z[1] - r.z[0] ? 0 : 1, across = 1 - along, [w0, w1] = side(r, across), ends = side(r, along), here = along ? START.z + 8 : START.x;
    // Two roads with traffic that cross would let cars drive through each other.
    if (found.some((l) => l.road !== r && over(l.road.x, r.x) && over(l.road.z, r.z))) continue;
    for (const dir of [1, -1]) {
      const s = (land.lht ? -1 : 1) * dir * (along ? 1 : -1), w = w1 - w0; let best = null;
      for (const k of w < 5.4 && !slim ? [0.5] : [0.75, 0.7, 0.8, 0.65, 0.85]) {
        const c = s > 0 ? w0 + w * k : w1 - w * k, lane = [c - half - 0.12, c + half + 0.12];
        if (c - half < w0 || c + half > w1 || found.some((l) => l.road === r && Math.abs(l.x - c) < half * 2 + 0.2)) continue;
        if (Math.abs((across ? START.z : START.x) - c) < half + 0.9 && (along || Math.abs(START.x) < 200)) continue;
        if (strollers.some((g) => { const [x, z] = trails.get(g); return over(across ? z : x, lane, 0.5) && over(across ? x : z, ends); })) continue;
        const blocks = [...solid.map((b) => ({ x: [b[0], b[1]], z: [b[2], b[3]] })), ...items.filter((i) => !i.box && i.y[1] - i.y[0] > 0.5 && i.y[0] < 2.6 && i.y[1] > r.y[0] + 0.4)].filter((i) => over(side(i, across), lane)).map((i) => side(i, along)).filter((i) => over(i, ends));
        const a = Math.max(ends[0], ...blocks.filter((b) => mid(b) < here).map((b) => b[1] + 3)), b = Math.min(ends[1], ...blocks.filter((q) => mid(q) >= here).map((q) => q[0] - 3));
        if (blocks.some((q) => q[0] < here && q[1] > here) || here - a < 50 || b - here < 50) continue;
        best = { c, a, b }; break;
      }
      if (!best) continue;
      const line = [[best.a, best.c], [best.b, best.c]].map(([p, q]) => (along ? [q, p] : [p, q]));
      found.push({ x: best.c, path: route(dir > 0 ? line : line.toReversed()), dir, slim, road: r, y: r.y[0] });
    }
  }
  return found;
}

export function traffic(S, land, seed) {
  const find = S.open ? openLanes : lanesOf, wide = find(S, land), lanes = wide.length || (!land.bikes && !land.moto) ? wide : find(S, land, true), movers = [], sprites = [], boxes = [], runs = [];
  lanes.forEach((lane, k) => {
    const kinds = land.cars, n = lane.slim ? 4 : land.traffic ?? 5, list = [];
    for (let i = 0; i < n; i++) {
      const pick = rnd(seed + i * 3 + k * 11), two = lane.slim ? (pick * (land.moto + land.bikes) < land.moto ? 'moto' : 'bike') : pick < land.moto * 0.55 ? 'moto' : pick > 1 - land.bikes * 0.4 ? 'bike' : null, box = [900, 901, 900, 901];
      const v = { s: (lane.path.total * (i + 0.35 + rnd(seed + i) * 0.3)) / n, v: 0, max: two === 'bike' ? 4.2 : 6.5 + rnd(seed + i * 5) * 2, L: 2, lane };
      if (two) { const who = two === 'bike' ? cyclist : rider({ top: ['#3f6fa3', '#c4505c', '#5f8f6a', '#e8d6b4'][i % 4], helmet: ['#e9e6e0', '#3b3848', '#c8333b'][i % 3], skin: land.skins[i % land.skins.length], box: i % 3 === 0 ? '#4c9b57' : undefined }); v.who = who; v.sprite = { tex: who.front[0], x: 0, y: 0, z: 0, w: who.w, h: who.h, light: 1 }; sprites.push(v.sprite); } else { v.model = model(kinds[(i + k * 2 + seed) % kinds.length], COLOURS[(i * 3 + k + seed) % COLOURS.length]); v.L = v.model.L; v.mover = { model: v.model.quads, x: 0, y: 0, z: 0, sin: 0, cos: 1 }; movers.push(v.mover); }
      v.box = box; boxes.push(box); list.push(v);
    }
    runs.push(list);
  });
  const step = (dt, me) => {
    for (const list of runs) {
      for (const v of list) {
        const { path } = v.lane, at = path.at(v.s), mx = me.x - at.x, mz = me.z - at.z, ahead = mx * at.dx + mz * at.dz, beside = Math.abs(mx * at.dz - mz * at.dx);
        let gap = 99;
        for (const o of list) if (o !== v) { const d = (o.s - v.s + path.total) % path.total; gap = Math.min(gap, d - (o.L + v.L) / 2 - 1.5); }
        if (beside < 1.75 && ahead > -v.L / 2 && ahead < 14) gap = Math.min(gap, ahead - v.L / 2 - 1.9);
        const bend = Math.abs(at.dx) > 0.1 ? 3.5 : v.max, want = Math.min(bend, Math.max(0, gap) * 1.1);
        v.v += Math.max(-9 * dt, Math.min(2.2 * dt, want - v.v)); if (gap <= 0) v.v = 0;
        v.s = (v.s + v.v * dt) % path.total; v.gone = (v.gone ?? 0) + v.v * dt;
        place(v, me);
      }
    }
  };
  function place(v, me) {
    const p = v.lane.path.at(v.s), y = v.lane.y ?? (Math.abs(p.x) < 25 ? S.groundAt(p.x, p.z) : 0); let level = y > -0.2 && y < 0.09 ? y : 0;
    // Far away, where a lane turns back, there may be water or nothing under it. There it cannot be seen.
    const spot = Math.round(v.s), dry = (v.lane.dry ??= new Map()); if (!dry.has(spot)) dry.set(spot, Math.abs(p.z) < 45 || S.firm(p.x, p.z, level)); if (!dry.get(spot)) level = -60;
    if (v.mover) Object.assign(v.mover, { x: p.x, y: level + 0.01, z: p.z, sin: p.dx, cos: p.dz });
    else { Object.assign(v.sprite, { x: p.x, y: level, z: p.z }); v.sprite.tex = ((me.x - p.x) * p.dx + (me.z - p.z) * p.dz > 0 ? v.who.front : v.who.back)[Math.floor(v.gone * 1.2 || 0) % 2]; }
    const a = v.model ? v.model.W / 2 : 0.35, l = v.L / 2, hx = Math.abs(p.dz) * a + Math.abs(p.dx) * l, hz = Math.abs(p.dz) * l + Math.abs(p.dx) * a;
    v.box[0] = p.x - hx; v.box[1] = p.x + hx; v.box[2] = p.z - hz; v.box[3] = p.z + hz;
  }
  for (const v of runs.flat()) place(v, S.START);
  return { movers, sprites, boxes, step, lanes: lanes.map((l) => l.x) };
}
