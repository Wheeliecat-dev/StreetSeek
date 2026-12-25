// All pictures of the Warsaw street, drawn in code. Sizes are in metres.
import { make } from '../cars.mjs';
import { BOLD, INK, THIN, clamp, rnd } from '../gfx.mjs';
import { plain, texture } from '../common.mjs';
import { GLASS, car, pane } from '../parts.mjs';
export * from '../parts.mjs';

const PPM = 22, px = 1 / PPM, FRAME = '#ffffff', SHINE = '#6d93b3', RED = '#d3303a', YELLOW = '#ffc72e';
export const FLOOR = 2.7, BASE = 1, BAY = 3;
export const heightOf = (floors) => BASE + floors * FLOOR + 0.8;

/** Panel flats after insulation: smooth plaster with colour bands. balconies: which bays have one. */
export function flats(w, { floors, wall, band, low, seed = 1, balconies = [], blind }) {
  const h = heightOf(floors), bays = Math.max(1, Math.round(w / BAY)), b = w / bays;
  return texture(w, h, PPM, (s) => {
    s.rect(0, 0, w, h, wall);
    for (const i of balconies) s.rect(i * b, 0, b, h - BASE, band);
    if (blind) { s.rect(w * 0.2, 0, w * 0.14, h - BASE, band); s.rect(w * 0.38, 0, w * 0.05, h - BASE, low); }
    for (let i = 0; i < w * h * 0.25; i++) s.rect(rnd(i + seed) * w, rnd(i + seed + 400) * h, px * 2, px, low);
    for (let f = 0; f < floors && !blind; f++) for (let i = 0; i < bays; i++) {
      const x = i * b, y = h - BASE - (f + 1) * FLOOR, c = rnd(f * 5 + i * 11 + seed);
      if (balconies.includes(i) && f) { s.rect(x + 0.4, y + 0.3, b - 0.8, FLOOR - 0.35, FRAME); s.rect(x + 0.48, y + 0.38, b - 0.96, FLOOR - 0.43, GLASS); s.poly([[x + 0.48, y + 0.38], [x + 1.7, y + 0.38], [x + 0.48, y + 1.5]], SHINE); s.rect(x + b / 2 - px, y + 0.3, px * 2, FLOOR - 0.35, FRAME); if (c > 0.6) s.rect(x + b / 2 + px, y + 0.38, 0.4, 1.5, '#fff2dc'); continue; }
      const ww = (i * 7 + seed) % 3 ? 1.6 : 1.1; pane(s, x + (b - ww) / 2, y + 0.6, ww, 1.4, ww > 1.2 ? 3 : 2, FRAME, c); s.rect(x + (b - ww) / 2 - 0.1, y + 2.06, ww + 0.2, px * 2, '#b7b0b4');
    }
    s.rect(0, 0, w, 0.3, '#8d8790'); s.rect(0, 0.3, w, px, '#ffffff'); s.rect(0, h - BASE, w, BASE, '#8f8791'); s.rect(0, h - BASE, w, px * 2, '#b7b0b4');
  });
}
/** Balconies of one block all look the same. */
export const balcony = (c, d) => texture(2.6, 1.15, PPM, (s, w, h) => { s.rect(0, 0, w, h, c); s.rect(0, 0, w, 0.09, '#ffffff'); s.rect(0, h - 0.14, w, 0.14, '#b7b0b4'); for (let x = 0.44; x < w; x += 0.44) s.rect(x, 0.14, px, h - 0.3, d); });

