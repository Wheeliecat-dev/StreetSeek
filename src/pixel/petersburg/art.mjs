// All pictures of the St Petersburg canal, drawn in code. Sizes are in metres.
import { make } from '../cars.mjs';
import { BOLD, INK, THIN, clamp, rnd } from '../gfx.mjs';
import { plain, texture } from '../common.mjs';
import { car, pane } from '../parts.mjs';
export * from '../parts.mjs';

const PPM = 22, px = 1 / PPM, WHITE = '#fbf4e8';
const FLOORS = [3.7, 3.5, 3.3, 3]; // above the ground floor
export const GROUND = 4.2;
export const heightOf = (floors) => GROUND + FLOORS.slice(0, floors - 1).reduce((a, b) => a + b, 0) + 1.3;

/** Cuts a gate with a round top out of a wall, so that you can walk through. */
function cut(s, h, [x, w, top]) { for (let Y = s.Y(h - top); Y < s.h; Y++) for (let X = s.X(x); X < s.X(x + w); X++) { const dx = (X + 0.5) / s.s - x - w / 2, dy = h - top + w / 2 - (Y + 0.5) / s.s; if (dy < 0 || Math.hypot(dx, dy) < w / 2) s.d[(Y * s.w + X) * 4 + 3] = 0; } }
/** A plastered front of the 19th century: rough ground floor, white window frames, heavy cornice. */
export function front(w, { wall, low, floors, seed, skip = [], hole }) {
  const h = heightOf(floors), n = Math.round(w / 3), b = w / n;
  return texture(w, h, PPM, (s) => {
    s.rect(0, 0, w, h, wall); for (let i = 0; i < w * h * 0.3; i++) s.rect(rnd(i + seed) * w, rnd(i + seed + 400) * h, px * 2, px, low);
    for (const i of [0, Math.floor(n / 2) - 1, Math.floor(n / 2) + 1, n]) { const x = clamp(i * b - 0.22, 0.05, w - 0.5); s.rect(x, 1.2, 0.44, h - GROUND - 1.2, WHITE); s.rect(x + 0.36, 1.2, 0.08, h - GROUND - 1.2, '#d9cdbf'); s.rect(x - 0.1, 1.2, 0.64, 0.4, WHITE); s.rect(x - 0.1, 1.6, 0.64, px, '#d9cdbf'); }
    let y = h - GROUND;
    for (let f = 0; f < floors - 1; f++) { y -= FLOORS[f]; for (let i = 0; i < n; i++) {
      const x = i * b + (b - 1.2) / 2, wh = f === 0 ? 2.1 : f === 1 ? 1.9 : 1.5, t = y + (f === 0 ? 0.95 : 0.8), r = rnd(i * 3 + f * 5 + seed);
      s.rect(x - 0.2, t - 0.2, 1.6, wh + 0.35, WHITE); s.rect(x - 0.3, t + wh + 0.1, 1.8, 0.12, WHITE); s.rect(x - 0.3, t + wh + 0.22, 1.8, px, low);
      if (f === 0) { if (i % 2) s.poly([[x - 0.35, t - 0.25], [x + 1.55, t - 0.25], [x + 0.6, t - 0.78]], WHITE); else { s.rect(x - 0.35, t - 0.42, 1.9, 0.17, WHITE); s.rect(x - 0.35, t - 0.25, 1.9, px, low); } } else if (f === 1) s.rect(x + 0.42, t - 0.34, 0.36, 0.3, WHITE);
      pane(s, x, t, 1.2, wh, 2, r < 0.3 ? '#8a5a40' : '#ffffff', r > 0.9 ? 0.99 : r > 0.55 ? 0.7 : 0); s.rect(x, t + wh * 0.32, 1.2, px * 2, r < 0.3 ? '#8a5a40' : '#ffffff');
    } }
    s.rect(0, 0, w, 0.55, WHITE); s.rect(0, 0.55, w, 0.12, '#cbbdb0'); for (let x = 0.1; x < w; x += 0.42) s.rect(x, 0.67, 0.2, 0.22, WHITE); s.rect(0, 1.05, w, px * 2, WHITE);
    s.rect(0, h - GROUND, w, 0.3, WHITE); s.rect(0, h - GROUND + 0.3, w, px, low);
    for (let r = 0; r < 6; r++) { const Y = h - GROUND + 0.7 + r * 0.5; s.rect(0, Y, w, px, low); for (let x = (r % 2) * 0.6; x < w; x += 1.2) s.rect(x, Y, px, 0.5, low); }
    for (let i = 0; i < n; i++) { const x = i * b + (b - 1.2) / 2; if (skip.some(([p, q]) => x + 1.4 > p && x - 0.2 < q)) continue; pane(s, x, h - 3.1, 1.2, 1.7, 2, '#8a5a40', rnd(i + seed) > 0.6 ? 0.7 : 0); }
    s.rect(0, h - 0.7, w, 0.7, '#9b8f92'); s.rect(0, h - 0.7, w, px, '#bdb1b2');
    if (hole) { const [x, W, t] = hole; s.ell(x + W / 2, h - t + W / 2, W / 2 + 0.25, W / 2 + 0.25, WHITE); s.rect(x - 0.25, h - t + W / 2, W + 0.5, t - W / 2, WHITE); cut(s, h, hole); }
  });
}
/** A wall in the yard: no ornament, old yellow paint. */
export const yardWall = (w, h, { seed, hole, skip = [] }) => texture(w, h, PPM, (s) => {
  s.rect(0, 0, w, h, '#e6c27c'); for (let i = 0; i < w * h * 0.7; i++) s.rect(rnd(i + seed) * w, rnd(i + seed + 400) * h, px * (1 + Math.floor(rnd(i) * 4)), px, i % 3 ? '#d3ab66' : '#f0d397');
  for (let k = 0; k < 4; k++) s.ell(rnd(k + seed) * w, h - 1 - rnd(k + seed + 7) * 12, 0.5 + rnd(k) * 0.7, 0.4 + rnd(k + 2) * 0.5, '#cfb48c');
  const n = Math.round(w / 2.7), b = w / n; for (let f = 0; f < 5; f++) for (let i = 0; i < n; i++) { const x = i * b + (b - 1.1) / 2, y = h - 3 - f * 3.2; if (f === 0 && skip.some(([p, q]) => x + 1.2 > p && x - 0.1 < q)) continue; const r = rnd(i * 7 + f * 3 + seed); pane(s, x, y, 1.1, 1.7, 2, r < 0.5 ? '#8a5a40' : '#ffffff', r > 0.85 ? 0.99 : r > 0.5 ? 0.7 : 0); s.rect(x, y + 0.55, 1.1, px * 2, r < 0.5 ? '#8a5a40' : '#ffffff'); s.rect(x - 0.1, y + 1.78, 1.3, 0.1, '#a9a3ad'); }
  s.rect(0, 0, w, 0.25, '#8d8790'); s.rect(0, h - 0.6, w, 0.6, '#9b8f92'); if (hole) cut(s, h, hole);
});
export const bare = texture(12, 6, 16, (s, w, h) => { s.rect(0, 0, w, h, '#c98a68'); for (let r = 0; r < h / 0.25; r++) for (let x = (r % 2) * 0.3; x < w; x += 0.6) { s.rect(x, r * 0.25, 1 / 16, 0.25, '#b57556'); if (rnd(x * 5 + r) > 0.8) s.rect(x, r * 0.25, 0.55, 0.2, '#d9a080'); } });
export const pipe = plain('#b9c0cc'), arch = plain('#d9bd8d'), dark = plain('#4a4654'), iron = plain('#3b3848'), hull = plain('#2f4f7f'), deck = plain('#c9a06a');

