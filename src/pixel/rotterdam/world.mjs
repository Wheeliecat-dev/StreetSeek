// The Schiedamsedijk along the Leuvehaven in Rotterdam, in May. x is right (west), z runs south to the Erasmus Bridge. Metres.
import { BOLD, INK, THIN, rnd } from '../gfx.mjs';
import { face, kit, plant, texture } from '../common.mjs';
import { cyclist, lamp, lime, parking, shelter, sitter, skyline } from '../parts.mjs';
import { cars } from '../cars.mjs';
import * as S from '../street.mjs';
import * as L from '../landmarks.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const K = kit(), { quads, sprites, solid, quad, put, box, floor, dark, sprite, flock, stroll } = K, car = parking(K);
export { quads, sprites, solid }; export const { tick } = K;
const X = 13, FROM = -70, TO = 150, QUAY = -12, WATER = -2.2;

// Blocks from after the war, all on the right
const m = (o) => S.facade({ w: 16, n: 5, ground: 4.4, floor: 3.2, modern: true, ...o });
const list = [m({ floors: 5, wall: '#d9d3cb', low: '#8fb0ac', trim: '#f1ede4', seed: 3, door: 4 }), m({ floors: 7, wall: '#a86a55', low: '#c98d72', trim: '#e6ddd0', seed: 8, w: 14, n: 4 }), m({ floors: 4, wall: '#c8cdd2', low: '#e3b54a', trim: '#f4f4f0', seed: 14, w: 18, n: 6 }), m({ floors: 9, wall: '#6d7a8a', low: '#55616f', trim: '#c9d2da', seed: 20, w: 15 }), m({ floors: 6, wall: '#cbb59c', low: '#a5907a', trim: '#efe6d8', seed: 25 })];
S.row(K, 'R', X, FROM, TO, list, { clue: 'flats', deep: 12, each: (P, f, i, z) => { if (i % 2 === 0 && z > -40 && z < 70) for (let u = 1; u < f.w - 3; u += 3.2) for (let k = 0; k < (f.body - 5.3) / 3.2 - 0.5; k++) box(P, S.flat('#e9e6e0'), u, 4.45 + k * 3.2, 2.4, 0.9, 0.02, 1, 0.97, { clue: 'flats' }); } });
S.close(K, FROM - 14, -60, [1, 3, 0, 4, 2, 1].map((i) => list[i]), { clue: 'flats', light: 0.92 }, true);
S.row(K, 'L', -64, -80, 190, list, { clue: 'flats', first: 2, light: 0.94, deep: 12 });
L.stand(K, L.swan, -14, 330, 'bridge', { k: 1.75, y: -2 });

// Snack bar, corner shop, sign, flag
S.shop(K, 'R', X, 0, 7, { name: 'SNACKBAR DE HAVEN', back: '#e4323c', ink: '#ffffff', clue: 'snack', show: S.counter(INK, '#c98a5c', (s, w) => { s.rect(0.62, 0.3, 0.05, 1.2, '#c9c4cc'); s.poly([[0.42, 0.45], [0.88, 0.45], [0.76, 1.35], [0.54, 1.35]], '#a8623c'); for (let i = 0; i < 5; i++) s.rect(0.46 + i * 0.02, 0.55 + i * 0.16, 0.36 - i * 0.04, 0.05, '#7a4028'); s.text(BOLD, 'KAPSALON', w / 2 + 0.3, 1.72, '#ffe48a', 2 / 30, 0.5); }) });
S.shop(K, 'R', X, 16, 6, { name: 'FIETSEN', back: '#23406a', ink: '#ffffff', show: S.goods(['#3b3848', '#e4525c', '#3b3848', '#3f6fa3'], 0.17, 0.17) });
S.shop(K, 'R', X, 29, 6, { name: 'KOFFIE', back: '#2f5f48', ink: '#fff4e0', show: S.counter('#d9b36a') });
{ box(face.S(-1, 10.2, 11.65), S.menu([['KAPSALON'], ['9,50 €', 1], ['PATAT 4,00'], ['KROKET'], ['2,75 €', 1]]), 0, 0.14, 1.45, 1.32, -0.06, 0, 1, { clue: 'menu', side: S.flat('#8a5a34'), top: S.flat('#8a5a34') }); solid.push([10.2, 11.65, -1.1, -0.9]); }
box(face.R(X, 8, 13), S.sign(3.1, 0.6, 40, '#23509a', '#ffffff', [['SCHIEDAMSEDIJK', 7, '#ffffff']]), 1, 3.1, 3.1, 0.6, 0.02, 0.08, 1, { clue: 'sign', side: S.flat('#ffffff'), top: S.flat('#ffffff') });
{ const t = texture(2, 1.3, 30, (s, w, h) => { s.rect(0, 0, w, h, '#2f9f57'); s.rect(0, h / 3, w, h / 3, '#ffffff'); }); for (const z of [23, 26.8]) S.hang(K, t, face.R(X, z, z + 4), 2, 4.9, 2, 1.3, 'flag'); }
{ const arrow = (t, y) => [t, y, '#ffffff', 1, BOLD, 16], t = S.sign(2.6, 1.5, 40, '#2458a8', '#ffffff', [arrow('MAASTUNNEL', 8), arrow('EUROMAST', 25), arrow('CENTRUM', 42)], (s) => { for (const y of [0.33, 0.755, 1.18]) { s.rect(0.17, y - 0.1, 0.05, 0.25, '#ffffff'); s.poly([[0.08, y - 0.05], [0.31, y - 0.05], [0.195, y - 0.19]], '#ffffff'); } }); S.twoSided(K, t, 7.4, 14, 2.5, 2.6, 1.5, 'ways', 2); }

