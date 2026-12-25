// All pictures of the Kyiv street, drawn in code. Sizes are in metres.
import { make } from '../cars.mjs';
import { BOLD, INK, THIN, clamp, rnd } from '../gfx.mjs';
import { plain, texture } from '../common.mjs';
import { GLASS, car, pane } from '../parts.mjs';
export * from '../parts.mjs';

const PPM = 22, px = 1 / PPM, FRAME = '#f4f1ea', SHINE = '#6d93b3';
export const FLOOR = 2.8, BASE = 1, BAY = 3;
export const heightOf = (floors) => BASE + floors * FLOOR + 0.7;

/** A wall of concrete panels, one window in each. balconies: which bays are left free for a balcony. */
export function panels(w, { floors, wall, low, tint, seed = 1, balconies = [], blind, ground, stairs = [] }) {
  const h = heightOf(floors), bays = Math.max(1, Math.round(w / BAY)), b = w / bays;
  return texture(w, h, PPM, (s) => {
    s.rect(0, 0, w, h, wall);
    for (let i = 0; i < w * h * 0.5; i++) s.rect(rnd(i + seed) * w, rnd(i + seed + 400) * h, px * (1 + Math.floor(rnd(i) * 3)), px, low);
    for (let f = 0; f < floors; f++) for (let i = 0; i < bays; i++) {
      const x = i * b, y = h - BASE - (f + 1) * FLOOR, r = rnd(f * 13 + i * 7 + seed);
      if (r > 0.88) s.rect(x, y, b, FLOOR, tint); // a flat with its own insulation, in its own colour
      s.rect(x, y, b, px, low); s.rect(x, y, px, FLOOR, low); s.rect(x + b - px, y, px, FLOOR, '#ffffff');
      if (blind || (ground && f === 0)) continue;
      if (stairs.includes(i)) { for (let k = 0; k < 3; k++) s.rect(x + 0.9 + k * 0.42, y + 0.5, 0.34, 0.9, '#8fb3c4'); continue; }
      if (balconies.includes(i) && f) { s.rect(x + 0.4, y + 0.4, b - 0.8, FLOOR - 0.5, GLASS); continue; }
      const ww = (i + f) % 5 === 0 ? 1.1 : 1.5; pane(s, x + (b - ww) / 2, y + 0.65, ww, 1.4, ww > 1.2 ? 3 : 2, r < 0.18 ? '#9a6238' : FRAME, rnd(f * 5 + i * 11 + seed));
      s.rect(x + (b - ww) / 2 - 0.1, y + 2.12, ww + 0.2, px * 2, '#a9a39d');
      if (rnd(f * 3 + i * 17 + seed) > 0.84) { s.rect(x + b - 0.72, y + 1.5, 0.6, 0.45, '#f4f1ea'); s.ell(x + b - 0.45, y + 1.72, 0.15, 0.15, '#a9b0bd'); }
    }
    s.rect(0, 0, w, 0.6, low); s.rect(0, 0, w, px * 2, '#ffffff'); s.rect(0, h - BASE, w, BASE, '#a79f9d'); s.rect(0, h - BASE, w, px * 2, '#c4bcb8');
    for (let x = 1.2; x < w && !ground; x += 3) s.rect(x, h - 0.6, 0.5, 0.25, '#5d5768');
  });
}
/** Balconies are all different, because every family changed its own. */
export const balcony = [
  ['#c9d6d2', FRAME, 4], ['#e2b98a', '#9a6238', 5], ['#8fb6cf', FRAME, 3], ['#d8d0c4', '#7f9cae', 0], ['#a9c69a', FRAME, 4], ['#f0ddb0', '#8a5a34', 0], ['#d9d3cf', '#ffffff', 2],
].map(([low, frame, n], k) => texture(2.6, 2.4, PPM, (s, w, h) => {
  s.rect(0, 0, w, h, low);
  if (n) pane(s, 0.1, 0.25, w - 0.2, 1.05, n, frame, k === 1 ? 0.7 : 0);
  else { s.rect(0.08, 0.2, w - 0.16, 1.15, '#4a4a63'); s.rect(1, 0.3, 0.7, 1.05, '#2f3148'); s.line(0.1, 0.42, 2.5, 0.42, 0.03, INK); if (k === 3) { s.rect(0.35, 0.44, 0.5, 0.6, '#ff8f9a'); s.rect(1, 0.44, 0.35, 0.45, '#ffffff'); s.rect(1.6, 0.44, 0.6, 0.7, '#8fc7e8'); } else { s.rect(0.3, 0.44, 0.7, 0.75, '#ffffff'); s.rect(1.5, 0.44, 0.4, 0.5, '#ffd45e'); } }
  for (let x = 0.12; x < w; x += k % 2 ? 0.2 : 0.42) s.rect(x, 1.42, px, 0.9, '#8d8790'); s.rect(0, 1.34, w, 0.07, '#ffffff'); s.rect(0, h - 0.1, w, 0.1, '#8d8790');
}));
// Street things with letters
export const streetSign = texture(2.9, 0.85, 40, (s, w, h) => { s.rect(0, 0, w, h, '#ffffff'); s.rect(0.05, 0.05, w - 0.1, h - 0.1, '#2a4f92'); s.text(BOLD, 'РУСАНІВСЬКА', 0.15, 0.125, '#ffffff', 1 / 40); s.text(BOLD, 'НАБЕРЕЖНА', 0.15, 0.475, '#ffffff', 1 / 40); s.rect(2.2, 0.05, 0.05, h - 0.1, '#ffffff'); s.text(BOLD, '8', 2.4, 0.175, '#ffffff', 2 / 40); });
export const shopBoard = texture(5.4, 0.9, 40, (s, w, h) => { s.rect(0, 0, w, h, '#2f8a4e'); s.rect(0, h - 0.1, w, 0.1, '#ffd45e'); s.text(BOLD, 'ПРОДУКТИ', w / 2 + 0.05, 0.12, '#1d5f35', 3 / 40, 0.5); s.text(BOLD, 'ПРОДУКТИ', w / 2, 0.08, '#ffffff', 3 / 40, 0.5); });
export const entrance = texture(3, 2.9, 34, (s, w, h) => { // brown steel door with a code lock
  s.rect(0, 0, w, h, '#d6cfc8'); s.rect(0.75, 0.5, 1.5, 2.4, '#5b3a2c'); s.rect(0.82, 0.57, 0.98, 2.33, '#7d4a35'); s.rect(1.86, 0.57, 0.32, 2.33, '#6d4030'); s.rect(0.95, 0.75, 0.72, 0.8, '#8d5840'); s.rect(0.95, 1.75, 0.72, 0.9, '#8d5840'); s.rect(1.68, 1.5, 0.06, 0.3, '#e8e2da');
  s.rect(2.38, 1.3, 0.24, 0.38, '#a9b0bd'); for (let i = 0; i < 6; i++) s.rect(2.42 + (i % 2) * 0.09, 1.35 + Math.floor(i / 2) * 0.1, 0.05, 0.05, INK);
  for (const [x, y, c] of [[0.12, 1.2, '#ffffff'], [0.36, 1.3, '#ffe9a8'], [0.16, 1.62, '#cfe8ff'], [0.4, 1.72, '#ffffff']]) { s.rect(x, y, 0.2, 0.3, c); for (let i = 0; i < 3; i++) s.rect(x + 0.03, y + 0.06 + i * 0.07, 0.13, 0.03, '#8d8790'); }
});
export const entranceSign = texture(2, 0.7, 36, (s, w, h) => { s.rect(0, 0, w, h, '#ffffff'); s.rect(1 / 36, 1 / 36, w - 2 / 36, h - 2 / 36, '#2a4f92'); s.text(BOLD, "ПІД'ЇЗД 2", w / 2, 3 / 36, '#ffffff', 1 / 36, 0.5); s.text(THIN, 'КВ. 37-72', w / 2, 15 / 36, '#cfe0ff', 1 / 36, 0.5); });
export const kiosk = texture(3, 2.6, 34, (s, w, h) => {
  s.rect(0, 0, w, h, '#3b2f3f'); s.rect(0, h - 0.9, w, 0.9, '#8a5a34'); for (let x = 0; x < w; x += 0.25) s.rect(x, h - 0.9, 0.03, 0.9, '#6b4327');
  s.rect(0.2, 0.75, 1.7, 0.95, '#ffdf94'); s.rect(0.2, 0.75, 1.7, 0.16, '#fff2c4'); s.rect(0.1, 1.68, 1.9, 0.1, '#c98a4e');
  s.ell(1.15, 1.08, 0.17, 0.18, '#f0bd93'); s.rect(0.96, 0.88, 0.38, 0.12, '#5b3a2c'); s.rect(0.88, 1.25, 0.54, 0.43, '#2f8a78'); s.rect(0.32, 1.25, 0.36, 0.43, '#a9b0bd'); s.rect(0.38, 1.33, 0.24, 0.12, INK); for (let i = 0; i < 3; i++) s.rect(1.56 + (i % 2) * 0.1, 1.55 - i * 0.12, 0.09, 0.12, '#ffffff');
});
export const kioskMenu = texture(1, 1.25, 64, (s, w, h) => { const u = 1 / 64; s.rect(0, 0, w, h, '#e8b06a'); s.rect(2 * u, 2 * u, w - 4 * u, h - 4 * u, '#262035'); s.text(BOLD, 'КАВА', w / 2, 6 * u, '#ffdf94', 2 * u, 0.5); s.text(BOLD, '45₴', w / 2, 31 * u, '#ffffff', 2 * u, 0.5); s.text(THIN, 'ЧАЙ 25₴', w / 2, 57 * u, '#cbb8f0', u, 0.5); s.text(THIN, 'З СОБОЮ', w / 2, 68 * u, '#8fe3cb', u, 0.5); });
export const kioskTop = texture(3, 0.7, 40, (s, w, h) => { s.rect(0, 0, w, h, '#e8b06a'); s.text(BOLD, 'КАВА', w / 2, 0.1, '#3b2f3f', 2 / 40, 0.5); for (const x of [0.4, 2.55]) { s.rect(x - 0.12, 0.22, 0.25, 0.25, '#ffffff'); s.ring(x + 0.14, 0.34, 0.09, 0.03, '#ffffff'); } });

