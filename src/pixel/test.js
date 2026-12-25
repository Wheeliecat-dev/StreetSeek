// In the browser, on the dev server, while a city is open: finds a spot for every clue and taps it. Returns the
// clues that cannot be found. Use: await (await import('/src/pixel/test.js')).run()
export function run() {
  const { me, look, tap, found, free, world: { CLUES, quads, sprites, SKY, areas, groundAt } } = window.lab;
  const spots = areas.flatMap(([a, b, c, d]) => { const out = []; for (let x = a + 0.3; x < b; x += 1.1) for (let z = c + 0.3; z < d; z += 1.1) if (free(x, z)) out.push([x, z]); return out; });
  for (const c of CLUES) {
    const at = [...quads.filter((q) => q.clue === c.id).flatMap((q) => [[0.5, 0.5], [0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7], [0.5, 0.15], [0.5, 0.85]].map(([u, v]) => [0, 1, 2].map((k) => (q.p[0][k] * (1 - u) + q.p[1][k] * u) * (1 - v) + (q.p[3][k] * (1 - u) + q.p[2][k] * u) * v))), ...sprites.filter((s) => s.clue === c.id).flatMap((s) => [0, -0.3, 0.3, -0.15, 0.15].flatMap((u) => [0.5, 0.2, 0.7, 0.85, 0.95].map((k) => [s.x + s.w * u, s.y + s.h * k, s.z])))];
    const tries = at.flatMap((p) => spots.map(([x, z]) => ({ x, z, p, far: Math.hypot(p[0] - x, p[2] - z) }))).filter((t) => t.far < c.reach * 0.9 && t.far > 0.8).sort((a, b) => a.far - b.far).filter((_, i, l) => i % Math.ceil(l.length / 12000) === 0);
    if (SKY.clue.id === c.id) for (const u of [0.5, 0.25, 0.75]) for (const v of [0.5, 0.3, 0.7, 0.9]) for (const [x, z] of spots) tries.push({ x, z, sky: [u, v] });
    for (const t of tries) {
      const y = groundAt(t.x, t.z) + 1.65, mid = ([a, b], n) => (a + (b - a) * n) * Math.PI / 180;
      Object.assign(me, { x: t.x, y, z: t.z, to: null, zoom: 1, wantZoom: 1, yaw: t.sky ? mid(SKY.clue.az, t.sky[0]) : Math.atan2(t.p[0] - t.x, t.p[2] - t.z), pitch: t.sky ? mid(SKY.clue.el, t.sky[1]) : Math.max(-1.1, Math.min(1.1, Math.atan2(t.p[1] - y, t.far))) });
      if (look(0, 0)?.clue !== c.id) continue;
      tap(innerWidth / 2, innerHeight / 2); if (found.has(c.id)) break;
    }
  }
  return { clues: CLUES.length, missing: CLUES.map((c) => c.id).filter((i) => !found.has(i)) };
}