// Things with letters
export const streetSign = texture(3.1, 0.9, 44, (s, w, h) => { const u = 1 / 44; s.rect(0, 0, w, h, '#23407c'); s.rect(u, u, w - 2 * u, h - 2 * u, '#ffffff'); s.text(BOLD, 'НАБ. КАНАЛА', 5 * u, 4 * u, '#23407c', u); s.text(BOLD, 'ГРИБОЕДОВА', 5 * u, 16 * u, '#23407c', u); s.text(BOLD, '97', w - 6 * u, 6 * u, '#23407c', 2 * u, 1); s.text(THIN, 'GRIBOEDOV CANAL EMB.', 5 * u, 29 * u, '#5a6f9c', u); });
const board = (text, w, back, ink) => texture(w, 0.9, 40, (s, _, h) => { s.rect(0, 0, w, h, back); s.rect(0, h - 0.08, w, 0.08, ink); s.text(BOLD, text, w / 2, 2 / 40, ink, 3 / 40, 0.5); });
export const shopBoard = board('ПРОДУКТЫ', 5.8, '#b5323f', '#ffffff'), cafeBoard = board('ПЫШЕЧНАЯ', 6, '#f6e7c8', '#7a3f2a'), wrapBoard = board('ШАВЕРМА', 5.6, '#3b2f3f', '#ffc52e');
/** Window, door, window. What stands in the windows is drawn by show. */
const place = (paint, door, show) => texture(6.4, 2.95, 30, (s, w, h) => { s.rect(0, 0, w, h, paint); s.rect(0, h - 0.4, w, 0.4, '#9b8f92'); for (const x of [0.2, 4.3]) { s.rect(x, 0.3, 1.9, 2.1, '#4a4654'); s.rect(x + 0.07, 0.37, 1.76, 1.96, '#f6dfae'); s.rect(x + 0.07, 0.37, 1.76, 0.25, '#e8c98d'); s.at(x + 0.95, 2.33, 1, () => show(s, x > 1)); } s.rect(2.4, 0.3, 1.6, 2.65, '#4a4654'); s.rect(2.5, 0.4, 1.4, 2.5, door); s.rect(2.68, 0.6, 1.04, 1.35, '#f6dfae'); s.poly([[2.68, 0.6], [3.5, 0.6], [2.68, 1.6]], '#fff2d4'); s.rect(3.76, 1.5, 0.07, 0.4, '#ffffff'); });
export const cafeFront = place('#f3e3c6', '#7a3f2a', (s, second) => {
  s.rect(-0.8, -0.35, 1.6, 0.07, '#8a5a34'); s.rect(-0.7, -0.4, 1.4, 0.06, '#ffffff'); for (const [y, n] of [[-0.53, 4], [-0.77, 3], [-1.01, 2]]) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.34; s.ell(x, y, 0.17, 0.13, '#c98436'); s.ell(x, y - 0.03, 0.15, 0.09, '#fff7ec'); s.ell(x, y, 0.05, 0.04, '#8a5426'); }
  if (second) { s.ell(0.5, -1.45, 0.15, 0.18, '#f0bd93'); s.rect(0.34, -1.72, 0.32, 0.16, '#ffffff'); s.rect(0.3, -1.26, 0.4, 0.3, '#ffffff'); }
});
export const wrapFront = place('#574a63', '#c4303c', (s, second) => { if (second) { s.rect(-0.1, -1.7, 0.08, 1.4, '#a9b0bd'); s.poly([[-0.42, -1.5], [0.32, -1.5], [0.12, -0.45], [-0.24, -0.45]], '#a8623a'); for (let i = 0; i < 6; i++) s.rect(-0.34 + i * 0.03, -1.4 + i * 0.16, 0.6 - i * 0.06, 0.05, '#d99a5c'); s.rect(-0.5, -0.38, 1, 0.1, '#a9b0bd'); s.rect(0.6, -1.5, 0.1, 1.1, '#ff7b3c'); } else { s.ell(0, -1.25, 0.16, 0.2, '#d9a37a'); s.rect(-0.18, -1.5, 0.36, 0.14, '#c4303c'); s.rect(-0.28, -1.04, 0.56, 0.6, '#ffffff'); s.rect(-0.8, -0.45, 1.6, 0.1, '#8a5a34'); s.rect(0.4, -0.62, 0.36, 0.16, '#f0d59a'); } });
export const menu = texture(1.6, 1.5, 48, (s, w, h) => { const u = 1 / 48; s.rect(0, 0, w, h, '#8a5a34'); s.rect(2 * u, 2 * u, w - 4 * u, h - 4 * u, '#2b2a38'); s.text(BOLD, 'МЕНЮ', w / 2, 7 * u, '#ffdf94', u, 0.5); [['ПЫШКА', '35₽'], ['КОФЕ', '90₽'], ['ЧАЙ', '40₽'], ['КАКАО', '95₽']].forEach(([a, b], i) => { s.text(THIN, a, 5 * u, (23 + i * 11) * u, '#ffffff', u); s.text(THIN, b, w - 5 * u, (23 + i * 11) * u, '#8fe3cb', u, 1); }); });
export const clock = texture(1.6, 1.7, 40, (s, w, h) => { s.rect(0, 0, w, h, '#1c3d33'); s.rect(0.05, 0.05, w - 0.1, h - 0.1, '#102721'); s.rect(0.65, 0.12, 0.3, 0.8, '#3fd98a'); s.rect(0.4, 0.37, 0.8, 0.3, '#3fd98a'); s.text(BOLD, 'АПТЕКА', w / 2, 1, '#ffffff', 1 / 40, 0.5); s.text(BOLD, '23:40', w / 2, 1.34, '#ff8a5a', 1 / 40, 0.5); });
export const pharmacy = texture(3, 2.9, 30, (s, w, h) => { s.rect(0, 0, w, h, '#e4efe6'); s.rect(0, h - 0.4, w, 0.4, '#9b8f92'); s.rect(0.2, 0.3, 1.3, 2.1, '#3f8f6b'); s.rect(0.28, 0.38, 1.14, 1.94, '#cfeadb'); for (let r = 0; r < 3; r++) { s.rect(0.28, 0.95 + r * 0.6, 1.14, 0.06, '#3f8f6b'); for (let i = 0; i < 5; i++) s.rect(0.33 + i * 0.22, 0.7 + r * 0.6, 0.15, 0.25, ['#ffffff', '#8fc7e8', '#ff9ec4'][(i + r) % 3]); } s.rect(1.7, 0.3, 1.1, 2.6, '#3f8f6b'); s.rect(1.8, 0.42, 0.9, 1.9, '#cfeadb'); s.rect(2.16, 0.7, 0.18, 0.6, '#3fae7a'); s.rect(1.95, 0.91, 0.6, 0.18, '#3fae7a'); });
export const door = texture(2.2, 2.9, 34, (s, w, h) => { s.rect(0, 0, w, h, '#cfb48c'); s.rect(0.2, 0.2, 1.8, 2.7, '#3b2a28'); for (const x of [0.28, 1.13]) { s.rect(x, 0.75, 0.79, 2.15, '#6d3f30'); s.rect(x + 0.12, 0.9, 0.55, 0.85, '#8d5840'); s.rect(x + 0.12, 1.9, 0.55, 0.8, '#8d5840'); } s.rect(0.28, 0.28, 1.64, 0.4, '#ffe3a0'); for (const x of [0.65, 1.1, 1.5]) s.rect(x, 0.28, 0.04, 0.4, '#3b2a28'); s.rect(1.18, 1.7, 0.06, 0.3, '#f2c84a'); s.rect(0.05, 1.4, 0.13, 0.25, '#a9b0bd'); });
export const doorSign = texture(2.1, 0.7, 40, (s, w, h) => { const u = 1 / 40; s.rect(0, 0, w, h, '#23407c'); s.rect(u, u, w - 2 * u, h - 2 * u, '#ffffff'); s.text(BOLD, 'ПАРАДНАЯ 2', w / 2, 4 * u, '#23407c', u, 0.5); s.text(THIN, 'КВ. 14-26', w / 2, 17 * u, '#23407c', u, 0.5); });
const plateOf = (number) => texture(1.04, 0.22, 88, (s) => { const u = 1 / 88; s.rect(0, 0, 1.04, 0.22, INK); s.rect(u, u, 89.5 * u, 17 * u, '#ffffff'); s.text(BOLD, number, 34 * u, 5 * u, INK, u, 0.5); s.rect(68 * u, u, u, 17 * u, INK); s.text(THIN, '78', 80 * u, 3 * u, INK, u, 0.5); s.rect(74 * u, 12 * u, 11 * u, 2 * u, '#dfe3ea'); s.rect(74 * u, 14 * u, 11 * u, u, '#2450a8'); s.rect(74 * u, 15 * u, 11 * u, 2 * u, '#d3303a'); });
export const plate = plateOf('А 482 ВТ'), plate2 = plateOf('К 915 ОМ'), plate3 = plateOf('Т 307 НУ');
export const whiteCar = make('crossover', '#e6e3e6', '#bdb7c2'), darkCar = make('sedan', '#3f4f7f', '#2c3860'), cherryCar = car('#8f3044', '#6b2233');