// The old house from before the war
export const HOUSE = 14.9;
export function house(w, { wall = '#e2bd86', low = '#c99f68', blind, front, seed = 1 }) {
  return texture(w, HOUSE, PPM, (s, _, h) => {
    s.rect(0, 0, w, h, wall); for (let i = 0; i < w * 9; i++) s.rect(rnd(i + seed) * w, rnd(i + seed + 300) * h, px * (1 + Math.floor(rnd(i) * 4)), px, low);
    for (let k = 0; k < w / 4; k++) { const x = rnd(k + seed) * (w - 2), y = 1.6 + rnd(k + seed + 9) * (h - 4.5), W = 0.9 + rnd(k + 5) * 1.1; for (let r = 0; r < 7; r++) { const o = Math.floor(rnd(k * 9 + r) * 5) * 0.09; s.rect(x + o, y + r * 0.14, W - o, 0.14, '#b9654a'); for (let q = 0; q < W - o - 0.1; q += 0.3) s.rect(x + o + q + (r % 2) * 0.14, y + r * 0.14, px, 0.14, '#d99a7c'); s.rect(x + o, y + r * 0.14, W - o, px, '#d99a7c'); } } // plaster fell off
    const n = Math.round(w / 2.6), b = w / n;
    if (!blind) for (let f = 0; f < 3; f++) for (let i = 0; i < n; i++) {
      const x = i * b + (b - 1.15) / 2, y = h - 3.8 - (f + 1) * 3.4 + 0.75; s.rect(x - 0.2, y - 0.2, 1.55, 2.4, '#f3dfb8'); s.rect(x - 0.28, y - 0.34, 1.71, 0.16, '#fff2d4'); s.rect(x - 0.28, y - 0.18, 1.71, px, low);
      pane(s, x, y, 1.15, 1.9, 2, rnd(i + f * 7 + seed) > 0.75 ? '#7d4a35' : FRAME, rnd(i * 3 + f * 5 + seed)); s.rect(x, y + 0.6, 1.15, px * 2, FRAME); s.rect(x - 0.24, y + 2, 1.63, 0.12, '#fff2d4');
    }
    if (!blind && !front) for (let i = 0; i < n; i++) if (i !== 3) pane(s, i * b + (b - 1.1) / 2, h - 2.9, 1.1, 1.5, 2, '#7d4a35', rnd(i));
    s.rect(0, 0, w, 0.5, '#f3dfb8'); s.rect(0, 0.5, w, 0.12, low); for (let x = 0.1; x < w; x += 0.5) s.rect(x, 0.62, 0.22, 0.24, '#f3dfb8');
    if (front) { s.rect(0, h - 3.95, w, 0.2, '#fff2d4'); s.rect(0, h - 3.75, w, px, low); for (let y = h - 3.3; y < h - 0.8; y += 0.5) s.rect(0, y, w, px, low); }
    s.rect(0, h - 0.7, w, 0.7, '#8f8791');
  });
}
export const gate = texture(2.8, 3.2, 34, (s, w, h) => { s.rect(0, 0, w, h, '#f3dfb8'); s.ell(w / 2, 1.5, 1.2, 1.25, '#3b2f3f'); s.rect(0.2, 1.5, 2.4, 1.7, '#3b2f3f'); s.ell(w / 2, 1.5, 1.1, 1.12, '#6d4a36'); s.rect(0.3, 1.5, 2.2, 1.7, '#6d4a36'); s.rect(0.3, 1.4, 2.2, 0.1, '#3b2f3f'); for (const x of [0.45, 1.55]) for (const y of [1.65, 2.4]) { s.rect(x, y, 0.8, 0.62, '#4f3428'); s.rect(x + 0.06, y + 0.06, 0.68, 0.5, '#855d45'); } s.rect(w / 2 - 0.03, 1.5, 0.06, 1.7, '#3b2f3f'); s.rect(1.5, 2.2, 0.05, 0.22, '#f2c84a'); });
export const rail = texture(2.4, 1, 30, (s, w, h) => { s.rect(0, 0, w, 0.08, '#3b3848'); s.rect(0, h - 0.12, w, 0.12, '#3b3848'); for (let x = 0; x < w; x += 0.2) s.rect(x, 0, 0.05, h, '#3b3848'); for (let x = 0.4; x < w; x += 0.8) s.ring(x, 0.5, 0.16, 0.05, '#3b3848'); });