// The yellow bus
const Y = '#ffc52e', YL = '#dd9a22';
export const busSide = (doors) => texture(7, 2.9, 30, (s, w, h) => { // the front is on the left when doors, else on the right
  s.rrect(0, 0, w, 2.6, 0.2, Y); s.rect(0, 0.1, w, 0.08, '#ffe48a'); s.rect(0, 1.75, w, 0.06, YL); s.rect(0, 2.3, w, 0.3, YL); s.rect(0.15, 0.5, w - 0.3, 1.05, '#2c3a52');
  for (let i = 0; i < 6; i++) { const x = 0.25 + i * 1.12; s.rect(x, 0.56, 1, 0.93, '#41627f'); s.poly([[x, 0.56], [x + 0.8, 0.56], [x, 1.3]], SHINE); if (i % 2) s.ell(x + 0.5, 1.35, 0.15, 0.2, i === 3 ? '#8a5230' : '#f0bd93'); }
  if (doors) for (const x of [0.75, 4.7]) { s.rect(x, 0.45, 1, 2.1, INK); for (const d of [0.05, 0.53]) { s.rect(x + d, 0.5, 0.42, 1.95, '#41627f'); s.poly([[x + d, 0.5], [x + d + 0.36, 0.5], [x + d, 1.5]], SHINE); } }
  for (const x of doors ? [2.35, 6.2] : [0.8, 4.65]) { s.ell(x, 2.42, 0.5, 0.5, '#8a5f1a'); s.ell(x, 2.47, 0.42, 0.42, '#191224'); s.ell(x, 2.47, 0.19, 0.19, '#c2bbc8'); }
});
export const busRear = texture(2.3, 2.9, 32, (s, w) => {
  s.rect(0.2, 2.4, 0.35, 0.5, '#191224'); s.rect(w - 0.55, 2.4, 0.35, 0.5, '#191224'); s.rrect(0, 0, w, 2.6, 0.2, Y); s.rect(0.1, 0.06, w - 0.2, 0.06, '#ffe48a');
  s.rect(0.16, 0.32, w - 0.32, 0.98, '#2c3a52'); s.rect(0.22, 0.38, w - 0.44, 0.86, '#41627f'); s.poly([[0.22, 0.38], [1.4, 0.38], [0.22, 1.2]], SHINE);
  s.rect(0.09, 0.9, 2.12, 0.4, '#ffffff'); s.text(THIN, 'ЛІВОБЕРЕЖНА', w / 2, 1, '#c4303c', 1 / 32, 0.5);
  s.rect(0, 1.45, w, 0.05, YL); s.rect(0.5, 1.6, 1.3, 0.35, YL); for (let i = 0; i < 4; i++) s.rect(0.55, 1.65 + i * 0.08, 1.2, 0.03, '#8a5f1a'); for (const x of [0.08, w - 0.28]) { s.rect(x, 1.6, 0.2, 0.25, '#e4323c'); s.rect(x, 1.85, 0.2, 0.15, '#ff9d3c'); } s.rect(0, 2.25, w, 0.35, '#4a4060');
});
export const busFront = texture(2.3, 2.9, 32, (s, w) => {
  for (const x of [0.2, w - 0.55]) s.rect(x, 2.4, 0.35, 0.5, '#191224');
  s.rrect(0, 0, w, 2.6, 0.2, Y); s.rect(0.1, 0.06, w - 0.2, 0.06, '#ffe48a');
  s.rect(0.12, 0.2, w - 0.24, 1.3, '#2c3a52'); s.rect(0.2, 0.62, w - 0.4, 0.82, '#41627f'); s.poly([[0.2, 0.62], [1.1, 0.62], [0.2, 1.36]], SHINE);
  s.ell(1.68, 1.02, 0.15, 0.18, '#f0bd93'); s.rect(1.53, 0.82, 0.3, 0.1, '#5b3a2c'); s.rect(1.44, 1.2, 0.48, 0.24, '#3f6f9f'); s.rect(1.4, 1.36, 0.56, 0.05, '#191224');
  s.rect(0.09, 0.2, 2.12, 0.4, '#ffffff'); s.text(THIN, 'ЛІВОБЕРЕЖНА', w / 2, 0.3, '#c4303c', 1 / 32, 0.5);
  s.rect(0.6, 1.72, 1.1, 0.28, '#2c3a52'); for (let i = 0; i < 3; i++) s.rect(0.65, 1.77 + i * 0.08, 1, 0.03, '#8a8fa3');
  for (const x of [0.32, w - 0.32]) { s.ell(x, 1.87, 0.18, 0.18, '#8a5f1a'); s.ell(x, 1.87, 0.13, 0.13, '#fffbe0'); s.rect(x - 0.12, 2.1, 0.24, 0.08, '#ff9d3c'); }
  s.rect(0, 2.25, w, 0.35, '#4a4060');
});
export const busTop = plain('#ffd75e');

