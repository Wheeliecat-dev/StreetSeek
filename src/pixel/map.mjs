// The guessing map of Pixel Cities: a pixel world, drawn here from the borders the game already has. No map service.
// Everything is made of blocks of 2 screen pixels. Cities, rivers and lakes come from build-map.mjs.
import L from 'leaflet';
import { COLORS } from '../lib/leaflet.ts';
import { wrapLng } from '../lib/geo.ts';
import { INK, Surf, THIN, rgb, rnd, textWidth } from './gfx.mjs';

const TILE = 256, N = TILE / 2, PAD = 3; // blocks in a tile, and extra blocks on every side for the edges
const GRID = 32768, TOWN = 255; // squares around the world for the ground of a city; the mark of a city in the sea
const SEA = '#4a86c4', WAVE = '#6ba3d8', SHALLOW = '#79b7e0', SHORE = '#f2dfa8', BORDER = '#4c6b4f', SNOW = '#f1f5fa';
const GREEN = ['#79b765', '#8bc470', '#6cab62', '#98ca7c', '#81b86f'], SAND = ['#e6cc8d', '#dcbf7c', '#eed79d'];
const DRY = new Set('DZ LY EG EH MR ML NE TD SD SA YE OM AE QA KW BH IQ JO IR AF PK TM UZ KZ MN NA BW DJ ER SO AU IL PS SY TN'.split(' ')), ICE = new Set(['AQ', 'GL', 'SJ']);

const ROOFS = ['#cdc4cc', '#bcb1be', '#d9a48a', '#cdc4cc', '#a89db0', '#e2d8d6'], RIVER = '#5596d2';
const PEAKS = '46.3,9 46.6,11.5 45,6.8 42.7,0.5 47.5,25 43,44 60,59.5 65,60 31.5,-6 28.3,84 30.5,79 35.5,76 32,90 33,97 42,78 49,88 -13.5,-72.5 -23,-67.5 -33,-70 -41,-71.5 4,-75.5 50.5,-116 44.5,-110 39.5,-106 61.5,-150 -3.2,37.2 9,39 -29.4,29.4 36.3,138 -44,169.5 -36.5,148 62,8.5 -5,138 60,140'.split(' ');
const SHIPS = '45,-35 5,-25 -30,-15 -20,75 25,-150 -35,-120 40,170 57,2.5'.split(' '), WHALES = '60,-32 -48,20 -45,-140 50,-160 -8,70 -58,90'.split(' ');
const ART = {
  peak: [['...a....', '..aab...', '..acbb..', '.accbbb.', 'cccccbbb'], { a: '#ffffff', b: '#7d7686', c: '#a59db0' }],
  ship: [['...a..', '..aab.', '.aaabb', '...c..', 'cccccc', '.cccc.'], { a: '#ffffff', b: '#e4e0ee', c: '#8a5a34' }],
  whale: [['.....a..', 'b...a.a.', 'bb.bbbb.', '.bbbbbbb', '..bbbbb.'], { a: '#e6f4fb', b: '#2f5f95' }],
};

/** Twice as many pixels, with rounder corners. */
const finer = ([rows, colours]) => { const at = (x, y) => rows[y]?.[x] ?? '.', out = []; rows.forEach((row, y) => { let a = '', b = ''; [...row].forEach((p, x) => { const u = at(x, y - 1), r = at(x + 1, y), l = at(x - 1, y), d = at(x, y + 1); a += (l === u && l !== d && u !== r ? u : p) + (u === r && u !== l && r !== d ? r : p); b += (d === l && d !== r && l !== u ? l : p) + (r === d && r !== u && d !== l ? d : p); }); out.push(a, b); }); return [out, colours]; };
for (const k in ART) ART[k] = finer(ART[k]);