// Road with tracks, red lane, pavement, quay
const road = S.asphalt(11, (s, h) => { for (const x of [-4.3, -2.85, -1.3, 0.15]) s.rect(5.5 + x, 0, 0.09, h, '#c9c4cc'); for (let y = 0; y < h; y += 3) s.rect(6.3 + 2.8, y, 0.12, 1.4, '#eceaf0'); }), lane = texture(1.9, 6, 24, (s, w, h) => { s.rect(0, 0, w, h, '#b0584e'); for (let i = 0; i < 160; i++) s.rect(rnd(i) * w, rnd(i + 99) * h, 0.08, 0.04, i % 2 ? '#bd665b' : '#9f4c44'); s.rect(0, 0, 0.06, h, '#eceaf0'); }), slab = S.pave('#bcb8ba', '#b1adb0', '#97929c', 0.6, 0.6), stone = S.pave('#a89f9c', '#9c9392', '#837b80', 0.75, 0.5);
floor(road, -5.5, 5.5, FROM - 14, TO + 40, 0, 11, 6); floor(lane, 5.5, 7.4, FROM - 14, TO + 40, 0.06, 1.9, 6, { clue: 'path' }); floor(slab, 7.4, X, FROM - 14, TO + 40, 0.12, 3, 3); floor(stone, QUAY, -5.5, FROM - 14, TO + 40, 0.12, 3, 3);
for (const [x, y0, y1] of [[-5.5, 0, 0.12], [5.5, 0, 0.06], [7.4, 0.06, 0.12]]) quad(S.flat('#d3ced2'), [[x, y1, FROM], [x, y1, TO], [x, y0, TO], [x, y0, FROM]], { light: 0.9, flat: 1 });
const mark = texture(1.1, 1.7, 30, (s) => { for (const y of [0.35, 1.3]) s.ring(0.55, y, 0.3, 0.07, '#ffffff'); s.line(0.55, 0.35, 0.35, 0.8, 0.07, '#ffffff'); s.line(0.55, 1.3, 0.35, 0.8, 0.07, '#ffffff'); s.rect(0.15, 0.3, 0.4, 0.07, '#ffffff'); }); for (const z of [-5, 9, 24, 40]) quad(mark, [[5.95, 0.08, z + 1.7], [7.05, 0.08, z + 1.7], [7.05, 0.08, z], [5.95, 0.08, z]], { clue: 'path', flat: 1 });
const water = texture(14, 14, 10, (s) => { s.rect(0, 0, 14, 14, '#5b7f98'); for (let i = 0; i < 90; i++) s.rect(rnd(i) * 14, rnd(i + 90) * 14, 0.9 + rnd(i + 5) * 1.6, 0.14, ['#7597ae', '#4d7088', '#a9c4d2', '#7597ae'][i % 4]); });
floor(water, -64, QUAY, FROM - 14, TO + 40, WATER, 14, 14, { flat: undefined }); floor(water, -200, 200, TO + 40, TO + 260, WATER, 14, 14, { flat: undefined }); floor(S.flat('#a89f9c'), X, 90, TO, TO + 40, 0.05, 50, 50);
quad(S.flat('#8f8788'), [[QUAY, 0.12, FROM], [QUAY, 0.12, TO + 40], [QUAY, WATER, TO + 40], [QUAY, WATER, FROM]], { light: 0.8 }); quad(S.flat('#8f8788'), [[-12, 0.12, TO + 40], [90, 0.12, TO + 40], [90, WATER, TO + 40], [-12, WATER, TO + 40]]);
for (let z = -12; z < 80; z += 7) { sprite(texture(0.5, 0.6, 30, (s) => { s.rect(0.12, 0.15, 0.26, 0.45, INK); s.rect(0.03, 0.05, 0.44, 0.16, '#3b3848'); }), QUAY + 0.5, 0.12, z, 0.5, 0.6); }
export const groundAt = (x) => (x > 7.4 || x < -5.5 ? 0.12 : x > 5.5 ? 0.07 : 0.02);