// An old square car, still common
export const redCar = car('#b5323f', '#8c2230'), blueCar = make('crossover', '#4d7fb0', '#365f8a');
const plateOf = (number) => texture(1.04, 0.22, 88, (s) => { const u = 1 / 88; s.rect(0, 0, 1.04, 0.22, INK); s.rect(u, u, 89.5 * u, 17 * u, '#ffffff'); s.rect(u, u, 12 * u, 17 * u, '#2450a8'); s.rect(3 * u, 3 * u, 8 * u, 3 * u, '#5aa9f0'); s.rect(3 * u, 6 * u, 8 * u, 3 * u, '#ffd83d'); s.rect(3 * u, 11 * u, u, 4 * u, '#ffffff'); s.rect(5 * u, 11 * u, u, 4 * u, '#ffffff'); s.rect(3 * u, 14 * u, 3 * u, u, '#ffffff'); s.rect(8 * u, 11 * u, u, 5 * u, '#ffffff'); s.rect(10 * u, 11 * u, u, 5 * u, '#ffffff'); s.rect(8 * u, 11 * u, 3 * u, u, '#ffffff'); s.rect(8 * u, 13 * u, 3 * u, u, '#ffffff'); s.text(BOLD, `AA ${number} KX`, 52 * u, 5 * u, INK, u, 0.5); });
export const plate = plateOf('4718'), plate2 = plateOf('2093');