// The canal
export const granite = texture(4, 2.1, 24, (s, w, h) => { s.rect(0, 0, w, h, '#a8959c'); for (let r = 0; r < 4; r++) for (let x = (r % 2) - 1; x < w; x += 2) { s.rect(x + 1 / 24, r * 0.52 + 1 / 24, 1.92, 0.48, rnd(x + r * 7) > 0.5 ? '#b9a5aa' : '#ad9aa2'); for (let i = 0; i < 9; i++) s.rect(x + rnd(i + r) * 1.8, r * 0.52 + 0.05 + rnd(i + x + 5) * 0.4, 0.05, 0.04, '#cdb9bb'); } s.rect(0, h - 0.35, w, 0.35, '#7c7a72'); });
export const railing = texture(3, 1.05, 30, (s, w, h) => { const c = '#3b3848'; s.rect(0, 0, 0.36, h, '#b9a5aa'); s.rect(0, 0, 0.36, 0.1, '#d3c2c4'); s.rect(0.3, 0.1, 0.06, h, '#97868d'); s.rect(0.36, 0.1, w, 0.08, c); s.rect(0.36, 0.86, w, 0.06, c); for (let i = 0; i < 6; i++) { const x = 0.58 + i * 0.44; s.ring(x, 0.42, 0.2, 0.06, c); s.rect(x - 0.02, 0.6, 0.05, 0.3, c); s.rect(x + 0.2, 0.16, 0.045, 0.72, c); } });
export const bridgeRail = texture(1.75, 0.95, 30, (s, w, h) => { const c = '#3b3848'; s.rect(0, 0, w, 0.08, c); s.rect(0, h - 0.08, w, 0.08, c); for (let x = 0; x < w; x += 0.22) s.rect(x, 0, 0.045, h, c); s.ring(w / 2, h / 2, 0.24, 0.07, '#d9a53a'); });
export const bridgeSide = texture(14, 3, 24, (s, w) => { const y = (x) => 0.02 + 0.9 * ((x - 7) / 7) ** 2; for (let x = 0; x < w; x += 1 / 24) { const t = y(x), a = Math.min(3, t + 0.45 + 1.5 * ((x - 7) / 7) ** 4 * 1.6); s.rect(x, t, 1 / 24, a - t, '#4f7f72'); s.rect(x, t, 1 / 24, 0.14, '#7fae9c'); s.rect(x, a - 0.08, 1 / 24, 0.08, '#355a50'); } for (let x = 1; x < w; x += 1) s.rect(x, y(x) + 0.2, 0.08, 0.2, '#355a50'); });
export const water = texture(14, 14, 12, (s) => { s.rect(0, 0, 14, 14, '#5d7ba3'); for (let i = 0; i < 90; i++) s.rect(rnd(i) * 14, rnd(i + 90) * 14, 0.8 + rnd(i + 5) * 1.5, 0.12, ['#7f98bd', '#4d6a92', '#e3b6c0', '#7f98bd'][i % 4]); });
export const boatSide = texture(12, 2.3, 30, (s, w, h) => { s.rect(0, 1.3, w, 1, '#2f4f7f'); s.rect(0, 1.3, w, 0.1, '#ffffff'); s.rect(0, 1.95, w, 0.35, '#8f3044'); s.rect(1.6, 0.05, 8.8, 1.25, '#ffffff'); for (let i = 0; i < 7; i++) { const x = 1.75 + i * 1.24; s.rect(x, 0.22, 1.08, 0.85, '#41627f'); s.poly([[x, 0.22], [x + 0.8, 0.22], [x, 0.9]], '#8fb0cc'); if (i % 3 !== 1) { s.ell(x + 0.6, 0.86, 0.15, 0.18, '#f0bd93'); s.rect(x + 0.44, 0.66, 0.32, 0.1, i % 2 ? '#5b3a2c' : '#d9b36a'); } } s.text(BOLD, 'НЕВА', w / 2, 1.5, '#ffffff', 1.25 / 30, 0.5); });
export const boatEnd = texture(3, 1.25, 30, (s, w, h) => { s.rect(0, 0, w, h, '#ffffff'); s.rect(0.2, 0.15, w - 0.4, 0.8, '#41627f'); s.poly([[0.2, 0.15], [1.5, 0.15], [0.2, 0.85]], '#8fb0cc'); s.ell(1.9, 0.75, 0.16, 0.19, '#f0bd93'); s.rect(1.72, 0.5, 0.36, 0.12, '#2f4f7f'); });
export const roof = texture(3, 9, 16, (s, w, h) => { s.rect(0, 0, w, h, '#eef1f6'); for (let y = 1; y < h; y += 2) s.rect(0.4, y, w - 0.8, 1.1, '#a9c4d8'); });