// Tram, stop, wires
{ const t = S.wagon({ modern: true, len: 30, body: '#e6e8ea', low: '#4fa05a', band: '#262c3a', head: '3 BEVERWAARD', num: '3', label: 'RET' }); S.vehicle(K, t, -4.8, 26, { clue: 'tram' }); const P = face.L(-9.4, 12); put(P, shelter, 0, 0.12, 4, 2.3, 0, { light: 0.92 }); quad(S.flat('#5d5768'), [[-9.5, 2.5, 16.1], [-7.9, 2.58, 16.1], [-7.9, 2.58, 11.9], [-9.5, 2.5, 11.9]]); solid.push([-9.6, -9.2, 12, 16]);
  for (const x of [-3.6, -0.6]) quad(S.flat('#3b3848'), [[x - 0.03, 5.6, TO + 40], [x + 0.03, 5.6, TO + 40], [x + 0.03, 5.6, FROM], [x - 0.03, 5.6, FROM]]); for (let z = -18; z < 130; z += 24) { quad(S.flat('#3b3848'), [[-6.4, 5.8, z], [7.8, 5.8, z], [7.8, 5.76, z], [-6.4, 5.76, z]]); for (const x of [-6.4, 7.8]) { box(face.S(z, x - 0.08, x + 0.08), S.flat('#6d7a8a'), 0, 0.1, 0.16, 7, -0.08, 0.08, 0.95); solid.push([x - 0.15, x + 0.15, z - 0.15, z + 0.15]); } } }
// Harbour: cranes, a tug and the water taxi
const crane = (c) => texture(14, 18, 16, (s) => { const d = '#3b3848'; for (const x of [2.6, 7.4]) { s.rect(x, 11, 0.5, 7, d); s.line(x + 0.2, 17.6, x === 2.6 ? 7.4 : 2.8, 11.4, 0.18, d); } s.rect(2.2, 10.4, 6.1, 0.8, d); s.rect(3, 6.8, 4.2, 3.6, c); s.rect(3, 9.6, 4.2, 0.8, d); s.poly([[2.7, 6.8], [7.5, 6.8], [5.1, 5.6]], d); for (const x of [3.5, 5.6]) { s.rect(x, 7.6, 1.2, 1.2, '#a9c4d8'); } for (const o of [0, 0.7]) s.line(6.6 + o, 9.4, 12.9, 0.8 + o * 0.2, 0.2, d); for (let i = 0; i < 9; i++) s.line(6.8 + i * 0.68, 9 - i * 0.92, 7.6 + i * 0.6, 8.6 - i * 0.88, 0.1, d); s.line(5.1, 5.6, 12.9, 0.8, 0.1, d); s.rect(12.8, 0.8, 0.07, 8, d); s.rect(12.65, 8.8, 0.4, 0.5, '#e3b54a'); });
[['#c9a23c', -9.4, 44], ['#5f8f9f', -9.2, 66], ['#a8584a', -9.4, 90]].forEach(([c, x, z]) => { sprite(crane(c), x, 0.12, z, 14, 18, { clue: 'cranes' }); solid.push([x - 1.5, x + 1.5, z - 1, z + 1]); });
{ const hull = (w) => texture(w, 3, 24, (s, _, h) => { s.rect(0, 1.7, w, 1.3, '#2c3a44'); s.rect(0, 2.6, w, 0.4, '#8f3044'); s.rect(0, 1.6, w, 0.14, '#ffffff'); s.rect(w * 0.25, 0.1, w * 0.4, 1.55, '#f4f1ea'); for (let x = w * 0.28; x < w * 0.6; x += 0.8) s.rect(x, 0.4, 0.55, 0.55, '#3d5876'); }); S.vehicle(K, { w: 4, len: 14, side: hull(14), front: hull(4), rear: hull(4), top: S.flat('#c9b89a') }, -20, 8, { h: 3, y: WATER, solid: false }); S.vehicle(K, { w: 4.5, len: 20, side: hull(20), front: hull(4.5), rear: hull(4.5), top: S.flat('#a8584a') }, -34, 40, { h: 3.4, y: WATER, solid: false });
  const y = texture(6, 1.9, 40, (s, w, h) => { s.rect(0, 1, w, 0.9, INK); s.rect(0, 1, w, 0.16, '#ffc52e'); s.rect(1.2, 0.1, 3.9, 0.95, '#ffc52e'); for (let x = 1.35; x < 4.6; x += 1.25) s.rect(x, 0.25, 1.05, 0.55, '#3d5876'); s.text(BOLD, 'TAXI', 3, 1.32, '#ffc52e', 2 / 40, 0.5); }), e = texture(2.2, 1.9, 40, (s, w, h) => { s.rect(0, 1, w, 0.9, INK); s.rect(0, 1, w, 0.16, '#ffc52e'); s.rect(0.15, 0.1, w - 0.3, 0.95, '#ffc52e'); s.rect(0.3, 0.25, w - 0.6, 0.55, '#3d5876'); }); S.vehicle(K, { w: 2.2, len: 6, side: y, front: e, rear: e, top: S.flat('#ffc52e') }, -15.6, 24.5, { h: 1.9, y: WATER, clue: 'taxi', solid: false }); }