// Things with letters
export const streetSign = texture(2.9, 0.85, 40, (s, w, h) => { const u = 1 / 40; s.rect(0, 0, w, h, '#ffffff'); s.rect(u, u, w - 2 * u, 20 * u, '#23499a'); s.rect(u, 21 * u, w - 2 * u, 12 * u, RED); s.text(BOLD, 'GROCHOWSKA', 5 * u, 6 * u, '#ffffff', u); s.text(BOLD, '119', w - 5 * u, 6 * u, '#ffffff', u, 1); s.text(THIN, 'PRAGA-POŁUDNIE', 5 * u, 24 * u, '#ffffff', u); });
export const barBoard = texture(6.8, 0.95, 40, (s, w, h) => { s.rect(0, 0, w, h, '#2f6fb0'); s.rect(0, h - 0.1, w, 0.1, '#ffffff'); s.text(BOLD, 'BAR MLECZNY', w / 2, 2 / 40, '#ffffff', 3 / 40, 0.5); });
export const barFront = texture(7.6, 2.95, 30, (s, w, h) => {
  s.rect(0, 0, w, h, '#efe6d6'); s.rect(0, h - 0.45, w, 0.45, '#8f8791');
  for (const x of [0.25, 5.05]) {
    s.rect(x, 0.3, 2.3, 2.05, '#5d5768'); s.rect(x + 0.08, 0.38, 2.14, 1.89, '#f1d9a6'); s.rect(x + 0.08, 0.38, 2.14, 0.5, '#e3c48c'); s.ell(x + 1.15, 0.5, 0.14, 0.14, '#fffbe0');
    s.ell(x + 0.62, 1.42, 0.14, 0.17, '#f0bd93'); s.rect(x + 0.48, 1.24, 0.28, 0.1, '#5b3a2c'); s.rect(x + 0.42, 1.6, 0.4, 0.35, '#4f8f78'); s.ell(x + 1.72, 1.42, 0.14, 0.17, '#f0c7a4'); s.rect(x + 1.58, 1.22, 0.28, 0.13, '#d9d3dc'); s.rect(x + 1.52, 1.6, 0.4, 0.35, '#b5507a');
    s.rect(x + 0.3, 1.88, 1.75, 0.09, '#a8683a'); s.ell(x + 0.95, 1.85, 0.2, 0.07, '#ffffff'); s.rect(x + 1.25, 1.68, 0.1, 0.2, '#d8434c');
    for (let i = 0; i < 16; i++) { s.rect(x + 0.08 + i * 0.134, 0.38, 0.1, 0.4 + (i % 2) * 0.1, '#ffffff'); } s.rect(x + 0.08, 0.38, 2.14, 0.07, '#ffffff'); s.rect(x + 1.12, 0.3, 0.06, 2.05, '#5d5768');
  }
  s.rect(3.05, 0.3, 1.5, 2.65, '#5d5768'); s.rect(3.15, 0.4, 1.3, 2.5, '#2f6fb0'); s.rect(3.32, 0.6, 0.96, 1.3, '#f1d9a6'); s.poly([[3.32, 0.6], [4.1, 0.6], [3.32, 1.5]], '#fff2d4'); s.rect(4.32, 1.5, 0.07, 0.4, '#ffffff');
});
export const menu = texture(1.75, 1.5, 48, (s, w, h) => { const u = 1 / 48; s.rect(0, 0, w, h, '#a8683a'); s.rect(2 * u, 2 * u, w - 4 * u, h - 4 * u, '#2b3a38'); s.text(BOLD, 'OBIADY', w / 2, 7 * u, '#ffdf94', u, 0.5); [['PIEROGI', '16'], ['ŻUREK', '11'], ['BIGOS', '15'], ['KOMPOT', '4']].forEach(([a, b], i) => { s.text(THIN, a, 5 * u, (23 + i * 11) * u, '#ffffff', u); s.text(THIN, `${b}ZŁ`, w - 5 * u, (23 + i * 11) * u, '#8fe3cb', u, 1); }); });
export const lockers = texture(3.4, 2.3, 40, (s, w, h) => {
  s.rect(0, 0, w, h, '#4a4654'); s.rect(0, 0, w, 0.42, YELLOW); s.text(BOLD, 'PACZKI 24/7', w / 2, 4 / 40, INK, 1 / 40, 0.5);
  for (let c = 0; c < 6; c++) { if (c === 3) continue; let y = 0.48; for (let r = 0; y < h - 0.2; r++) { const H = [0.2, 0.32, 0.48][Math.floor(rnd(c * 7 + r) * 3)], k = Math.min(H, h - 0.1 - y); s.rect(0.05 + c * 0.555, y, 0.52, k - 0.04, r % 4 === 1 ? '#ffe07a' : YELLOW); s.rect(0.48 + c * 0.555, y + k / 2 - 0.04, 0.05, 0.05, '#4a4654'); y += k; } }
  s.rect(1.71, 0.48, 0.52, 1.72, '#e9e4ee'); s.rect(1.77, 0.75, 0.4, 0.32, '#2c3a52'); s.rect(1.8, 0.78, 0.34, 0.12, '#8fc7e8'); s.rect(1.82, 1.16, 0.3, 0.16, '#5d5768');
});
const plateOf = (number) => texture(1.04, 0.22, 88, (s) => { const u = 1 / 88; s.rect(0, 0, 1.04, 0.22, INK); s.rect(u, u, 89.5 * u, 17 * u, '#ffffff'); s.rect(u, u, 13 * u, 17 * u, '#2450a8'); s.ring(7.5 * u, 5.5 * u, 3.4 * u, 1.2 * u, '#ffd83d'); s.text({ ...THIN, g: { P: ['110', '101', '110', '100', '100'], L: ['100', '100', '100', '100', '111'] }, step: 4 }, 'PL', 4 * u, 11 * u, '#ffffff', u); s.text(BOLD, number, 53 * u, 5 * u, INK, u, 0.5); });
export const plate = plateOf('WF 4821K'), plate2 = plateOf('WF 7306C');
export const greenCar = make('hatch', '#3f8f78', '#2d6c5c'), creamCar = make('estate', '#e9dcc0', '#c4b08c');