/** Place on the world square, both ways from 0 to 1. */
const project = (lng, lat) => { const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180); return [lng / 360 + 0.5, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)]; };
const at = (pair) => { const [lat, lng] = pair.split(',').map(Number); return project(lng, lat); };
const PLAIN = { Ø: 'O', Đ: 'D', Æ: 'AE', ß: 'SS', ı: 'I', Ł: 'L', Ə: 'A', Þ: 'TH', '-': ' ', '’': "'", '‘': "'" };
const capitals = (name) => [...name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')].map((ch) => PLAIN[ch] ?? PLAIN[ch.toUpperCase()] ?? ch.toUpperCase()).join('').split('').filter((ch) => THIN.g[ch]).join('');

/** The first zoom that shows a city. */
const firstZoom = ({ p, cap }) => (p > 7e6 ? 3 : p > 2e6 || (cap && p > 3e5) ? 4 : p > 5e5 || (cap && p > 2e4) ? 5 : p > 2e5 || cap ? 6 : 7);
/** Fills a shape, block by block: rings of places on the world square, for a window of W blocks. */
function fill(rings, size, X0, Y0, W, set) {
  const rows = Array.from({ length: W }, () => []);
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    let [ax, ay] = ring[j], [bx, by] = ring[i]; ax = ax * size - X0; ay = ay * size - Y0; bx = bx * size - X0; by = by * size - Y0;
    if (ay === by) continue; if (ay > by) [ax, ay, bx, by] = [bx, by, ax, ay];
    for (let y = Math.max(0, Math.ceil(ay - 0.5)); y < W && y + 0.5 < by; y++) rows[y].push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
  }
  rows.forEach((xs, y) => { xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x < Math.min(W, Math.ceil(xs[k + 1] - 0.5)); x++) set(y * W + x); });
}
/** The blocks of a city in that window. */
function ground(c, z, X0, Y0, W, set) {
  const f = GRID / (N * 2 ** z), [ox, oy] = c.o;
  if ((ox + c.w) / f < X0 || ox / f > X0 + W || (oy + c.h) / f < Y0 || oy / f > Y0 + W) return;
  for (let i = 0; i < c.r.length; i += 3) {
    const y = Math.floor((oy + c.r[i]) / f) - Y0; if (y < 0 || y >= W) continue;
    const from = Math.floor((ox + c.r[i + 1]) / f) - X0, to = Math.floor((ox + c.r[i + 1] + c.r[i + 2] - 1) / f) - X0; for (let x = Math.max(0, from); x <= Math.min(W - 1, to); x++) set(y * W + x);
  }
}
const boxOf = (points) => { const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
const pairs = (flat) => { let x = 0, y = 0; return Array.from({ length: flat.length / 2 }, (_, i) => project((x += flat[i * 2]) / 100, (y += flat[i * 2 + 1]) / 100)); };

async function loadMap() {
  // Written out in full, so that Vite finds the files.
  const [cities, water, borders] = await Promise.all([new URL('./cities.json', import.meta.url), new URL('./water.json', import.meta.url), new URL('./borders.json', import.meta.url)].map(async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`The map needs ${u}: run build-map.mjs`); return r.json(); }));
  for (const c of cities) { c.w = 0; for (let i = 0; i < c.r.length; i += 3) c.w = Math.max(c.w, c.r[i + 1] + c.r[i + 2]); c.h = c.r.at(-3) + 1; c.spot = project(c.at[1], c.at[0]); c.from = firstZoom(c); c.label = capitals(c.n); }
  return { cities, borders, rivers: water.rivers.map(({ z, l }) => { const line = pairs(l); return { z, line, box: boxOf(line) }; }), lakes: water.lakes.map(({ z, r }) => { const rings = r.map(pairs); return { z, rings, box: boxOf(rings[0]) }; }) };
}

