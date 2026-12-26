// Gives the clues of a street more room. The worlds are built with most clues within a few houses of the start. This
// module takes plain houses from further on (with the trees and cars in front of them) and puts them between the
// houses with clues. Nothing is added or lost, the ends of the street stay where they are, and the walk gets longer.
const range = (v) => [Math.min(...v), Math.max(...v)];
const mid = ([a, b]) => (a + b) / 2;
const done = new WeakSet();
/** For a world that spread() must leave alone, because it was called while building it. */
export const settle = (quads) => { done.add(quads); return quads; };

/** The row of house fronts on one side, nearest first, or null where a side is open. */
export function row(items, s) {
  const planes = new Map();
  for (const { q, x, y, z } of items) {
    if (!q?.p || x[0] * s <= 0 || x[1] - x[0] > 0.01 || y[1] - y[0] < 5 || z[1] - z[0] < 3.5 || z[1] - z[0] > 22) continue;
    const at = x[0].toFixed(2);
    planes.set(at, [...(planes.get(at) ?? []), z]);
  }
  const best = [...planes].filter(([x, l]) => Math.abs(x) < 25 && l.reduce((t, [a, b]) => t + b - a, 0) > 60).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0];
  if (!best) return null;
  return { X: Math.abs(best[0]), houses: best[1].sort((a, b) => a[0] - b[0]).filter((h, i, l) => !i || h[0] > l[i - 1][0] + 1) };
}

/** The street in pieces, in their new order. Returns how far something at z moves. */
function order(cuts, slabs) {
  const edges = [...new Set([...cuts, ...slabs.flat()])].sort((a, b) => a - b), all = edges.map((a, i) => [a, edges[i + 1] ?? Infinity]);
  const taken = (p) => slabs.some(([a, b]) => p[0] >= a - 0.01 && p[1] <= b + 0.01), out = [];
  let at = edges[0];
  const place = (p) => { out.push({ from: p[0], to: p[1], by: at - p[0] }); at += p[1] - p[0]; };
  for (const p of all) {
    const c = cuts.indexOf(p[0]);
    if (c >= 0) for (const s of all.filter((q) => q[0] >= slabs[c][0] - 0.01 && q[1] <= slabs[c][1] + 0.01)) place(s);
    if (!taken(p)) place(p);
  }
  return (z) => out.find((p) => z >= p.from && z < p.to)?.by ?? 0;
}