// The tram: yellow above, red below. It comes towards you.
export const TRAM = 18;
export const tramSide = texture(TRAM, 3.3, 24, (s, w) => {
  s.rect(0, 0.25, w, 2.7, YELLOW); s.rect(0, 0.25, w, 0.1, '#ffe48a'); s.rect(0, 2.1, w, 0.85, RED); s.rect(0, 2.1, w, 0.07, '#ffffff'); s.rect(0, 2.85, w, 0.2, '#3b3848'); s.rect(0.2, 0.65, w - 0.4, 1.2, '#2c3a52');
  for (let x = 0.3, i = 0; x < w - 1.1; x += 1.18, i++) { s.rect(x, 0.72, 1.08, 1.06, '#41627f'); s.poly([[x, 0.72], [x + 0.8, 0.72], [x, 1.6]], SHINE); if (i % 3 !== 1) { s.ell(x + 0.55, 1.52, 0.16, 0.2, i % 2 ? '#f0bd93' : '#8a5230'); s.rect(x + 0.38, 1.3, 0.34, 0.12, i % 4 ? '#5b3a2c' : '#d9b36a'); } }
  for (const x of [1.9, 5, 8.3, 11.6, 14.7]) { s.rect(x, 0.5, 1.4, 2.4, '#3b3848'); for (const d of [0.06, 0.73]) { s.rect(x + d, 0.58, 0.61, 2.2, '#41627f'); s.poly([[x + d, 0.58], [x + d + 0.5, 0.58], [x + d, 1.8]], SHINE); } }
  for (const x of [4.35, 7.35, 10.65, 13.65]) for (let k = 0; k < 3; k++) s.rect(x - 0.12 + k * 0.1, 0.3, 0.05, 2.7, '#3b3848');
  for (const x of [1.1, 6.6, 11.1, 16.8]) for (const d of [-0.4, 0.4]) { s.ell(x + d, 3, 0.3, 0.3, '#191224'); s.ell(x + d, 3, 0.13, 0.13, '#a9a3ad'); }
});
const tramEnd = (front) => texture(2.4, 3.3, 32, (s, w) => {
  const u = 1 / 32; for (const x of [0.35, w - 0.65]) s.rect(x, 2.9, 0.3, 0.4, '#191224');
  s.rrect(0, 0.25, w, 2.8, 0.25, YELLOW); s.rect(0.14, 0.4, w - 0.28, 1.65, '#2c3a52'); s.rect(0.22, 0.86, w - 0.44, 1.1, '#41627f'); s.poly([[0.22, 0.86], [1.3, 0.86], [0.22, 1.85]], SHINE);
  s.rect(0.17, 0.44, w - 0.34, 0.4, INK); if (front) s.text(BOLD, '6', 8 * u, 15 * u, '#ffb52e', u); s.text(THIN, front ? 'GOCŁAWEK' : '6', front ? 19 * u : w / 2, 17 * u, '#ffb52e', u, front ? 0 : 0.5);
  if (front) { s.ell(1.2, 1.5, 0.15, 0.18, '#f0bd93'); s.rect(1.05, 1.3, 0.3, 0.1, '#5b3a2c'); s.rect(0.95, 1.68, 0.5, 0.28, '#33406a'); }
  s.rect(0, 2.1, w, 0.75, RED); s.rect(0, 2.1, w, 0.07, '#ffffff'); for (const x of [0.32, w - 0.32]) { s.ell(x, 2.45, 0.19, 0.16, '#7a1c26'); s.ell(x, 2.45, 0.14, 0.12, front ? '#fffbe0' : '#ff8f6a'); } s.rect(0.75, 2.6, 0.9, 0.14, '#7a1c26'); s.rect(0.05, 2.85, w - 0.1, 0.18, '#3b3848');
});
export const tramFront = tramEnd(true), tramRear = tramEnd(false), tramTop = plain('#c9c3cc');
export const pantograph = texture(1.8, 1.9, 26, (s, w, h) => { s.rect(0.2, h - 0.15, 1.4, 0.15, '#5d5768'); s.line(0.5, h - 0.15, 1.3, 1, 0.07, INK); s.line(1.3, 1, 0.9, 0.05, 0.07, INK); s.rect(0.2, 0, 1.4, 0.08, INK); });
export const mast = texture(5.4, 7, 22, (s, w) => { s.rect(w / 2 - 0.08, 0.3, 0.16, 6.7, '#77718a'); s.rect(0.5, 0.95, w - 1, 0.08, '#77718a'); s.line(w / 2, 0.35, 0.6, 0.95, 0.05, '#77718a'); s.line(w / 2, 0.35, w - 0.6, 0.95, 0.05, '#77718a'); s.rect(w / 2 - 0.16, 6.2, 0.32, 0.8, '#5d5768'); });
export const wire = plain('#4a4660');
export const stopSign = texture(0.8, 2.9, 40, (s, w) => { s.rect(0.37, 0.8, 0.06, 2.1, '#77718a'); s.rect(0, 0, w, 0.95, YELLOW); s.rect(0, 0, w, 0.36, RED); s.rect(0.1, 0.07, 0.6, 0.2, '#ffffff'); s.rect(0.15, 0.1, 0.5, 0.1, RED); s.text(BOLD, '6', w / 2, 0.45, INK, 1 / 40, 0.5); });