function painter(countries, { cities, borders, rivers, lakes }) {
  const land = [...countries.values(), { code: 'XX', name: '' }].map((c, i) => {
    const fine = (borders[c.code] ?? []).map((r) => { const rings = r.map(pairs); return { rings, box: boxOf(rings[0]) }; });
    const shapes = !c.geometry ? fine : (c.geometry.type === 'Polygon' ? [c.geometry.coordinates] : c.geometry.coordinates).map((rings) => {
      const r = rings.map((ring) => ring.map(([lng, lat]) => project(lng, lat))), xs = r[0].map((p) => p[0]), ys = r[0].map((p) => p[1]);
      return { rings: r, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
    });
    const big = shapes.reduce((a, b) => ((b.box[2] - b.box[0]) * (b.box[3] - b.box[1]) > (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]) ? b : a));
    let area = 0, cx = 0, cy = 0; const o = big.rings[0]; o.forEach(([x, y], k) => { const [X, Y] = o[(k + 1) % o.length], d = x * Y - X * y; area += d; cx += (x + X) * d; cy += (y + Y) * d; });
    const palette = DRY.has(c.code) ? SAND : GREEN;
    return { id: i + 1, shapes, fine: fine.length ? fine : shapes, colour: ICE.has(c.code) ? SNOW : palette[Math.floor(rnd(i * 3 + 1) * palette.length)], dry: DRY.has(c.code), ice: ICE.has(c.code), name: capitals(c.name), middle: area ? [cx / (3 * area), cy / (3 * area)] : big.rings[0][0], wide: big.box[2] - big.box[0], tall: big.box[3] - big.box[1], size: Math.abs(area) };
  });

  /** All names for one zoom, biggest first. They never cover each other, and are the same for every tile. */
  const names = new Map();
  function namesAt(z) {
    if (names.has(z)) return names.get(z);
    const S = N * 2 ** z, labels = [], shown = [], taken = [], hits = (b, own) => taken.some((t) => (!own || t.own !== own) && b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
    const add = (l) => { const b = [l.x - 2, l.y - 2, l.x + l.w + 2, l.y + 9]; if (hits(b, l.city)) return false; taken.push(b); labels.push(l); return true; };
    const nations = () => { if (z > 1 && z < 7) for (const c of [...land].sort((a, b) => b.size - a.size)) { const w = textWidth(THIN, c.name); if (c.wide * S > w * 0.8 || (z > 5 && c.wide * S > 14)) [0, -9, 9, -18, 18, -30, 30].some((d) => (Math.abs(d) < 10 || c.tall * S > Math.abs(d) * 3) && add({ text: c.name, x: Math.round(c.middle[0] * S - w / 2), y: Math.round(c.middle[1] * S - 3) + d, w, country: true })); } };
    if (z > 6) for (const own of cities) if (own.from <= z) { const X = Math.floor(own.spot[0] * S), Y = Math.floor(own.spot[1] * S); taken.push(Object.assign([X - 3, Y - 3, X + 4, Y + 4], { own })); }
    if (z < 5) nations();
    // Capitals first, then the biggest. A city without room for its name waits for a closer zoom; at the last two zooms all dots show.
    for (const city of [...cities].sort((a, b) => (b.cap ?? 0) - (a.cap ?? 0) || b.p - a.p)) {
      if (city.from > z) continue; const X = Math.floor(city.spot[0] * S), Y = Math.floor(city.spot[1] * S), w = textWidth(THIN, city.label), dot = [X - 3, Y - 3, X + 4, Y + 4]; if (z < 7 && hits(dot)) continue;
      const named = [[X + 6, Y - 3], [X - 6 - w, Y - 3], [X - (w >> 1), Y - 13], [X - (w >> 1), Y + 7]].some(([x, y]) => add({ text: city.label, x, y, w, city }));
      if (named || z > 6) { if (z < 7) taken.push(dot); shown.push({ city, X, Y }); }
    }
    if (z > 4) nations();
    const all = { labels, shown }; names.set(z, all); return all;
  }

  /** The city at a place on the world square: by its name, its ground or its dot. */
  function cityAt([px, py], z) {
    const S = N * 2 ** z, x = px * S, y = py * S, { labels, shown } = namesAt(z);
    const name = labels.find((l) => l.city && x >= l.x - 1 && x <= l.x + l.w + 1 && y >= l.y - 1 && y <= l.y + 8); if (name) return name.city;
    const on = z > 4 && shown.find((t) => inside(t.city, px, py)); if (on) return on.city;
    let best = null, low = 11; for (const t of shown) { const d = Math.hypot(t.X + 0.5 - x, t.Y + 0.5 - y); if (d < low) { low = d; best = t.city; } } return best;
  }

  function paint(canvas, { x: tx, y: ty, z }) {
    const n = 2 ** z, col = ((tx % n) + n) % n, size = N * n, W = N + PAD * 2, id = new Uint8Array(W * W), river = new Uint8Array(W * W), town = new Uint8Array(W * W), X0 = col * N - PAD, Y0 = ty * N - PAD;
    const away = (b) => b[2] * size < X0 || b[0] * size > X0 + W || b[3] * size < Y0 || b[1] * size > Y0 + W;
    for (const c of land) for (const { rings, box } of z > 4 ? c.fine : c.shapes) {
      if (away(box)) continue;
      if ((box[2] - box[0]) * size < 1.5 && (box[3] - box[1]) * size < 1.5) { if (z > 3) { const x = Math.floor(((box[0] + box[2]) / 2) * size) - X0, y = Math.floor(((box[1] + box[3]) / 2) * size) - Y0; if (x >= 0 && x < W && y >= 0 && y < W && !id[y * W + x]) id[y * W + x] = c.id; } continue; }
      fill(rings, size, X0, Y0, W, (i) => { id[i] = c.id; });
    }
    // Nothing lies past the edge of the world, so repeat the last column: no coast at 180 degrees.
    for (let y = 0; y < W; y++) for (let x = 0; x < PAD; x++) { if (!col) id[y * W + x] = id[y * W + PAD]; if (col === n - 1) id[y * W + W - 1 - x] = id[y * W + W - 1 - PAD]; }
    const lake = new Uint8Array(W * W);
    for (const l of lakes) if (l.z <= z + 1 && !away(l.box) && (l.box[2] - l.box[0]) * size > 2) fill(l.rings, size, X0, Y0, W, (i) => { lake[i] = 1; id[i] = 0; });
    if (z > 4) for (const { city } of namesAt(z).shown) ground(city, z, X0, Y0, W, (i) => { if (lake[i]) return; town[i] = 1; id[i] ||= TOWN; });
    if (z > 2) for (const r of rivers) {
      if (r.z > z || away(r.box)) continue; const wide = z > 6 && r.z < 5;
      for (let i = 1; i < r.line.length; i++) {
        const ax = r.line[i - 1][0] * size - X0, ay = r.line[i - 1][1] * size - Y0, dx = r.line[i][0] * size - X0 - ax, dy = r.line[i][1] * size - Y0 - ay; if (Math.max(ax, ax + dx) < 0 || Math.min(ax, ax + dx) > W || Math.max(ay, ay + dy) < 0 || Math.min(ay, ay + dy) > W) continue;
        const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))) || 1; for (let k = 0; k <= steps; k++) { const x = Math.floor(ax + (dx * k) / steps), y = Math.floor(ay + (dy * k) / steps); for (const [i2, j2] of wide ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0]]) if (x + i2 >= 0 && x + i2 < W && y + j2 >= 0 && y + j2 < W) river[(y + j2) * W + x + i2] = 1; }
      }
    }
    const s = new Surf(N, N), block = (x, y, c) => s.rect(x, y, 1, 1, c), get = (x, y) => id[(y + PAD) * W + x + PAD];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const me = get(x, y), gx = col * N + x, gy = ty * N + y, r = rnd((gx >> 1) * 0.731 + ((gy + ((gx >> 1) & 1)) >> 1) * 17.13 + z), here = (y + PAD) * W + x + PAD, around = [get(x - 1, y), get(x + 1, y), get(x, y - 1), get(x, y + 1)];
      if (!me) {
        const near = around.some(Boolean) || get(x - 1, y - 1) || get(x + 1, y + 1) || get(x + 1, y - 1) || get(x - 1, y + 1) || get(x - 2, y) || get(x + 2, y) || get(x, y - 2) || get(x, y + 2), wave = rnd(Math.floor(gx / 5) * 3.17 + gy * 7.7 + z) > 0.985;
        block(x, y, near ? SHALLOW : wave ? WAVE : SEA); continue;
      }
      if (river[here]) { block(x, y, RIVER); continue; }
      if (town[here]) { block(x, y, ROOFS[Math.floor(rnd(gx * 1.37 + gy * 9.71) * ROOFS.length)]); continue; }
      const c = land[me - 1], lat = 1 - (gy / size) * 2; let colour = c.colour;
      if (!c.ice && lat > 0.55 + r * 0.12) colour = SNOW; // the far north, with a soft edge
      else if (r > 0.94) colour = c.ice ? '#dbe6f1' : c.dry ? '#cfae69' : '#5c9a55'; else if (r < 0.04) colour = c.ice ? '#ffffff' : c.dry ? '#f6e4b4' : '#a8d68a';
      if (z > 1 && around.includes(0)) colour = c.ice ? '#cfdce9' : SHORE;
      if (z > 1 && ([around[1], around[3]].some((o) => o && o !== me && o !== TOWN))) colour = BORDER;
      block(x, y, colour);
    }
    const stamp = ([rows, colours], [px, py]) => { const x = Math.floor(px * size) - col * N - 7, y = Math.floor(py * size) - ty * N - 6; if (x < -16 || y < -12 || x > N || y > N) return; rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') block(x + i, y + j, colours[ch]); })); };
    if (z > 1) { PEAKS.forEach((p) => stamp(ART.peak, at(p))); if (z < 6) { SHIPS.forEach((p) => stamp(ART.ship, at(p))); WHALES.forEach((p) => stamp(ART.whale, at(p))); } }
    canvas.width = canvas.height = N; canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(s.d.buffer), N, N), 0, 0);
  }

  /** The dots and names, on their own, so that they stay readable on top of a marked city. The world goes round, so a name at the edge also shows on the other side. */
  function write(canvas, { x: tx, y: ty, z }) {
    const n = 2 ** z, col = ((tx % n) + n) % n, s = new Surf(N, N), { labels, shown } = namesAt(z), turns = [-1, 0, 1].map((t) => (t * n - col) * N), down = ty * N;
    for (const t of shown) for (const by of turns) { const X = t.X + by, Y = t.Y - down; if (X < -3 || X > N + 3 || Y < -3 || Y > N + 3) continue; s.rect(X - 2, Y - 2, 5, 5, INK); s.rect(X - 1, Y - 1, 3, 3, t.city.cap ? '#ffc145' : '#ffffff'); }
    for (const l of labels) for (const by of turns) {
      const x = l.x + by, y = l.y - down; if (x > N + 2 || x + l.w < -2 || y > N + 2 || y < -10) continue;
      const [ink, edge] = l.country ? ['#2b1853', '#ffffff'] : [INK, '#fff7e0'];
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) s.text(THIN, l.text, x + dx, y + dy, edge); s.text(THIN, l.text, x, y, ink);
    }
    canvas.width = canvas.height = N; canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(s.d.buffer), N, N), 0, 0);
  }

  /** Lights up the ground of the marked cities, with a bright edge. A city that is still tiny gets a ring around its dot. */
  function light(canvas, { x: tx, y: ty, z }, marks) {
    canvas.width = canvas.height = N; const n = 2 ** z, col = ((tx % n) + n) % n, W = N + PAD * 2, X0 = col * N - PAD, Y0 = ty * N - PAD, f = GRID / (N * n), g = canvas.getContext('2d');
    for (const { city, colour } of marks) {
      const on = new Uint8Array(W * W); let any = false; const set = (i) => { on[i] = 1; any = true; };
      if (Math.max(city.w, city.h) / f < 11) { const X = Math.floor(city.spot[0] * N * n) - X0, Y = Math.floor(city.spot[1] * N * n) - Y0; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (x * x + y * y < 40 && X + x >= 0 && X + x < W && Y + y >= 0 && Y + y < W) set((Y + y) * W + X + x); } else ground(city, z, X0, Y0, W, set);
      if (!any) continue;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = (y + PAD) * W + x + PAD, near = [1, -1, W, -W];
        g.fillStyle = on[i] ? (near.every((d) => on[i + d]) ? `rgba(${rgb(colour)},.42)` : colour) : near.some((d) => on[i + d]) ? INK : 'transparent'; if (g.fillStyle !== 'rgba(0, 0, 0, 0)') g.fillRect(x, y, 1, 1);
      }
    }
  }
  return { paint, light, write, cityAt };
}
/** Is this place of the world square on the ground of the city? */
function inside(c, px, py) { const x = Math.floor(px * GRID) - c.o[0], y = Math.floor(py * GRID) - c.o[1]; if (x < 0 || y < 0 || x >= c.w || y >= c.h) return false; for (let i = 0; i < c.r.length; i += 3) if (c.r[i] === y && x >= c.r[i + 1] && x < c.r[i + 1] + c.r[i + 2]) return true; return false; }

