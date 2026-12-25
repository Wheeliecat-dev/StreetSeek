// Halytska, a street without cars in the old centre of Ivano-Frankivsk, in May. x is right, z runs to the town hall (roughly north west). Metres.
import { INK, THIN, rnd } from '../gfx.mjs';
import { face, kit, plant, texture } from '../common.mjs';
import { car as paint, cat, lime, parking, sitter, skyline } from '../parts.mjs';
import { cars } from '../cars.mjs';
import * as S from '../street.mjs';
import * as L from '../landmarks.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const K = kit(), { quads, sprites, solid, quad, put, box, floor, sprite, flock } = K, car = parking(K);
export { quads, sprites, solid }; export const { tick } = K;
const X = 6.6, FROM = -66, TO = 84;

const f = (o) => S.facade({ w: 12, n: 4, floors: 3, ground: 4.3, floor: 3.7, win: [1.1, 2], roof: '#9c5a4c', ...o });
const list = [f({ wall: '#f0cf8f', low: '#dcb872', seed: 2, doorC: '#4a5f48' }), f({ wall: '#b9d2c0', low: '#a0bca9', seed: 7, w: 10, n: 3, floors: 2, doorC: '#6d4035' }), f({ wall: '#e9b8a4', low: '#d59f8a', seed: 11, w: 13, n: 5, door: 2 }), f({ wall: '#e6dcc6', low: '#cfc3aa', seed: 17, w: 11, doorC: '#3f5a7a' }), f({ wall: '#b8c8dc', low: '#a0b2c9', seed: 23, w: 10, n: 3, doorC: '#6d4035' }), f({ wall: '#e8c4b4', low: '#d2aa99', seed: 29, w: 12, floors: 2, door: 0 }), f({ wall: '#d8cfa0', low: '#c2b888', seed: 35, w: 9, n: 3, doorC: '#7a2f3a' })];
const iron = texture(2.4, 1, 34, (s, w, h) => { s.rect(0, 0, w, 0.08, INK); s.rect(0, h - 0.1, w, 0.1, INK); for (let x = 0; x < w; x += 0.3) { s.rect(x, 0, 0.05, h, INK); s.ring(x + 0.17, 0.35, 0.11, 0.04, INK); s.ring(x + 0.17, 0.65, 0.11, 0.04, INK); } });
S.row(K, 'R', X, FROM, TO, list, { each: (P, h, i) => { if (h.floors !== 2 && i % 2 === 0) box(P, iron, h.w / 2 - 1.2, 4.45, 2.4, 1, 0.02, 0.95, 1, { clue: 'houses', top: S.flat('#c9c4cc') }); } });
S.row(K, 'L', -X, FROM, TO, list, { first: 3, each: (P, h, i) => { if (i % 2) box(P, iron, h.w / 2 - 1.2, 4.45, 2.4, 1, 0.02, 0.95, 0.88, { clue: 'houses', top: S.flat('#c9c4cc') }); } });
S.close(K, TO + 34, -42, [1, 4, 6, 2, 0, 5, 3, 1].map((i) => list[i])); S.close(K, FROM - 8, -30, [0, 4, 2, 6, 3].map((i) => list[i]), undefined, true);
L.stand(K, L.ratusha, 0.6, TO + 18, 'tower', { k: 1.15 });