/** The painted end wall: a mermaid over the river. */
export const mural = (w, h) => texture(w, h, 16, (s) => {
  s.rect(0, 0, w, h, '#f3e3d0'); s.rect(0, 0, w, h - 1, '#e98f6a'); s.vgrad(0, 0, w, h * 0.62, ['#38508f', '#6f6bb0', '#d5809a', '#f3a878']);
  s.ell(w / 2, h * 0.4, 4.7, 4.7, '#ffd98a'); for (let i = 0; i < 7; i++) { const y = h * 0.6 + i * 1.5; s.rect(0, y, w, 1.5, i % 2 ? '#2f7f95' : '#28708a'); for (let x = -1; x < w; x += 2) s.ell(x + (i % 2), y, 1.05, 0.4, i % 2 ? '#2f7f95' : '#28708a'); for (let x = 0.3; x < w; x += 2.6) s.rect(x + rnd(i * 5 + x), y + 0.7, 0.9, 0.12, '#7cc4c9'); }
  s.at(w / 2, h * 0.27, 1, () => {
    s.bend([[-0.7, 6.4], [-0.9, 9], [0.8, 11], [2.7, 11.2], [3.6, 9.2]], 1.5, '#2c9c86'); s.bend([[-0.5, 6.4], [-0.6, 9], [1, 10.6], [2.6, 10.7]], 0.5, '#59c7a6'); s.poly([[3.1, 9.6], [2.2, 7], [3.7, 8], [5.2, 7.1], [4.2, 9.7]], '#2c9c86'); s.poly([[3.5, 9.2], [2.7, 7.5], [3.7, 8.4]], '#59c7a6');
    for (let i = 0; i < 9; i++) s.rect(-1.1 + (i % 3) * 0.55, 6.6 + Math.floor(i / 3) * 0.7, 0.28, 0.14, '#1e7768');
    s.blob([[-1.2, 1.6], [-1.6, 3.6], [-1.2, 5.4], [0.2, 5.8], [1.5, 4.8], [1.3, 1.6], [0, 0.6]], '#8a3b34'); // hair
    s.line(-0.9, 3.1, -2.9, 1.9, 0.6, '#f0bd93'); s.line(-2.9, 1.9, -2.7, 0.2, 0.55, '#f0bd93');
    s.poly([[-1.05, 2.8], [1.05, 2.8], [0.75, 5], [1, 6.8], [-1.4, 6.8], [-0.85, 5]], '#f0bd93'); s.poly([[-1, 3.3], [1, 3.3], [0.8, 4.7], [-0.85, 4.7]], '#2c9c86'); s.poly([[-0.95, 6.1], [0.9, 6.1], [1.1, 7.2], [-1.5, 7.2]], '#2c9c86');
    s.rect(-0.28, 2.2, 0.56, 0.8, '#d99f78'); s.ell(0, 1.55, 0.82, 1, '#f0bd93'); s.poly([[-0.95, 1.6], [-0.8, 0.5], [0, 0.2], [0.9, 0.6], [0.95, 1.6], [0.4, 0.95], [-0.4, 0.95]], '#8a3b34'); s.rect(-0.45, 1.5, 0.22, 0.2, INK); s.rect(0.22, 1.5, 0.22, 0.2, INK); s.rect(-0.2, 2.06, 0.4, 0.12, '#c4303c');
    s.poly([[-2.95, -0.4], [-2.45, -0.4], [-2.55, -4.6], [-2.8, -5.1], [-3, -4.6]], '#eef4fa'); s.rect(-2.75, -4.5, 0.12, 4.1, '#a9b9cc'); s.rect(-3.45, -0.5, 1.5, 0.3, '#f7bf3a'); s.rect(-2.88, -0.3, 0.36, 1, '#8a5a34'); s.ell(-2.7, 0.25, 0.42, 0.36, '#f0bd93');
    s.line(0.9, 3.1, 2.1, 4.1, 0.6, '#f0bd93'); s.ell(2.5, 4.4, 1.75, 1.75, '#f7bf3a'); s.ell(2.5, 4.4, 1.45, 1.45, RED); s.ell(2.5, 4.4, 0.8, 0.8, '#f7bf3a'); s.ell(2.5, 4.4, 0.4, 0.4, '#fff2c4');
  });
  s.rect(0, 0, w, 0.3, '#8d8790'); s.rect(0, h - 1, w, 1, '#8f8791');
});