const cache = new WeakMap();
/** Loads and prepares the world once, however many maps use it. */
export function loadWorld(countries) { if (!cache.has(countries)) { const p = loadMap().then((w) => ({ ...w, ...painter(countries, w) })); p.catch(() => cache.delete(countries)); cache.set(countries, p); } return cache.get(countries); }

/** The city that a street belongs to. */
export function cityOf(world, { lat, lng }) { const [x, y] = project(lng, lat), far = (c) => Math.hypot(c.spot[0] - x, c.spot[1] - y); return world.cities.find((c) => inside(c, x, y)) ?? world.cities.reduce((a, b) => (far(a) <= far(b) ? a : b)); }

/**
 * A map in a box, for guessing or for results. countries is the Map from loadGameData. Options: pick(city) runs for every click, with null
 * where there is no city; view is { center, zoom }. Call remove() when the box goes away.
 */
export async function pixelMap(container, countries, { pick, view = { center: [25, 0], zoom: container.clientWidth > 700 ? 2 : 1 } } = {}) {
  const world = await loadWorld(countries), { paint, light, write, cityAt } = world, map = L.map(container, { ...view, minZoom: 1, maxZoom: 8, worldCopyJump: true, maxBounds: [[-86, -Infinity], [86, Infinity]] });
  let marks = [];
  const layer = (draw, zIndex) => new (L.GridLayer.extend({ createTile(coords) { const c = document.createElement('canvas'); c.className = 'pixels'; draw(c, coords); return c; } }))({ tileSize: TILE, maxZoom: 8, zIndex }).addTo(map);
  layer(paint, 1); const lights = layer((c, coords) => light(c, coords, marks), 2), pins = L.layerGroup().addTo(map);
  layer(write, 3);
  if (pick) { const under = ({ latlng }) => cityAt(project(wrapLng(latlng.lng), latlng.lat), map.getZoom()); map.on('click', (e) => pick(under(e))); map.on('mousemove', (e) => { container.style.cursor = under(e) ? 'pointer' : ''; }); }
  map.attributionControl.setPrefix(false).addAttribution('Map data: Natural Earth');
  const watch = new ResizeObserver(() => map.invalidateSize({ animate: false })); watch.observe(container);
  const mark = (list) => { marks = list; lights.redraw(); };
  return {
    map, mark,
    /** Lights up the city that is chosen now, or nothing. */
    choose: (city) => mark(city ? [{ city, colour: GUESS }] : []),
    /** Shows one or more rounds, each { guess, answer } with cities; guess may be null. */
    results(rounds) {
      pins.clearLayers(); pick = null; map.off('click mousemove'); container.style.cursor = ''; map.invalidateSize({ animate: false }); const all = L.latLngBounds([]);
      for (const { guess, answer } of rounds) {
        if (!guess || guess === answer) { all.extend(boundsOf(answer)); if (rounds.length > 1 || !guess) pin(answer.at, 'actual').addTo(pins); continue; }
        const from = [guess.at[0], guess.at[1] + Math.round((answer.at[1] - guess.at[1]) / 360) * 360]; // the short way around the world
        const line = L.polyline([from, answer.at], { color: COLORS.line, weight: 4, lineCap: 'butt', dashArray: '4 8', className: 'guess-line', interactive: false }).addTo(pins); pin(from, 'guess').addTo(pins); pin(answer.at, 'actual').addTo(pins); all.extend(line.getBounds());
      }
      mark([...rounds.filter((r) => r.guess && r.guess !== r.answer).map((r) => ({ city: r.guess, colour: GUESS })), ...rounds.map((r) => ({ city: r.answer, colour: ANSWER }))]);
      if (all.isValid()) map.fitBounds(all, { padding: [50, 50], animate: false });
    },
    remove() { watch.disconnect(); map.remove(); },
  };
}
const GUESS = '#b99dff', ANSWER = '#ffc145';
/** The corners of the ground of a city. */
function boundsOf(c) { const to = (x, y) => [(Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / GRID))) * 180) / Math.PI, (x / GRID) * 360 - 180]; return L.latLngBounds(to(c.o[0], c.o[1]), to(c.o[0] + c.w, c.o[1] + c.h)); }

const PIN = ['...ooooo...', '..oaaaaao..', '.oabaaaaao.', 'oabaoooaaao', 'oaaoooooaao', 'oaaoooooaao', 'oaaaoooaaco', '.oaaaaaaco.', '..oaaaaco..', '...oaaco...', '....oao....', '.....o.....'];
/** Its point is on the place itself. */
export function pin(position, kind) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), colour = { o: '#180b34', b: '#ffffff', ...(kind === 'guess' ? { a: '#b99dff', c: '#8a68dd' } : { a: '#ffc145', c: '#d9902c' }) }; c.width = 11; c.height = 12;
  PIN.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = `rgb(${rgb(colour[ch])})`; g.fillRect(x, y, 1, 1); } }));
  return L.marker(position, { icon: L.icon({ iconUrl: c.toDataURL(), iconSize: [44, 48], iconAnchor: [22, 46], className: 'pin' }), alt: kind === 'guess' ? 'Your guess' : 'The right city', interactive: false });
}