// Right: cafe, beer cellar. Left: restaurant, craft shop
S.shop(K, 'R', X, 2, 6, { name: "КАВ'ЯРНЯ", back: '#6d4035', ink: '#ffe9c4', clue: 'coffee', awning: '#c4505c', show: S.goods(['#c98a4e', '#ffffff', '#e4525c', '#6d4035'], 0.15, 0.1) });
S.shop(K, 'R', X, 18, 6.4, { name: 'СТАНИСЛАВІВ', back: '#3b3230', ink: '#e8c25a', clue: 'cellar', show: (s, w) => { S.bottles(s, w); s.ell(w * 0.55, 1.6, 0.75, 0.6, '#8a5a34'); s.ell(w * 0.55, 1.6, 0.6, 0.47, '#b07a48'); for (const y of [1.3, 1.62, 1.92]) s.rect(w * 0.55 - 0.6, y, 1.2, 0.05, '#3b3230'); } });
S.shop(K, 'L', -X, 4, 6.6, { name: 'КОЛИБА', back: '#7a4a2c', ink: '#ffe9c4', clue: 'food', show: S.counter('#5b3a2c', '#f0c7a4', (s, w) => { for (let x = 0.35; x < w; x += 0.24) for (const [a, b, c] of [[0, 0, '#e4323c'], [0.08, 0.08, INK], [0, 0.16, '#e4323c']]) s.rect(x + a, 1.72 + b, 0.08, 0.08, c); }) });
S.shop(K, 'L', -X, 24, 6, { name: 'СУВЕНІРИ', back: '#2f5f8f', ink: '#ffe48a', show: S.goods(['#e4323c', '#3b3848', '#4c9b57', '#ffc52e'], 0.16, 0.13) });
{ box(face.S(2.6, -6.3, -4.85), S.menu([['БАНОШ'], ['165₴', 1], ['ДЕРУНИ'], ['140₴', 1], ['УЗВАР 45₴']]), 0, 0.05, 1.45, 1.32, -0.06, 0, 1, { clue: 'menu', side: S.flat('#8a5a34'), top: S.flat('#8a5a34') }); solid.push([-6.3, -4.85, 2.5, 2.7]); }
box(face.R(X, 11, 16), S.sign(2.9, 0.66, 40, '#23509a', '#ffffff', [['ВУЛ. ГАЛИЦЬКА', 8, '#ffffff']]), 1.2, 3.2, 2.9, 0.66, 0.02, 0.08, 1, { clue: 'sign', side: S.flat('#ffffff'), top: S.flat('#ffffff') });
{ const door = texture(2.3, 3.6, 40, (s, w, h) => { s.rect(0, 0, w, h, '#e9dfca'); s.ell(w / 2, 1.15, 1, 1, '#4a3230'); s.rect(0.15, 1.15, 2, h, '#4a3230'); for (let i = 0; i < 6; i++) { const a = Math.PI * (i + 0.5) / 6; s.poly([[w / 2, 1.12], [w / 2 - Math.cos(a - 0.22) * 0.88, 1.12 - Math.sin(a - 0.22) * 0.88], [w / 2 - Math.cos(a + 0.22) * 0.88, 1.12 - Math.sin(a + 0.22) * 0.88]], ['#e4525c', '#ffc52e', '#4c9b57', '#3f7fd0', '#ffc52e', '#e4525c'][i]); } for (const x of [0.24, 1.2]) { s.rect(x, 1.24, 0.86, 2.3, '#2f7a63'); s.rect(x + 0.1, 1.36, 0.66, 0.95, '#a9d0c4'); s.ring(x + 0.43, 1.83, 0.26, 0.05, '#2f7a63'); s.rect(x + 0.1, 2.45, 0.66, 0.95, '#25624f'); s.ell(x + 0.43, 2.92, 0.22, 0.32, '#3f9478'); s.ell(x + 0.43, 2.92, 0.1, 0.16, '#25624f'); } s.rect(1.02, 2.2, 0.06, 0.3, '#f2c84a'); s.rect(1.22, 2.2, 0.06, 0.3, '#f2c84a'); }); put(face.L(-X, 13), door, 1.6, 0.02, 2.3, 3.6, 0.07, { clue: 'door', light: 0.96 }); }
// Poster pillar and iron tree
{ const t = S.sign(1.7, 1.9, 40, '#ffffff', '#3b3848', [['ГОВЕРЛА', 6, '#23509a'], ['БУКОВЕЛЬ', 19, '#23509a'], ['ЩОДНЯ 7:30', 64, INK, 1, THIN]], (s) => { s.rect(0.05, 0.78, 1.6, 0.76, '#a9d4f0'); s.poly([[0.05, 1.54], [0.5, 1.05], [0.85, 0.84], [1.2, 1.1], [1.65, 1.54]], '#4c9b57'); s.poly([[0.68, 0.95], [0.85, 0.84], [1.02, 0.96], [0.9, 1.02]], '#ffffff'); s.poly([[0.05, 1.54], [0.35, 1.3], [0.8, 1.54]], '#35703e'); }); S.twoSided(K, t, 3.6, 13, 0.7, 1.7, 1.9, 'poster', 2); }
{ const t = texture(2.6, 3.4, 34, (s) => { const c = '#33313d', d = '#6d6b7a'; s.rect(0.7, 3.2, 1.2, 0.2, '#8d8790'); s.bend([[1.3, 3.2], [1.2, 2.4], [1.35, 1.5]], 0.16, c); for (const [x, y] of [[0.35, 1.2], [0.7, 0.6], [1.35, 0.3], [2, 0.6], [2.3, 1.25], [0.6, 1.8], [2.1, 1.85]]) { s.bend([[1.3, 2.2], [(x + 1.3) / 2, y + 0.7], [x, y]], 0.07, c); for (const [a, b] of [[-0.18, 0.02], [0.18, 0.02], [0, -0.17], [-0.1, 0.18], [0.12, 0.18]]) { s.ell(x + a, y + b, 0.13, 0.08, c); s.rect(x + a - 0.05, y + b - 0.02, 0.08, 0.03, d); } } for (const [x, y] of [[1.75, 1.15], [0.95, 1.35]]) { s.ell(x, y, 0.17, 0.1, '#b0603c'); s.ell(x + 0.15, y - 0.09, 0.07, 0.07, '#b0603c'); s.line(x - 0.12, y, x - 0.32, y + 0.08, 0.06, '#b0603c'); } }); S.post(K, t, -1.6, 14.5, 2.6, 3.4, 'forged', 0.5, 0.02); }