// Trees, lamps, cars, bikes, people
for (const [x, z] of [[8.3, 7.8], [8.3, 37], [8.3, 50], [8.3, 64], [8.3, 80], [8.3, -12], [-10.6, -8], [-10.6, 6], [-10.6, 28]]) { sprite(lime, x, 0.1, z, 4.6, 7.2); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); } for (const [x, z] of [[8, 1], [8, 44], [-6, 20]]) S.post(K, lamp, x, z, 1.6, 7);
const [electric, hatch, cross, taxi, estate] = cars([['electric', 'white'], ['hatch', 'red'], ['crossover', 'grey'], ['electric', 'black', { sign: 'TAXI' }], ['estate', 'blue']]), plate = (t) => S.eu('NL', t, '#ffce3a');
car(electric, 3.5, -3, 1, 0.02, plate('ZT-638-P')); car(hatch, 3.6, 12, 1, 0.02, plate('J-904-GH')); car(cross, 3.5, 31, 1, 0.02); car(taxi, 1.2, 58, -1, 0.02); car(estate, -4.6, -30, -1, 0.02);
for (const [i, z] of [[0, 1.6], [1, 3]]) sprite(sitter(['#5f8f6a', '#e8d6b4'][i], ['#262531', '#d9b36a'][i]), 12.2, 0.12, z, 0.7, 1.3, { clue: 'snack' }); solid.push([11.8, 12.9, 1.2, 3.4]); for (const z of [28.4, 35.6]) { sprite(plant, 12.4, 0.12, z, 0.8, 1.3); solid.push([12.2, 12.7, z - 0.2, z + 0.2]); }
S.crowd(K, [[0, 10, -14, 50, 9, -1], [1, 9.6, -10, 60, 26, 1, 1.2], [2, 10.8, 5, 70, 34, -1], [5, -8, -10, 38, 8, 1], [4, -7.2, 10, 60, 30, -1, 1.2], [3, 9.4, 30, 90, 50, -1]]); stroll(cyclist, 6.4, -50, 90, 0.07, { from: 34, dir: -1, speed: 4.2 }); stroll(cyclist, 6.5, -50, 100, 0.07, { from: -20, dir: 1, speed: 3.8 });
export const pigeons = flock([[-8, 2, 0.12], [-7.4, 2.8, 0.12], [-9, 3.4, 0.12], [10.4, 5.4, 0.12]]);
export const areas = [[QUAY + 0.6, 12.6, -13, 40]];
export const START = { x: 8.6, z: -9, yaw: -0.12, pitch: 0.08 };
export const SKY = { tex: skyline(['#7aa5cf', '#94b7d9', '#b1cbe2', '#cddce8', '#e6eaed'], ['#ffffff', '#cdd5e2'], (s) => { for (let i = 0; i < 90; i++) s.rect(-180 + i * 4, -1 - rnd(i) * 1.3, 4, 3, i % 2 ? '#a5b0c2' : '#b0bacb'); for (const [x, w, h] of [[-13, 1.6, 7], [-11, 1.4, 9], [-9.2, 1.5, 8.4], [12, 1.5, 7.6], [14.4, 1.2, 9.6], [17, 1.8, 6]]) { s.rect(x, -h, w, h, '#9dabc0'); s.rect(x + w * 0.6, -h, w * 0.4, h, '#8b9ab1'); for (let y = 0.6; y < h; y += 0.7) s.rect(x, -h + y, w, 0.18, '#b8c3d3'); } }), top: 62, below: '#8f9bab', clue: { id: 'none', az: [0, 0], el: [0, 0] } };