// On the street
export const lantern = texture(1.3, 4.4, 32, (s, w, h) => { const c = '#3b3848'; s.rect(0.6, 0.9, 0.1, 3.5, c); s.rect(0.5, 3.6, 0.3, 0.8, c); s.rect(0.56, 2.4, 0.18, 0.12, c); s.bend([[0.65, 1], [0.35, 1.05], [0.2, 0.75]], 0.06, c); s.bend([[0.65, 1], [0.95, 1.05], [1.1, 0.75]], 0.06, c); for (const [x, y] of [[0.65, 0.4], [0.2, 0.6], [1.1, 0.6]]) { s.ell(x, y, 0.17, 0.2, '#fff2c4'); s.ell(x - 0.04, y - 0.05, 0.08, 0.09, '#ffffff'); s.rect(x - 0.08, y + 0.17, 0.16, 0.05, '#d9a53a'); } });
export const bike = texture(1.7, 1.1, 40, (s) => { for (const x of [0.36, 1.32]) s.ring(x, 0.74, 0.34, 0.05, INK); for (const l of [[0.36, 0.74, 0.62, 0.3], [0.62, 0.3, 1.14, 0.3], [0.62, 0.3, 0.78, 0.76], [0.78, 0.76, 0.36, 0.74], [0.78, 0.76, 1.14, 0.3], [1.1, 0.14, 1.32, 0.74]]) s.line(...l, 0.05, '#2f8a78'); s.rect(0.5, 0.2, 0.26, 0.07, INK); s.rect(1.05, 0.1, 0.24, 0.05, INK); });
export const tourist = texture(0.9, 1.8, 40, (s) => { s.rect(0.28, 1.08, 0.14, 0.62, '#4a4a63'); s.rect(0.46, 1.08, 0.14, 0.62, '#3b3b52'); s.rect(0.24, 1.68, 0.2, 0.1, '#ffffff'); s.rect(0.46, 1.68, 0.2, 0.1, '#ffffff'); s.rrect(0.2, 0.44, 0.48, 0.7, 0.1, '#3f7fae'); s.rect(0.14, 0.5, 0.12, 0.45, '#2f638c'); s.rect(0.62, 0.5, 0.12, 0.45, '#2f638c'); s.rect(0.36, 0.62, 0.2, 0.14, INK); s.ell(0.44, 0.24, 0.15, 0.18, '#f0c7a4'); s.ell(0.44, 0.13, 0.18, 0.12, '#d9b36a'); s.rect(0.28, 0.14, 0.07, 0.36, '#d9b36a'); s.rect(0.39, 0.24, 0.03, 0.04, INK); s.rect(0.49, 0.24, 0.03, 0.04, INK); });
const CH = 26;
export const slabs = texture(3, 3, CH, (s) => { for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) { s.rect(x * 1.5, y, 1.5, 1, '#94868f'); s.rect(x * 1.5 + 1 / CH, y + 1 / CH, 1.42, 0.92, rnd(x + y * 5) > 0.5 ? '#bfb0b4' : '#b3a4aa'); } });
export const asphalt = texture(5.7, 8, CH, (s, w, h) => { s.rect(0, 0, w, h, '#827e96'); for (let i = 0; i < 600; i++) s.rect(rnd(i) * w, rnd(i + 999) * h, 2 / CH, 1 / CH, i % 2 ? '#8f8ba3' : '#77738b'); s.rect(1, 2, 1.8, 1.1, '#757189'); s.rect(3.6, 5.6, 1.2, 1.6, '#757189'); });