// The yard
export const stone = plain('#d9cfc6'), roofRed = plain('#a8503f'), dark = plain('#5d5768');
export const niche = texture(1.3, 1.5, 44, (s, w, h) => { s.rect(0, 0, w, h, '#fdf8ee'); s.rect(0.12, 0.12, w - 0.24, h - 0.2, '#8d6a3a'); s.ell(w / 2, 0.62, 0.48, 0.5, '#5aa6e6'); s.rect(0.17, 0.6, 0.96, 0.82, '#5aa6e6'); s.ring(w / 2, 0.42, 0.25, 0.05, '#ffdf6a'); s.ell(w / 2, 0.42, 0.14, 0.16, '#ffffff'); s.ell(w / 2, 0.45, 0.09, 0.11, '#f0c7a4'); s.poly([[0.55, 0.52], [0.75, 0.52], [0.93, 1.36], [0.37, 1.36]], '#ffffff'); s.poly([[0.5, 0.55], [0.6, 0.54], [0.52, 1.36], [0.34, 1.36]], '#2f62b0'); s.poly([[0.7, 0.54], [0.8, 0.55], [0.96, 1.36], [0.78, 1.36]], '#2f62b0'); s.rect(0.59, 0.74, 0.12, 0.14, '#f0c7a4'); for (let i = 0; i < 5; i++) s.rect(0.2 + i * 0.2, 1.28 + (i % 2) * 0.05, 0.1, 0.1, i % 2 ? '#ff9ec4' : '#e4525c'); });
export const gable = texture(1.7, 0.7, 40, (s, w, h) => { s.poly([[0, h], [w / 2, 0], [w, h]], '#a8503f'); s.poly([[0.25, h], [w / 2, 0.2], [w - 0.25, h]], '#fdf8ee'); });
export const cross = texture(0.5, 0.8, 40, (s) => { s.rect(0.21, 0, 0.09, 0.8, '#3b3848'); s.rect(0.05, 0.2, 0.41, 0.09, '#3b3848'); });
export const candles = texture(1.7, 0.5, 40, (s) => { for (const [x, c] of [[0.05, '#e4323c'], [0.35, '#ffc72e'], [1.15, '#e4323c'], [1.45, '#4c9b57']]) { s.rect(x, 0.18, 0.18, 0.3, c); s.rect(x, 0.1, 0.18, 0.08, '#f7bf3a'); s.rect(x + 0.06, 0.24, 0.06, 0.1, '#fff2c4'); } s.rect(0.65, 0.25, 0.4, 0.25, '#c5613b'); for (let i = 0; i < 6; i++) s.rect(0.6 + (i % 3) * 0.17, 0.02 + Math.floor(i / 3) * 0.12, 0.13, 0.12, i % 2 ? '#ffffff' : '#ff9ec4'); });
export const trzepak = texture(2.8, 2.1, 36, (s, w, h) => { const c = '#6f7f8f'; for (const x of [0.1, w - 0.18]) s.rect(x, 0.1, 0.08, h - 0.1, c); s.rect(0.1, 0.1, w - 0.2, 0.08, c); s.rect(0.1, 1.05, w - 0.2, 0.08, c); s.rect(0.55, 0.06, 1.2, 1.5, '#a8303c'); s.rect(0.63, 0.14, 1.04, 1.34, '#e0b46a'); s.rect(0.7, 0.21, 0.9, 1.2, '#a8303c'); for (let i = 0; i < 3; i++) s.poly([[1.15, 0.28 + i * 0.38], [1.4, 0.44 + i * 0.38], [1.15, 0.6 + i * 0.38], [0.9, 0.44 + i * 0.38]], i % 2 ? '#e0b46a' : '#38508f'); for (let x = 0.55; x < 1.75; x += 0.1) s.rect(x, 1.56, 0.04, 0.1, '#f4f1ea'); });
export const bins = texture(4, 1.4, 34, (s) => { [['#ffc72e'], ['#2f6fb0'], ['#3f8f52'], ['#8a5a34'], ['#4a4654']].forEach(([c], i) => { const x = 0.05 + i * 0.8; s.rect(x + 0.05, 0.22, 0.6, 1.05, c); s.rect(x, 0.12, 0.7, 0.14, c); s.rect(x, 0.24, 0.7, 0.04, INK); s.rect(x + 0.18, 0.55, 0.34, 0.3, '#ffffff'); s.ell(x + 0.14, 1.28, 0.1, 0.1, INK); s.ell(x + 0.56, 1.28, 0.1, 0.1, INK); }); });
export const bench = texture(1.8, 0.95, 36, (s, w) => { for (const y of [0.05, 0.22, 0.48]) s.rect(0, y, w, 0.11, '#b9743f'); for (const x of [0.15, w - 0.23]) s.rect(x, 0.05, 0.08, 0.9, '#4a4654'); });
export const lady = texture(0.9, 1.75, 40, (s) => { s.rect(0.3, 1.2, 0.13, 0.45, '#d9b394'); s.rect(0.48, 1.2, 0.13, 0.45, '#d9b394'); s.rect(0.26, 1.64, 0.2, 0.1, INK); s.rect(0.47, 1.64, 0.2, 0.1, INK); s.poly([[0.28, 0.4], [0.64, 0.4], [0.72, 1.3], [0.2, 1.3]], '#7b4f8f'); s.rect(0.16, 0.46, 0.13, 0.46, '#64407a'); s.rect(0.62, 0.46, 0.13, 0.46, '#64407a'); s.ell(0.46, 0.22, 0.14, 0.17, '#f0c7a4'); s.ell(0.46, 0.12, 0.19, 0.13, '#b9b3c4'); s.rect(0.4, 0.21, 0.03, 0.04, INK); s.rect(0.51, 0.21, 0.03, 0.04, INK); s.rect(0.66, 0.95, 0.22, 0.3, '#f4f1ea'); s.rect(0.7, 0.85, 0.05, 0.12, '#e0a85a'); });