// Along the river and in the second yard
/** A girl with a wreath of flowers and ribbons, painted over the whole end wall. */
export const mural = texture(17, 25, 12, (s, w, h) => {
  s.rect(0, 0, w, h, '#2f7f9f'); s.ell(8.5, 8.5, 8, 8, '#f6c652'); s.ell(8.5, 8.5, 7.1, 7.1, '#fbdc86');
  for (let i = 0; i < 9; i++) s.poly([[0, 17 + i * 0.95], [w, 14 + i * 1.3], [w, 14.7 + i * 1.3], [0, 17.5 + i * 0.95]], i % 2 ? '#e9a93a' : '#4c9b57');
  s.poly([[4.6, 6], [12.4, 6], [13.2, 17], [3.8, 17]], '#6b4028'); s.poly([[2.2, 25], [4.4, 17.6], [12.6, 17.6], [14.8, 25]], '#fdf8ee'); s.rect(7.2, 14, 2.6, 4.4, '#e3ab86'); s.ell(8.5, 10.6, 3.3, 4.4, '#f3c7a2'); s.poly([[5.3, 9], [8.6, 6.4], [11.7, 9], [11, 7], [8.5, 5.6], [6, 7]], '#6b4028');
  for (const x of [7.1, 9.9]) { s.ell(x, 10.4, 0.62, 0.36, '#ffffff'); s.ell(x, 10.4, 0.32, 0.34, '#2f6f9f'); s.rect(x - 0.7, 9.4, 1.4, 0.2, '#5b3a2c'); } s.rect(8.35, 11, 0.3, 1.2, '#dc9f7c'); s.ell(8.5, 13.2, 0.85, 0.32, '#c4303c');
  for (let i = 0; i < 6; i++) { const x = 7.35 + i * 0.4; s.rect(x, 18.4 + (i % 2) * 0.5, 0.4, 6.4, i % 2 ? '#c4303c' : '#fdf8ee'); } for (let y = 19; y < 25; y += 1.4) for (const x of [4.6, 11.6]) { s.poly([[x + 0.4, y], [x + 0.9, y + 0.5], [x + 0.4, y + 1], [x - 0.1, y + 0.5]], '#c4303c'); }
  ['#c4303c', '#ffc52e', '#3f6fc0', '#4c9b57'].forEach((c, i) => { s.poly([[4 - i * 0.55, 8], [4.5 - i * 0.55, 8], [3.7 - i * 0.7, 18], [3 - i * 0.7, 17.4]], c); s.poly([[12.6 + i * 0.55, 8], [13.1 + i * 0.55, 8], [14 + i * 0.7, 17.4], [13.3 + i * 0.7, 18]], c); });
  for (let i = 0; i < 9; i++) { const t = (i - 4) / 4, x = 8.5 + t * 4.3, y = 5.4 + t * t * 2.2, c = ['#d8434c', '#ffffff', '#ffc52e'][i % 3]; s.ell(x, y + 0.5, 1.1, 0.5, '#3c8450'); for (let k = 0; k < 5; k++) s.ell(x + Math.cos(k * 1.257) * 0.55, y + Math.sin(k * 1.257) * 0.55, 0.45, 0.45, c); s.ell(x, y, 0.32, 0.32, i % 3 === 2 ? '#8a5a34' : '#ffc52e'); }
});
export const garage = [['#6f8a6a', '#58705a'], ['#8a5a48', '#6f4538'], ['#8b93a3', '#707889']].map(([c, d], n) => texture(3.1, 2.4, 26, (s, w, h) => { s.rect(0, 0, w, h, d); s.rect(0.15, 0.25, w - 0.3, h - 0.25, c); for (let x = 0.4; x < w - 0.2; x += 0.3) s.rect(x, 0.3, 0.04, h - 0.35, d); s.rect(w / 2 - 0.03, 0.25, 0.06, h, INK); s.rect(w / 2 + 0.12, 1.3, 0.16, 0.2, '#d6d2d2'); s.rect(0.5 + n * 0.3, 1.9, 0.5, 0.3, '#a5674a'); s.text(BOLD, String(41 + n * 3), 0.5, 0.5, '#ffffff', 1 / 26); }));
export const garageSide = plain('#8b8a92');
export const kvass = texture(3, 1.35, 40, (s, w, h) => { s.rect(0, 0, w, h, '#ffc52e'); s.rect(0, 0, w, 0.18, '#ffe48a'); s.rect(0, h - 0.3, w, 0.3, '#dd9a22'); for (const x of [0.12, w - 0.16]) s.rect(x, 0, 0.05, h, '#dd9a22'); s.text(BOLD, 'КВАС', w / 2, 0.32, '#8a2c22', 0.075, 0.5); });
export const kvassTop = plain('#ffdc6b'), kvassEnd = texture(1.3, 1.35, 30, (s, w, h) => { s.rect(0, 0, w, h, '#dd9a22'); s.ell(w / 2, h / 2, 0.6, 0.62, '#ffc52e'); s.rect(w / 2 - 0.06, h - 0.35, 0.12, 0.25, '#a9a3ad'); }), wheel = texture(0.5, 0.5, 30, (s) => { s.ell(0.25, 0.25, 0.25, 0.25, '#191224'); s.ell(0.25, 0.25, 0.11, 0.11, '#c2bbc8'); });
export const seller = texture(1.1, 1.75, 40, (s) => { s.rect(0.3, 1.2, 0.17, 0.5, '#4a4060'); s.rect(0.55, 1.2, 0.17, 0.5, '#4a4060'); s.rect(0.26, 1.67, 0.24, 0.08, INK); s.rect(0.53, 1.67, 0.24, 0.08, INK); s.rrect(0.22, 0.45, 0.6, 0.8, 0.1, '#5f8fc0'); s.rect(0.32, 0.6, 0.4, 0.68, '#ffffff'); s.ell(0.52, 0.25, 0.17, 0.2, '#f0c7a4'); s.ell(0.52, 0.12, 0.2, 0.12, '#ffffff'); s.rect(0.45, 0.24, 0.04, 0.04, INK); s.rect(0.56, 0.24, 0.04, 0.04, INK); s.rect(0.78, 0.6, 0.2, 0.1, '#f0c7a4'); s.rect(0.92, 0.42, 0.14, 0.22, '#8a4a26'); s.rect(0.92, 0.4, 0.14, 0.05, '#fff2c4'); });
export const angler = texture(1.6, 2.4, 36, (s) => { s.line(0.75, 1.35, 1.55, 0.05, 0.035, '#5b3a2c'); s.rect(0.4, 1.75, 0.16, 0.6, '#3f4a5f'); s.rect(0.62, 1.75, 0.16, 0.6, '#3f4a5f'); s.rect(0.37, 2.32, 0.2, 0.08, INK); s.rect(0.61, 2.32, 0.2, 0.08, INK); s.rrect(0.33, 1.05, 0.52, 0.76, 0.08, '#5f7a4a'); s.ell(0.59, 0.86, 0.16, 0.19, '#e3ab86'); s.rect(0.41, 0.68, 0.38, 0.12, '#4a5f3a'); s.rect(0.05, 2.08, 0.26, 0.3, '#4d7fb0'); s.rect(0.05, 2.08, 0.26, 0.05, '#86b4dc'); });
export const deck = texture(8, 1.6, 14, (s, w, h) => { s.rect(0, 0, w, h, '#cfc8c4'); s.rect(0, 0.6, w, 0.1, '#a9a39d'); s.rect(0, 1.35, w, 0.25, '#b5afa9'); for (let x = 0; x < w; x += 0.8) s.rect(x, 0, 0.1, 0.6, '#8d8790'); });
export const pier = plain('#bdb6b1'), metroTop = plain('#a9b0bd');
export const metro = texture(19, 3.1, 14, (s, w, h) => { s.rect(0, 0, w, h, '#2f62ad'); s.rect(0, 0, w, 0.3, '#a9b0bd'); s.rect(0, 1.75, w, 0.22, '#ffffff'); s.rect(0, 2.75, w, 0.35, '#2b2838'); for (let i = 0; i < 4; i++) { const x = 1.5 + i * 4.7; s.rect(x, 0.6, 1.4, 2.1, '#234b87'); s.rect(x + 0.1, 0.75, 0.52, 0.9, '#b9dff8'); s.rect(x + 0.78, 0.75, 0.52, 0.9, '#b9dff8'); if (i < 3) for (const d of [1.75, 3.2]) s.rect(x + d, 0.7, 1.2, 0.9, '#b9dff8'); } });
export const metroEnd = texture(2.8, 3.1, 14, (s, w, h) => { s.rect(0, 0, w, h, '#2f62ad'); s.rect(0.25, 0.5, w - 0.5, 1.1, '#2c3a52'); s.rect(0, 1.75, w, 0.22, '#ffffff'); for (const x of [0.4, w - 0.7]) s.rect(x, 2.15, 0.3, 0.25, '#fffbe0'); });