/** All around: the light sky of a June night, low roofs, and one gold dome where the canal bends away. */
export const SKY = { ppd: 5.6875, top: 62 };
export const sky = texture(360, SKY.top, SKY.ppd, (s, w, h) => {
  const air = ['#8296d2', '#9ba8de', '#bcb6e4', '#e2c0dc', '#f8cbc4', '#ffdfae'];
  s.air(air);
  s.at(w / 2, h, 1, () => {
    for (const [x, y, k] of [[-150, -30, 1.2], [-100, -40, 1], [-55, -26, 1.1], [-12, -24, 0.8], [18, -36, 1.1], [60, -28, 1], [105, -38, 1.2], [150, -27, 1]]) { for (const [dx, dy, W] of [[-9, 0, 20], [-5, -1.1, 14], [-13, 1.1, 17], [1, 2.2, 14]]) s.rect(x + dx * k, y + dy * k, W * k, 1.1 * k, dy > 0 ? '#ffc9b8' : '#ffe6dc'); }
    for (let x = -180; x < 180; x += 2.6) { const y = 1.4 + rnd(x + 7) * 0.8; s.rect(x, -y, 2.7, y, ['#c99a9c', '#b98fa3', '#d4a898'][Math.floor(rnd(x) * 3)]); s.rect(x, -y - 0.2, 2.7, 0.25, '#8f7a94'); for (let k = 0.3; k < 2.4; k += 0.6) s.rect(x + k, -y + 0.5, 0.2, 0.4, rnd(x + k) > 0.8 ? '#ffe3a0' : '#8f7a94'); if (rnd(x + 3) > 0.6) s.rect(x + 1, -y - 0.6, 0.35, 0.5, '#a87c80'); }
    const gold = '#f3b53a', shine = '#ffe48a', low = '#c98a2c', wall = '#d9c0b4', dim = '#b39aa0'; // the cathedral
    s.at(-3.6, 0, 1, () => {
      s.rect(-2.9, -3, 5.8, 3, wall); s.rect(1.2, -3, 1.7, 3, dim); s.rect(-3, -3.1, 6, 0.25, '#efdccb'); s.poly([[-1.5, -3.1], [1.5, -3.1], [0, -3.8]], '#c4aaa6'); for (let i = 0; i < 6; i++) s.rect(-1.35 + i * 0.5, -2.8, 0.2, 2.8, '#8a4f4a');
      for (const x of [-2.3, 2.3]) { s.rect(x - 0.4, -4, 0.8, 0.9, wall); s.rect(x - 0.12, -3.85, 0.25, 0.6, dim); s.ell(x, -4, 0.42, 0.45, gold); s.rect(x - 0.05, -4.8, 0.12, 0.5, gold); }
      s.rect(-1.35, -5.4, 2.7, 2, wall); s.rect(-1.5, -5.5, 3, 0.22, '#efdccb'); for (let i = 0; i < 6; i++) s.rect(-1.2 + i * 0.45, -5.2, 0.2, 1.6, i % 2 ? dim : '#8a4f4a'); s.rect(-1.1, -6, 2.2, 0.6, wall); s.rect(0.5, -6, 0.6, 0.6, dim);
      s.ell(0, -6, 1.2, 1.55, gold); s.rect(-1.25, -6, 2.5, 0.2, low); s.bend([[-0.75, -6.1], [-0.6, -6.9], [-0.15, -7.4]], 0.24, shine); s.bend([[0.9, -6.1], [0.8, -6.8], [0.4, -7.3]], 0.2, low);
      s.rect(-0.28, -8.2, 0.56, 0.8, wall); s.ell(0, -8.2, 0.3, 0.35, gold); s.rect(-0.06, -9.2, 0.14, 0.8, gold); s.rect(-0.22, -8.95, 0.46, 0.14, gold);
    });
  });
});