/** Changes the world in place and returns it. A world without two rows of houses, or with too few of them, stays as it is. */
export function spread(world, { parts = 4, room = 8, ahead = true } = {}) {
  // An open place has no street to make longer.
  if (world.quads.open || done.has(world.quads)) return world;
  done.add(world.quads);
  const { quads, sprites, solid, areas, START, CLUES, tick, pigeons = [] } = world, wide = new Set(CLUES.filter((c) => c.wide || !(c.reach < 1000)).map((c) => c.id));
  // Walkers and birds have their own paths.
  const before = sprites.map((s) => [s.x, s.z, s.tex]);
  tick?.(0.01, { x: 999, z: 999 });
  const free = new Set(sprites.filter((s, i) => s.z !== before[i][1]));
  sprites.forEach((s, i) => { [s.x, s.z, s.tex] = before[i]; });
  for (const p of pigeons) free.add(p.s);

  const items = [
    ...quads.map((q) => ({ q, clue: q.clue, x: range(q.p.map((p) => p[0])), y: range(q.p.map((p) => p[1])), z: range(q.p.map((p) => p[2])) })),
    ...sprites.filter((s) => !free.has(s)).map((q) => ({ q, clue: q.clue, x: [q.x - 0.2, q.x + 0.2], y: [q.y, q.y + q.h], z: [q.z - 0.1, q.z + 0.1] })),
    ...solid.map((q) => ({ q, box: true, x: [q[0], q[1]], y: [0.12, 1.5], z: [q[2], q[3]] })),
  ];
  const sides = { R: row(items, 1), L: row(items, -1) };
  if (!sides.R && !sides.L) return world;

  // A clue that is all along the street, such as the houses, is no reason to keep a house in its place.
  for (const c of CLUES) { const z = items.filter((i) => i.clue === c.id).map((i) => mid(i.z)); if (z.length > 6 && Math.max(...z) - Math.min(...z) > 70) wide.add(c.id); }

  // Where the clues are, and so where the street opens
  const clueZ = CLUES.filter((c) => !wide.has(c.id)).flatMap((c) => {
    const at = items.filter((i) => i.clue === c.id).map((i) => mid(i.z)).sort((a, b) => Math.abs(a - START.z) - Math.abs(b - START.z));
    return at.length && Math.abs(at[0] - START.z) < 45 ? [at[0]] : [];
  }).sort((a, b) => a - b);
  const end = Math.max(...areas.map((a) => a[3])), plans = {}, stock = {};
  // Plain houses to move: first those beyond the walk, then those behind the start. Both sides give the same number.
  for (const [name, side] of Object.entries(sides)) {
    if (!side) continue;
    const { X, houses } = side, s = name === 'R' ? 1 : -1;
    const busy = (h) => items.some((i) => i.clue && !wide.has(i.clue) && i.clue !== 'arcade' && i.x[1] * s > 0 && Math.max(Math.abs(i.x[0]), Math.abs(i.x[1])) > X - 2 && i.z[1] - i.z[0] < 26 && mid(i.z) > h[0] && mid(i.z) < h[1]);
    stock[name] = [houses.filter((h) => h[0] >= end), houses.filter((h) => h[1] < START.z - 13).reverse()].map((list) => {
      const slabs = [];
      for (const h of list.filter((q) => !busy(q))) {
        const last = slabs.at(-1);
        if (last && last[1] - last[0] < room && (Math.abs(h[0] - last[1]) < 0.1 || Math.abs(h[1] - last[0]) < 0.1)) { last[0] = Math.min(last[0], h[0]); last[1] = Math.max(last[1], h[1]); } else slabs.push([...h]);
      }
      return slabs.filter(([a, b]) => b - a >= Math.min(6, room));
    });
  }
  const few = (k) => Math.min(...Object.values(stock).map((q) => q[k].length)), front0 = ahead ? Math.min(parts, few(0)) : 0, back0 = Math.min(parts - front0, few(1)), count = front0 + back0;
  const targets = Array.from({ length: count }, (_, i) => Math.max(START.z + 5, clueZ[Math.round(((i + 1) * clueZ.length) / (count + 1))] ?? 0));
  for (const [name, [front, behind]] of Object.entries(stock)) {
    const cuts = [];
    for (const t of targets) {
      const c = sides[name].houses.filter((h, i, l) => i && h[0] - l[i - 1][1] < 0.1).map((h) => h[0]).filter((z) => z > START.z + 3 && z < end && (!cuts.length || z > Math.max(...cuts) + 3.4));
      if (c.length) cuts.push(c.sort((a, b) => Math.abs(a - t) - Math.abs(b - t))[0]);
    }
    // A side with a square all along the walk leaves no place to put a house.
    if (!cuts.length) return world;
    plans[name] = { cuts, slabs: [...front.slice(0, front0), ...behind.slice(0, back0)] };
  }
  const both = Object.values(plans);
  if (!both.length || !count) return world;
  // What stands in the road or along the kerb moves as the houses on both sides do on average.
  const n = Math.min(...both.map((p) => p.cuts.length)), mean = (f) => both.reduce((t, p) => t + f(p), 0) / both.length;
  for (const p of both) { p.cuts.length = n; p.slabs.length = n; }
  const road = { cuts: Array.from({ length: n }, (_, i) => mean((p) => p.cuts[i])), slabs: Array.from({ length: n }, (_, i) => [mean((p) => p.slabs[i][0]), mean((p) => p.slabs[i][1])]) };
  const apart = road.slabs.toSorted((a, b) => a[0] - b[0]).every((s, i, l) => !i || s[0] >= l[i - 1][1] - 0.01);
  const main = order(...Object.values(apart ? road : both[0])), moves = { road: main };
  for (const k of ['R', 'L']) moves[k] = plans[k] ? order(plans[k].cuts, plans[k].slabs) : main;

  // Things that touch each other are one thing. Ground, wires, arcades and whatever runs along the street stay.
  const flatOut = (i) => i.y[1] - i.y[0] < 0.01, long = (i) => i.z[1] - i.z[0] > 26;
  // A ledge or balcony on a house looks like a wire, but it has the clue of the house.
  const homes = new Set(items.filter((i) => i.clue && i.q.p && i.y[1] - i.y[0] > 5 && i.z[1] - i.z[0] > 3.5).map((i) => i.clue));
  const aerial = (i) => !(homes.has(i.clue) && i.x[1] - i.x[0] < 0.2) && i.y[0] > 4 && i.y[1] - i.y[0] < 1.5 && (i.x[1] - i.x[0] < 0.2 && i.z[1] - i.z[0] > 4 || i.x[1] - i.x[0] > 9 && i.z[1] - i.z[0] < 0.3);
  // Ground that is laid in pieces, end to end
  const key = (i, z) => [i.x[0], i.x[1], i.y[0], z].map((v) => v.toFixed(2)).join(), ground = items.filter((i) => i.q.p && flatOut(i) && i.x[1] - i.x[0] > 4 && i.z[1] - i.z[0] > 5);
  const starts = new Set(ground.map((i) => key(i, i.z[0]))), ends = new Set(ground.map((i) => key(i, i.z[1]))), laid = new Set(ground.filter((i) => starts.has(key(i, i.z[1])) || ends.has(key(i, i.z[0]))));
  // The sides of a long tram are longer than some houses, but they go where its front goes.
  const wholeOf = new Map((quads.whole ?? []).flatMap((list) => list.map((q) => [q, list])));
  const one = new Set(wholeOf.keys()), itemOf = new Map(items.map((i) => [i.q, i])), moving = new Set(one);
  // The faces of a box stay together too. A box that runs along the street or across it stays, and any other box moves.
  const fixed = new Set();
  for (const list of quads.boxes ?? []) {
    if (moving.has(list[0])) continue;
    const faces = list.map((q) => itemOf.get(q)), runs = faces.some((i) => long(i) || (aerial(i) && i.x[1] - i.x[0] > 9));
    for (const q of list) { wholeOf.set(q, list); (runs ? fixed : moving).add(q); }
  }
  // A bridge across the street, [x0, x1, z0, z1], stays where the height of the ground and the gap in the railings are.
  const bridge = quads.bridge, over = (x, z) => bridge && x > bridge[0] && x < bridge[1] && z > bridge[2] && z < bridge[3];
  const stays = (i) => over(mid(i.x), mid(i.z)) || i.clue === 'arcade' || i.clue === 'kerb' || fixed.has(i.q) || (!moving.has(i.q) && (long(i) || laid.has(i) || aerial(i)));
  const pole = (i) => i.q.p && i.y[1] - i.y[0] > 7 && i.x[1] - i.x[0] < 0.4 && i.z[1] - i.z[0] < 0.4;
  const front = (i) => !one.has(i.q) && i.q.p && i.y[1] - i.y[0] > 5 && i.z[1] - i.z[0] > 3.5;
  const loose = items.filter((i) => !stays(i) && !front(i)).sort((a, b) => a.z[0] - b.z[0]), up = new Map(loose.map((i) => [i, i]));
  const top = (i) => { let t = i; while (up.get(t) !== t) t = up.get(t); up.set(i, t); return t; };
  const touch = (a, b) => ['x', 'y', 'z'].every((k) => a[k][0] < b[k][1] + 0.06 && b[k][0] < a[k][1] + 0.06);
  const mates = (a, b) => a.clue && a.clue === b.clue && !wide.has(a.clue) && a.q.w && b.q.w && a.q.h < 2.4 && b.q.h < 2.4 && Math.abs(mid(a.x) - mid(b.x)) < 1.3;
  const big = (i) => (flatOut(i) && i.z[1] - i.z[0] > 5 && i.x[1] - i.x[0] > 4) || i.x[1] - i.x[0] > 6;
  for (let i = 0; i < loose.length; i++) for (let j = i + 1; j < loose.length && loose[j].z[0] < loose[i].z[1] + 1.3; j++) if (!big(loose[i]) && !big(loose[j]) && (touch(loose[i], loose[j]) || mates(loose[i], loose[j]))) up.set(top(loose[j]), top(loose[i]));
  const firstOf = new Map();
  for (const i of loose) { const list = wholeOf.get(i.q); if (!list) continue; if (firstOf.has(list)) up.set(top(i), top(firstOf.get(list))); else firstOf.set(list, i); }
  const groups = new Map();
  for (const i of loose) { const t = top(i); groups.set(t, [...(groups.get(t) ?? []), i]); }
  const zone = (x) => { const s = x[0] + x[1] > 0 ? 'R' : 'L', out = Math.max(Math.abs(x[0]), Math.abs(x[1])); return sides[s] && out > sides[s].X - 2 && x[0] * x[1] >= 0 ? s : 'road'; };
  // What is far off to the side, such as the other bank of a river or a garden across the road, is a view and stays as it is.
  // A courtyard where you can walk does move, with all that is in it.
  const limit = (s) => Math.max(sides[s > 0 ? 'R' : 'L'] ? 30 : 11.5, ...areas.filter((a) => Math.min(a[0] * s, a[1] * s) > 3).map((a) => Math.max(a[0] * s, a[1] * s) + 10));
  const edge = [limit(-1), limit(1)], away = (x) => x[0] * x[1] > 0 && Math.min(Math.abs(x[0]), Math.abs(x[1])) > edge[x[0] > 0 ? 1 : 0];
  const by = (g) => { const x = range(g.flatMap((i) => i.x)), z = range(g.flatMap((i) => i.z)); return away(x) ? 0 : moves[zone(x)](mid(z)); };
  // Where the kerb is full, houses alone do not help: what stands there with a clue is spread evenly over the longer walk.
  const from = START.z + 2, shift = main(START.z), total = main(end - 0.1) - shift, even = (z) => shift + (total * (z - from)) / (end - from);
  const kerb = (g) => { const z = mid(range(g.flatMap((i) => i.z))); return g.some((i) => i.clue && !wide.has(i.clue)) && zone(range(g.flatMap((i) => i.x))) === 'road' && z > from && z < end; };
  const jobs = [];
  for (const g of groups.values()) {
    const z = range(g.flatMap((i) => i.z));
    if (g.some(pole)) continue;
    if (z[1] - z[0] > 26) for (const p of Map.groupBy(g, (i) => wholeOf.get(i.q) ?? i).values()) { const at = Math.min(...p.flatMap((i) => i.z)); jobs.push([p, quads.whole?.includes(wholeOf.get(p[0].q)) && at > from && at < end ? even(at) : by(p)]); }
    else jobs.push([g, kerb(g) ? even(mid(z)) : by(g)]);
  }
  for (const i of items) if (front(i) && !stays(i)) jobs.push([[i], by([i])]);

  for (const s of [-1, 1]) {
    let at = -Infinity, name;
    const line = jobs.filter(([g]) => kerb(g) && g.some((i) => i.clue) && mid(range(g.flatMap((i) => i.x))) * s > 0).map((job) => ({ job, z: range(job[0].flatMap((i) => i.z)), clue: job[0].find((i) => i.clue).clue })).sort((a, b) => a.z[0] - b.z[0]);
    for (const { job, z, clue } of line) {
      const gap = clue === name ? 0.5 : 4;
      if (z[0] + job[1] < at + gap) job[1] = Math.min(at + gap - z[0], job[1] + 6);
      at = Math.max(at, z[1] + job[1]); name = clue;
    }
  }

  // A thing that lands in another one steps aside.
  const moved = (b, d) => [b.q[0], b.q[1], b.q[2] + d, b.q[3] + d], hit = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.05 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0.05;
  // Something large without a box of its own, such as a house in a garden, counts as one block.
  const block = (g) => { const [x, y, z] = ['x', 'y', 'z'].map((k) => range(g.flatMap((i) => i[k]))); return g.every((i) => i.q.p) && y[1] - y[0] > 2.5 && x[1] - x[0] > 1 && z[1] - z[0] > 1 && !g.some(big) && zone(x) === 'road' && !away(x) ? [{ q: [...x, ...z] }] : []; };
  const boxesOf = new Map(jobs.map(([g]) => { const own = g.filter((i) => i.box); return [g, own.length ? own : block(g)]; }));
  const inJob = new Set(jobs.flatMap(([g]) => g)), standing = items.filter((i) => i.box && !inJob.has(i)).map((i) => ({ i, at: i.q }));
  for (const job of jobs.filter(([g]) => boxesOf.get(g).length).sort((a, b) => b[0].length - a[0].length)) {
    const boxes = boxesOf.get(job[0]), clear = (d) => boxes.every((b) => standing.every((s) => !hit(moved(b, job[1] + d), s.at) || hit(b.q, s.i.q)));
    const step = Array.from({ length: 49 }, (_, k) => Math.ceil(k / 2) * (k % 2 ? 0.5 : -0.5)).find(clear) ?? 0;
    job[1] += step;
    for (const b of boxes) standing.push({ i: b, at: moved(b, job[1]) });
  }
  const last = main(end - 0.1);
  for (const [g, d] of jobs) if (d) for (const { q, box } of g) { if (box) { q[2] += d; q[3] += d; } else if (q.p) q.p = q.p.map(([x, y, z]) => [x, y, z + d]); else q.z += d; }
  for (const r of world.rows ?? []) { const s = sides[r.side]; if (s && Math.abs(r.x - s.X) < 1) r.z += moves[r.side](r.z + r.w / 2); }
  for (const a of areas) { if (over(mid(a), mid([a[2], a[3]]))) continue; const small = a[3] - a[2] < 12, d = main(mid([a[2], a[3]])); a[3] += small ? d : a[3] === end ? last : main(a[3] - 0.1); a[2] += small ? d : main(a[2]); }
  for (const p of pigeons) { const d = main(p.home[1]); p.home = [p.home[0], p.home[1] + d, p.home[2]]; p.s.z += d; }
  START.z += main(START.z);
  return world;
}