// Ground
const CH = 26;
export const asphalt = texture(9, 8, CH, (s, w, h) => { s.rect(0, 0, w, h, '#85839a'); for (let i = 0; i < 900; i++) s.rect(rnd(i) * w, rnd(i + 999) * h, 2 / CH, 1 / CH, i % 2 ? '#918fa6' : '#7a788f'); s.rect(1.1, 1.2, 1.7, 1.3, '#77758c'); s.rect(5.7, 5, 2.2, 0.9, '#77758c'); for (let i = 0; i < 26; i++) s.rect(3 + Math.sin(i * 0.7) * 0.2, i * 0.13 + 3, 2 / CH, 0.14, '#67657c'); s.rect(w / 2 - 0.08, 0, 0.16, 2.4, '#f4f1ea'); s.rect(w / 2 - 0.08, 4, 0.16, 2.4, '#f4f1ea'); });
export const sand = texture(2, 2, 16, (s) => { s.rect(0, 0, 2, 2, '#f0d59a'); for (let i = 0; i < 50; i++) s.rect(rnd(i) * 2, rnd(i + 60) * 2, 0.07, 0.07, '#dcbb7c'); });
export const water = texture(16, 16, 8, (s) => { s.rect(0, 0, 16, 16, '#4f8fc0'); for (let i = 0; i < 70; i++) s.rect(rnd(i) * 16, rnd(i + 90) * 16, 1 + rnd(i + 5) * 1.4, 0.13, i % 4 ? '#79b0d6' : '#d6ecf6'); });
export const fence = texture(4, 1.1, 24, (s, w, h) => { s.rect(0, 0, w, 0.08, '#3b3848'); s.rect(0, 0.85, w, 0.06, '#3b3848'); for (let x = 0; x < w; x += 0.2) s.rect(x, 0, 0.045, 0.9, '#3b3848'); s.rect(0, 0, 0.3, h, '#cfc8c4'); s.rect(0, 0, 0.3, 0.1, '#ffffff'); });