const setts = S.pave('#b3a9a6', '#a69c9a', '#8a8083', 0.5, 0.5), strip = S.pave('#c98d7a', '#bb7f6d', '#9a6658', 0.5, 0.25);
floor(setts, -X, X, FROM - 8, TO, 0.02, 3, 3); for (const x of [-3.4, 2.6]) floor(strip, x, x + 0.8, FROM - 8, TO, 0.035, 3, 3); floor(setts, -44, 48, TO, TO + 34, 0.02, 3, 3); floor(S.flat('#a59b9a'), -90, 90, TO + 34, TO + 160, -0.1, 50, 50);
export const groundAt = () => 0.03;

// Tables, flowers, lanterns, trees, the van
const table = texture(1, 0.8, 40, (s) => { s.rect(0.05, 0, 0.9, 0.09, '#8a5a34'); s.rect(0.46, 0.09, 0.08, 0.6, INK); s.rect(0.25, 0.7, 0.5, 0.07, INK); }), cup = texture(0.5, 0.2, 40, (s) => { s.rect(0.05, 0.04, 0.14, 0.16, '#ffffff'); s.rect(0.3, 0.04, 0.14, 0.16, '#ffffff'); }), umbrella = (c) => texture(3, 2.7, 30, (s) => { s.rect(1.46, 0.3, 0.08, 2.4, '#8d8790'); s.poly([[0, 0.8], [1.5, 0], [3, 0.8]], c); s.poly([[1, 0.8], [1.5, 0], [2, 0.8]], '#fff4e0'); for (let i = 0; i < 6; i++) s.rect(i * 0.5, 0.8, 0.5, 0.14, i % 2 ? '#fff4e0' : c); });
for (const [x, z, c, clue] of [[4.7, 3.6, '#c4505c', 'coffee'], [4.7, 6.8, '#c4505c', 'coffee'], [-4.8, 6, '#7a4a2c', 'food'], [-4.8, 9.2, '#7a4a2c', 'food']]) { sprite(umbrella(c), x, 0.02, z + 0.2, 3, 2.7, { clue }); sprite(table, x, 0.02, z, 1, 0.8, { clue }); sprite(cup, x, 0.8, z, 0.5, 0.2, { clue }); solid.push([x - 1, x + 1, z - 0.6, z + 0.6]); }
[[4.1, 3.4, '#5f8fc0', '#5b3a2c'], [5.3, 3.4, '#e8d6b4', '#d9b36a'], [5.3, 6.6, '#7a5c94', '#262531'], [-5.4, 5.8, '#5f8f6a', '#8a4a1f'], [-4.2, 9, '#c4505c', '#5b3a2c'], [-5.4, 9, '#3b3848', '#b9b1b0']].forEach(([x, z, a, b]) => sprite(sitter(a, b), x, 0.04, z, 0.7, 1.3));
const lantern = texture(0.9, 4, 32, (s) => { s.rect(0.41, 0.9, 0.09, 3.1, INK); s.rect(0.3, 3.7, 0.31, 0.3, INK); s.poly([[0.25, 0.3], [0.65, 0.3], [0.57, 0.9], [0.33, 0.9]], '#fff3c0'); s.rect(0.2, 0.22, 0.5, 0.1, INK); s.poly([[0.25, 0.22], [0.65, 0.22], [0.45, 0]], INK); for (const x of [0.15, 0.75]) { s.ell(x, 1.5, 0.15, 0.13, '#ff6f7d'); s.ell(x, 1.58, 0.13, 0.08, '#4c9b57'); } });
for (const [x, z] of [[-3, -4], [3, 10.4], [-3, 20], [3, 30], [-3, 42], [3, 54]]) S.post(K, lantern, x, z, 0.95, 4.2, undefined, 0.2, 0.02); for (const [x, z] of [[-5.6, 1], [5.8, 9.2], [5.8, 17], [-5.6, 18], [-5.6, 31]]) S.post(K, plant, x, z, 0.9, 1.5, undefined, 0.3, 0.02); for (const [x, z] of [[-4.6, 36], [4.6, 40], [-4.6, 52], [4.6, 60], [-4.7, -12]]) { sprite(lime, x, 0, z, 3.8, 5.6); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); }
const plate = (t) => S.eu('UA', t); const [van, hatch] = cars([['van', 'white'], ['hatch', 'blue']]); car(van, 4.1, -5.6, 1, 0.02, plate('AT 4718 KX')); car(hatch, -6.1, 41, -1, 0.02, plate('AT 2093 EH')); car(paint('#b5323f', '#8c2230'), 4.4, 47, -1, 0.02); sprite(cat, -5.8, 0.03, 12.2, 0.7, 0.6);
S.crowd(K, [[0, 1.6, 6, 60, 22, -1, 1.1, 0.02], [1, 0.6, -20, 12, 2, 1, 1.1, 0.02], [2, -0.4, 17, 70, 40, -1, 1.2, 0.02], [3, 1.2, 25, 70, 30, 1, 0.9, 0.02], [4, -2.4, 22, 60, 26, 1, 1, 0.02], [5, 0, -40, -14, -30, 1, 1.1, 0.02], [1, 2, 14, 50, 34, -1, 1, 0.02]]);
export const pigeons = flock([[0.4, 8, 0.02], [1, 8.6, 0.02], [-0.3, 9.3, 0.02], [1.4, 9.6, 0.02], [0.2, 26, 0.02]]);
export const areas = [[-X + 0.5, X - 0.5, -13, 38]];
export const START = { x: 1, z: -8, yaw: -0.02, pitch: 0.1 };
export const SKY = { tex: skyline(['#6fa8de', '#8cbce6', '#abd0ec', '#cbe2f0', '#e6eef0'], ['#ffffff', '#d3dcea'], (s) => { for (let i = 0; i < 90; i++) s.rect(-180 + i * 4, -1 - rnd(i) * 1.5, 4, 3, i % 2 ? '#8fb0a8' : '#9ab9ae'); }), top: 62, below: '#a59b9a', clue: { id: 'none', az: [0, 0], el: [0, 0] } };