// Trees: limes in light spring green, and a birch
export const birch = texture(3.6, 9, 15, (s) => { s.rect(1.7, 2, 0.26, 7, '#f4f1ea'); for (let i = 0; i < 12; i++) s.rect(1.7 + (i % 2) * 0.13, 4 + i * 0.42, 0.13, 0.08, INK); for (const [x, y, r] of [[1.8, 1.4, 1.1], [1.1, 2.8, 1], [2.6, 2.7, 0.95], [1.8, 3.8, 1.3], [0.9, 4.4, 0.7], [2.8, 4.4, 0.7]]) s.ell(x, y, r, r, '#6fae52'); for (let i = 0; i < 60; i++) { const x = 0.4 + rnd(i) * 2.8; s.rect(x, 1 + rnd(i + 40) * 3.6, 0.08, 0.5, i % 2 ? '#a5d66e' : '#5f9f45'); } });

// Ground
const CH = 26;
export const track = texture(6, 6, CH, (s, w, h) => { s.rect(0, 0, w, h, '#a39c9f'); for (let i = 0; i < 700; i++) s.rect(rnd(i) * w, rnd(i + 999) * h, 2 / CH, 1 / CH, i % 2 ? '#b3acae' : '#8f888c'); for (let y = 0; y < h; y += 0.75) for (const x of [0.2, 3.3]) s.rect(x, y, 2.5, 0.24, '#8a7a72'); for (const c of [1.45, 4.55]) for (const d of [-0.72, 0.72]) { s.rect(c + d - 0.08, 0, 0.16, h, '#5d5768'); s.rect(c + d - 0.03, 0, 0.06, h, '#d6d3e0'); } });
export const lane = texture(3.3, 8, CH, (s, w, h) => { s.rect(0, 0, w, h, '#85839a'); for (let i = 0; i < 380; i++) s.rect(rnd(i) * w, rnd(i + 999) * h, 2 / CH, 1 / CH, i % 2 ? '#918fa6' : '#7a788f'); s.rect(0.6, 1.2, 1.3, 0.9, '#77758c'); s.rect(0.1, 0, 0.1, h, '#f4f1ea'); });
export const paving = texture(2, 2, CH, (s) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { s.rect(x / 2, y / 2, 0.5, 0.5, '#a8a2a8'); s.rect(x / 2 + 1 / CH, y / 2 + 1 / CH, 0.46, 0.46, rnd(x + y * 8) > 0.6 ? '#cbc5c8' : '#c0babe'); } });