// Trees, people and the yard
export const chestnut = texture(6.4, 8.4, 15, (s) => {
  s.rect(2.95, 5, 0.5, 3.4, '#7a5a48'); s.rect(3.3, 5, 0.15, 3.4, '#5f4538'); s.rect(2.95, 7, 0.5, 1.4, '#ffffff'); s.rect(3.3, 7, 0.15, 1.4, '#d9d3dc');
  for (const [x, y, r] of [[1.7, 4, 1.6], [4.7, 4.1, 1.6], [3.2, 4.6, 1.7], [2, 2.5, 1.7], [4.4, 2.5, 1.7], [3.2, 1.7, 1.6]]) s.ell(x, y, r, r * 0.92, '#3c8450');
  for (const [x, y, r] of [[1.4, 3.6, 1.1], [4.4, 3.6, 1.2], [2.9, 4.1, 1.1], [1.8, 2.1, 1.2], [4.1, 2, 1.2], [3, 1.3, 1.1]]) s.ell(x, y, r, r * 0.85, '#56a85c');
  for (let i = 0; i < 60; i++) { const a = rnd(i) * 6.28, r = rnd(i + 70) * 2.5; s.rect(3.2 + Math.cos(a) * r, 3.1 + Math.sin(a) * r, 0.3, 0.07, i % 2 ? '#7cc46c' : '#3c8450'); }
  for (const [x, y] of [[0.9, 3.2], [1.6, 1.8], [2.5, 0.9], [3.7, 0.6], [4.8, 1.6], [5.6, 3.1], [3.2, 2.3], [2.1, 3.4], [4.3, 3.2], [1.3, 4.6], [3.3, 4.3], [5, 4.6]]) { [1, 1, 3, 3, 5, 3, 5, 5].forEach((n, i) => s.rect(x - (n - 1) / 30, y + i / 15, n / 15, 1 / 15, i % 3 === 2 ? '#f7d9d6' : '#fffaf0')); s.rect(x - 0.02, y + 0.42, 0.07, 0.07, '#ff9ec4'); }
});
export const poplar = texture(3, 12, 13, (s) => { s.rect(1.3, 9.6, 0.4, 2.4, '#7a5a48'); s.rect(1.3, 10.8, 0.4, 1.2, '#ffffff'); s.ell(1.5, 5.2, 1.3, 5.2, '#478f58'); s.ell(1.25, 4.8, 0.85, 4.5, '#64ad66'); for (let i = 0; i < 46; i++) s.rect(0.5 + rnd(i) * 1.8, 1 + rnd(i + 33) * 8, 0.24, 0.08, i % 2 ? '#8acb78' : '#478f58'); });
export const swan = texture(1.4, 1.3, 40, (s) => {
  s.bend([[0.55, 0.85], [0.18, 0.62], [0.32, 0.16]], 0.13, '#ffffff'); s.ell(0.36, 0.15, 0.13, 0.1, '#ffffff'); s.poly([[0.25, 0.1], [0.06, 0.2], [0.26, 0.22]], '#e4523c'); s.rect(0.33, 0.1, 0.05, 0.05, INK);
  s.poly([[0.4, 0.95], [0.62, 0.45], [1.32, 0.28], [1.2, 0.95]], '#ffffff'); for (let i = 0; i < 4; i++) s.line(0.66 + i * 0.14, 0.52 - i * 0.05, 0.72 + i * 0.12, 0.92, 0.025, '#b9b6c6'); s.ell(0.8, 0.98, 0.52, 0.28, '#ffffff'); s.ell(0.8, 1.05, 0.5, 0.2, '#d6d3e0'); s.rect(0.45, 1.18, 0.7, 0.12, '#3b3848');
});
export const tyre = ['#e4525c', '#ffc52e', '#8f6bd1', '#4c9b57'].map((c) => texture(0.9, 0.45, 40, (s) => { s.ell(0.45, 0.45, 0.45, 0.45, c); s.ell(0.45, 0.45, 0.24, 0.24, '#5b4a3c'); for (let i = 0; i < 6; i++) s.rect(0.06 + i * 0.15, 0.25 + Math.abs(i - 2.5) * 0.04, 0.03, 0.08, '#ffffff'); }));
export const tulips = texture(1, 0.6, 40, (s) => { for (let i = 0; i < 7; i++) { const x = 0.08 + i * 0.13, y = 0.1 + rnd(i) * 0.16; s.rect(x + 0.03, y, 0.03, 0.6 - y, '#4c9b57'); s.rect(x + 0.06, y + 0.2, 0.05, 0.14, '#5fb866'); s.rect(x, y - 0.03, 0.09, 0.12, i % 2 ? '#e4525c' : '#ffc52e'); } });
export const mushroomCap = texture(2.4, 0.9, 26, (s) => { s.ell(1.2, 0.9, 1.2, 0.88, '#d8434c'); s.ell(1, 0.8, 0.9, 0.6, '#e9626a'); for (const [x, y] of [[0.5, 0.6], [1.1, 0.25], [1.7, 0.5], [1.2, 0.7]]) s.ell(x, y, 0.13, 0.1, '#ffffff'); });
export const granny = texture(1.7, 1.4, 44, (s) => { // on a bench, with a headscarf
  s.rect(0, 0.78, 1.7, 0.09, '#4c9b57'); s.rect(0, 0.4, 1.7, 0.09, '#4c9b57'); s.rect(0, 0.56, 1.7, 0.09, '#4c9b57'); s.rect(0.1, 0.4, 0.07, 1, '#5d5768'); s.rect(1.53, 0.4, 0.07, 1, '#5d5768');
  s.rrect(0.42, 0.38, 0.6, 0.55, 0.12, '#7b5aa6'); s.rect(0.4, 0.78, 0.66, 0.4, '#3f5f8f'); s.rect(0.46, 1.16, 0.16, 0.2, '#d9b394'); s.rect(0.82, 1.16, 0.16, 0.2, '#d9b394'); s.rect(0.42, 1.32, 0.22, 0.08, INK); s.rect(0.8, 1.32, 0.22, 0.08, INK);
  s.ell(0.72, 0.22, 0.2, 0.22, '#d8434c'); s.ell(0.72, 0.25, 0.13, 0.14, '#f0c7a4'); s.rect(0.65, 0.22, 0.04, 0.04, INK); s.rect(0.76, 0.22, 0.04, 0.04, INK); s.rect(0.55, 0.12, 0.04, 0.04, '#ffd45e'); s.rect(0.82, 0.1, 0.04, 0.04, '#ffd45e'); s.poly([[0.6, 0.4], [0.84, 0.4], [0.72, 0.55]], '#d8434c');
  s.rect(1.14, 0.52, 0.32, 0.28, '#ffc52e'); s.ring(1.3, 0.52, 0.12, 0.03, '#8a5a34');
});
export const stopSign = texture(0.7, 2.6, 40, (s) => { s.rect(0.32, 0.6, 0.06, 2, '#a9a3ad'); s.rect(0, 0, 0.7, 0.75, '#2a4f92'); s.rect(0.06, 0.06, 0.58, 0.63, '#ffffff'); s.rect(0.15, 0.17, 0.4, 0.33, INK); s.rect(0.19, 0.21, 0.32, 0.14, '#ffffff'); s.ell(0.25, 0.53, 0.05, 0.05, INK); s.ell(0.46, 0.53, 0.05, 0.05, INK); });
/** All around: spring air, clouds, far flats, and over the river the high green bank with a monastery. */
export const SKY = { ppd: 5.6875, top: 62 };
export const sky = texture(360, SKY.top, SKY.ppd, (s, w, h) => {
  const air = ['#5aa6e6', '#77b9ee', '#97cdf4', '#b9dff8', '#d8edf7', '#f3f1e4'];
  s.air(air);
  s.at(w / 2, h, 1, () => {
    const cloud = (x, y, k) => { for (const [dx, dy, r] of [[-7, 0, 3], [-3, -1.6, 4], [2, -2.4, 4.8], [7, -0.6, 3.4], [11, 0.4, 2]]) s.ell(x + dx * k, y + dy * k, r * k, r * k * 0.8, '#ffffff'); s.rect(x - 10 * k, y + 0.6 * k, 23 * k, 2 * k, '#dfeaf6'); };
    [[-150, -34, 1.1], [-100, -46, 0.9], [-58, -36, 1], [-15, -30, 0.7], [14, -44, 0.9], [44, -33, 1], [88, -42, 1.1], [130, -34, 0.9], [168, -44, 1]].forEach((c) => cloud(...c));
    for (let x = -180; x < 180; x += 3.1) if (Math.abs(x) > 40) { const y = 1.5 + rnd(x + 7) * 2.6; s.rect(x, -y, 2.2, y, rnd(x) > 0.5 ? '#c3cedb' : '#d6d2d2'); for (let k = 0.5; k < y; k += 0.6) s.rect(x + 0.3, -y + k, 1.6, 0.2, '#a5b4c6'); }
    const top = (x) => 3.6 + Math.sin(x * 0.16 + 1) * 0.7 + Math.sin(x * 0.45) * 0.25;
    for (let x = -42; x < 42; x += 0.17) { const y = top(x) * clamp((42 - Math.abs(x)) / 14); s.rect(x, -y, 0.22, y, '#5b9a68'); if (rnd(Math.round(x * 6)) > 0.4) s.rect(x, -y - 0.17, 0.2, 0.4, '#74b06f'); s.rect(x, -y * 0.45, 0.22, y * 0.45, '#4a865c'); }
    const gold = '#f7bf3a', shine = '#ffe48a', wall = '#fdf8ee', low = '#d5cfd6';
    const dome = (x, r, y) => { s.rect(x - r * 0.7, -y - r, r * 1.4, r * 1.2, wall); s.ell(x, -y - r * 1.5, r, r * 0.95, gold); s.rect(x - r * 0.4, -y - r * 2, r * 0.35, r * 0.7, shine); s.rect(x - 0.09, -y - r * 2.5 - 0.75, 0.18, r * 0.5 + 0.8, gold); };
    s.rect(-5.4, -5.1, 5.6, 1.7, wall); s.rect(-5.4, -3.8, 5.6, 0.35, low); for (let i = 0; i < 6; i++) s.rect(-5 + i * 0.9, -4.7, 0.3, 0.7, '#8fa9c2'); for (const [x, r] of [[-4.8, 0.55], [-0.5, 0.55], [-3.8, 0.7], [-1.5, 0.7], [-2.65, 0.95]]) dome(x, r, 5);
    for (const [ww, y0, y1] of [[1.9, 3.4, 5.6], [1.6, 5.6, 7.4], [1.3, 7.4, 8.9], [0.95, 8.9, 9.9]]) { s.rect(3.2 - ww / 2, -y1, ww, y1 - y0, wall); s.rect(3.2 + ww / 2 - 0.35, -y1, 0.35, y1 - y0, low); s.rect(3.2 - ww / 2 - 0.1, -y1, ww + 0.2, 0.18, low); s.rect(3.05, -y1 + 0.4, 0.3, y1 - y0 - 0.7, '#8fa9c2'); } dome(3.2, 0.6, 9.6);
    s.rect(7.4, -4.6, 2.2, 1.2, wall); dome(8.5, 0.6, 4.5); s.rect(-11, -4.4, 1.6, 0.9, wall); dome(-10.2, 0.5, 4.3);
  });
});