/** All around: spring air, clouds, far flats, and the towers of the centre at the end of the street. */
export const SKY = { ppd: 5.6875, top: 62 };
export const sky = texture(360, SKY.top, SKY.ppd, (s, w, h) => {
  const air = ['#6aa9e0', '#86bbe9', '#a5cff0', '#c3e0f6', '#dfecf3', '#f4eee0'];
  s.air(air);
  s.at(w / 2, h, 1, () => {
    const cloud = (x, y, k) => { for (const [dx, dy, r] of [[-7, 0, 3], [-3, -1.6, 4], [2, -2.4, 4.8], [7, -0.6, 3.4], [11, 0.4, 2]]) s.ell(x + dx * k, y + dy * k, r * k, r * k * 0.8, '#ffffff'); s.rect(x - 10 * k, y + 0.6 * k, 23 * k, 2 * k, '#dfeaf6'); };
    [[-150, -34, 1.1], [-104, -46, 0.9], [-60, -38, 1], [-18, -27, 0.8], [16, -40, 1], [48, -32, 1], [92, -43, 1.1], [132, -34, 0.9], [168, -45, 1]].forEach((c) => cloud(...c));
    for (let x = -180; x < 180; x += 2.9) { const y = 0.9 + rnd(x + 7) * 1.7; s.rect(x, -y, 2.6, y, rnd(x) > 0.5 ? '#c3cedb' : '#d9d3cf'); for (let k = 0.4; k < y; k += 0.6) s.rect(x + 0.3, -y + k, 2, 0.2, '#a5b4c6'); }
    const tower = (x, W, H, c, d) => { s.rect(x, -H, W, H, c); s.rect(x + W * 0.65, -H, W * 0.35, H, d); for (let y = 0.5; y < H - 0.3; y += 0.55) s.rect(x + 0.18, -y, W - 0.36, 0.18, d); };
    tower(-9.4, 1.5, 4.2, '#9fb9d3', '#86a1be'); tower(-7.2, 1.1, 5.6, '#b4c9dc', '#94adc8'); tower(-5.4, 1.4, 4.7, '#8ea9c6', '#7590b0'); tower(-3.2, 1, 6.6, '#a8c1d8', '#87a2c0'); s.rect(-2.8, -8.4, 0.18, 1.9, '#87a2c0'); tower(5, 1.2, 4.6, '#a8c1d8', '#87a2c0'); tower(7, 1.6, 3.6, '#b4c9dc', '#94adc8');
    const wall = '#e8d3b4', low = '#c4a888', pin = '#a98c70'; // the palace
    for (const [W, y0, y1] of [[5, 0, 1.9], [3.4, 1.9, 2.8], [1.9, 2.8, 5.7], [1.5, 5.7, 6.4], [1, 6.4, 7.1]]) { s.rect(1.2 - W / 2, -y1, W, y1 - y0, wall); s.rect(1.2 + W / 2 - W * 0.24, -y1, W * 0.24, y1 - y0, low); s.rect(1.2 - W / 2, -y1, W, 0.18, '#fff0d4'); }
    for (const x of [0.55, 0.9, 1.25, 1.6]) s.rect(x, -5.4, 0.18, 2.5, pin); for (const x of [-1.1, 3.1]) { s.rect(x, -2.5, 0.5, 0.7, wall); s.rect(x + 0.16, -3, 0.18, 0.5, low); } for (const x of [0.3, 1.9]) s.rect(x, -6.1, 0.18, 0.5, low);
    s.poly([[0.8, -7.1], [1.6, -7.1], [1.28, -8.2], [1.12, -8.2]], low); s.rect(1.1, -9.9, 0.18, 1.9, pin);
  });
});
