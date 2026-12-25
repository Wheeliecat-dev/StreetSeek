// Cara Dušana, a tram street in Dorćol in Belgrade, in May. x is right, z runs roughly south east, towards the church. Metres.
import { BOLD, INK, THIN, rnd } from '../gfx.mjs';
import { face, kit, plant, texture } from '../common.mjs';
import { car as paint, cat, lamp, lime, parking, sitter, skyline } from '../parts.mjs';
import { cars } from '../cars.mjs';
import * as S from '../street.mjs';
import * as L from '../landmarks.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const K = kit(), { quads, sprites, solid, quad, put, box, floor, sprite, flock } = K, car = parking(K);
export { quads, sprites, solid }; export const { tick } = K;
const ROAD = 5.6, X = 9.8, FROM = -70, TO = 176, GAP = [52, 98];

const f = (o) => S.facade({ w: 14, n: 5, floors: 5, ground: 4.3, floor: 3.5, win: [1.15, 1.95], roof: '#96594c', trim: '#ddd5c8', ...o });
const list = [f({ wall: '#c9bda6', low: '#b0a48d', seed: 3, doorC: '#4a3a34' }), f({ wall: '#b3aba8', low: '#99918f', seed: 9, w: 12, n: 4, floors: 4 }), f({ wall: '#d6b795', low: '#bd9d7b', seed: 14, w: 15, floors: 5, doorC: '#2f4f48' }), f({ wall: '#c4cbc6', low: '#a9b1ab', seed: 22, w: 13, n: 4, floors: 6, modern: true, trim: '#e2dfd8' }), f({ wall: '#cfa592', low: '#b68b78', seed: 27, w: 12, n: 4, floors: 3, doorC: '#4a3a34' }), f({ wall: '#dccfae', low: '#c2b592', seed: 33, w: 14, doorC: '#6d3530' })];
const cooler = texture(0.9, 0.6, 40, (s, w, h) => { s.rect(0, 0, w, h, '#ece9e4'); s.ell(0.36, 0.3, 0.24, 0.24, '#8d8790'); s.ell(0.36, 0.3, 0.17, 0.17, '#b9b1b0'); s.rect(0.68, 0.1, 0.15, 0.4, '#c9c4cc'); });
const extras = (light) => (P, h, i) => { const b = h.w / (h.w > 13 ? 5 : 4); for (let k = 0; k < 5; k++) { const c = Math.floor(rnd(i * 7 + k) * (h.w / b - 1)), r = Math.floor(rnd(i * 5 + k * 3) * ((h.body - 5) / 3.5)); box(P, cooler, (c + 1) * b - 0.45, 5.1 + r * 3.5, 0.9, 0.6, 0.02, 0.4, light, { clue: 'houses' }); } };
S.row(K, 'R', X, FROM, GAP[0], list.concat(), { each: extras(1) }); S.row(K, 'R', X, GAP[1], TO, list, { first: 3, each: extras(1) }); S.row(K, 'L', -X, FROM, TO, list, { first: 2, each: extras(0.86) });
S.close(K, TO + 14, -40, [1, 3, 0, 5, 2, 4].map((i) => list[i])); S.close(K, FROM - 8, -34, [0, 3, 5, 1, 2].map((i) => list[i]), undefined, true);
// The church stands back from the street, in its own yard
L.stand(K, L.nevsky, 21, 82, 'church', { k: 0.95 }); floor(S.flat('#7fb26a'), X, 60, GAP[0], GAP[1], 0.1, 5, 5); for (const [x, z] of [[12, 95]]) sprite(lime, x, 0.1, z, 4.6, 6.6);
quad(texture(2, 1.1, 30, (s, w) => { s.rect(0, 0.08, w, 0.07, INK); s.rect(0, 0.9, w, 0.07, INK); for (let x = 0.05; x < w; x += 0.2) s.rect(x, 0, 0.05, 1.1, INK); }), [[X + 0.1, 1.25, GAP[1]], [X + 0.1, 1.25, GAP[0]], [X + 0.1, 0.12, GAP[0]], [X + 0.1, 0.12, GAP[1]]], { uv: [15, 1] });

// Shops and signs
S.shop(K, 'R', X, 1, 6, { name: 'ПЕКАРА', back: '#c98a3c', ink: '#4a2f24', clue: 'bakery', show: S.goods(['#d9a04a', '#c17f35', '#e8c27a'], 0.17, 0.08) });
S.shop(K, 'R', X, 16, 6, { name: 'APOTEKA', back: '#f4f1ea', ink: '#2f8f57', clue: 'latin', show: S.goods(['#ffffff', '#4c9b57', '#8fc7e8'], 0.1, 0.13) }); { const c = texture(0.9, 0.9, 30, (s) => { s.rect(0.3, 0, 0.3, 0.9, '#2f9f57'); s.rect(0, 0.3, 0.9, 0.3, '#2f9f57'); }); quad(c, [[8.4, 4.9, 22.2], [9.4, 4.9, 22.2], [9.4, 3.9, 22.2], [8.4, 3.9, 22.2]], { clue: 'latin' }); }
S.shop(K, 'L', -X, 5, 7, { name: 'КАФАНА', back: '#6d3530', ink: '#ffe48a', clue: 'grill', awning: '#b8434a', show: S.counter('#8d8790', '#f0c7a4', (s, w) => s.text(BOLD, 'ЋЕВАПИ', w / 2, 1.7, '#ffe48a', 2 / 30, 0.5)) });
S.shop(K, 'L', -X, 32, 6, { name: 'ЦВЕЋАРА', back: '#3f7f57', ink: '#ffffff', show: S.goods(['#ff6f7d', '#ffc52e', '#ffffff', '#b86bc9'], 0.16, 0.14) });
{ box(face.S(0, 7.7, 9.15), S.menu([['БУРЕК'], ['220 ДИН', 1], ['ЈОГУРТ'], ['90 ДИН', 1]]), 0, 0.14, 1.45, 1.08, -0.06, 0, 1, { clue: 'menu', side: S.flat('#8a5a34'), top: S.flat('#8a5a34') }); solid.push([7.7, 9.15, -0.1, 0.1]); }
box(face.R(X, 9, 14), S.sign(3.2, 0.74, 40, '#23509a', '#ffffff', [['УЛИЦА ЦАРА ДУШАНА', 6, '#ffffff'], ['СТАРИ ГРАД', 19, '#ffffff', 1, THIN]]), 0.9, 3.1, 3.2, 0.74, 0.02, 0.08, 1, { clue: 'sign', side: S.flat('#ffffff'), top: S.flat('#ffffff') });
S.twoSided(K, S.sign(2.5, 0.8, 40, '#7a4a2c', '#ffffff', [['КАЛЕМЕГДАН', 6, '#ffffff'], ['KALEMEGDAN', 19, '#ffffff', 1, THIN]], (s) => { for (const x of [0.12, 2.38]) s.poly([[x - 0.06, 0.62], [x + 0.06, 0.62], [x, 0.5]], '#ffffff'); }), 5.9, 12.6, 2.7, 2.5, 0.8, 'ways', 1);
// Fan paintings on the wall across the street
{ const t = texture(9, 2.4, 24, (s, w, h) => { for (let x = 0; x < 4.4; x += 0.55) s.rect(x, 0, 0.55, h, Math.round(x / 0.55) % 2 ? '#f4f1ea' : '#d8343c'); s.rect(0.2, 0.8, 3.98, 0.85, '#d8343c'); s.text(BOLD, 'ДЕЛИЈЕ', 2.2, 0.88, '#ffffff', 2 / 24 * 0.75, 0.5); for (let x = 4.6; x < w; x += 0.55) s.rect(x, 0, Math.min(0.55, w - x), h, Math.round(x / 0.55) % 2 ? '#f4f1ea' : '#262531'); s.rect(4.75, 0.8, 4.1, 0.85, '#262531'); s.text(BOLD, 'ГРОБАРИ', 6.8, 0.88, '#ffffff', 2 / 24 * 0.75, 0.5); }); put(face.L(-X, 16), t, 1, 0.5, 9, 2.4, 0.07, { clue: 'paint', light: 0.94 }); }
// Kiosk
{ const top = S.sign(2.4, 0.5, 40, '#23509a', '#ffffff', [['ШТАМПА', 5, '#ffffff']]), body = texture(2.4, 2, 30, (s, w, h) => { s.rect(0, 0, w, h, '#e9e4dc'); s.rect(0.15, 0.1, w - 0.3, 1.2, '#3d5876'); for (let i = 0; i < 12; i++) { const x = 0.2 + (i % 6) * 0.34, y = 0.15 + Math.floor(i / 6) * 0.56; if (i === 8 || i === 9) continue; s.rect(x, y, 0.28, 0.46, '#ffffff'); s.rect(x, y, 0.28, 0.12, ['#e4323c', '#23509a', '#ffc52e'][i % 3]); s.rect(x + 0.04, y + 0.17, 0.2, 0.16, '#a9a3ad'); } s.ell(1.05, 1.02, 0.14, 0.17, '#f0c7a4'); s.ell(1.05, 0.88, 0.16, 0.09, '#8d8790'); s.rect(0.1, 1.3, w - 0.2, 0.08, '#8d8790'); s.rect(0, h - 0.2, w, 0.2, '#8d8790'); }), P = face.S(25, 5.9, 8.3), o = { clue: 'kiosk' }; box(P, body, 0, 0.15, 2.4, 2, -2, 0, 0.96, { ...o, top: S.flat('#c9c4cc') }); put(face.N(27, 5.9, 8.3), body, 0, 0.12, 2.4, 2, 0, { ...o, light: 0.88 }); box(P, top, 0, 2.14, 2.4, 0.5, -2.05, 0.2, 1, { ...o, side: S.flat('#23509a'), top: S.flat('#23509a') }); quad(S.flat('#23509a'), [[8.3, 2.64, 27.06], [5.9, 2.64, 27.06], [5.9, 2.14, 27.06], [8.3, 2.14, 27.06]], o); solid.push([5.9, 8.3, 24.8, 27]); }

// Ground, tram, wires
S.ground(K, { road: ROAD, X, from: FROM - 8, to: TO + 14, size: [0, 6], roadTex: S.asphalt(ROAD * 2, (s, h) => { for (const x of [-2.6, -1.15, 1.15, 2.6]) s.rect(ROAD + x - 0.04, 0, 0.09, h, '#c9c4cc'); }), walkTex: S.pave('#b0aaaa', '#a39d9f', '#8a848b', 0.5, 0.5) }); floor(texture(ROAD * 2, 3, 20, (s, w, h) => { for (let x = 0.35; x < w; x += 1) s.rect(x, 0, 0.5, h, '#eceaf0'); }), -ROAD, ROAD, 6, 9, 0.02, ROAD * 2, 3);
export const groundAt = (x) => (Math.abs(x) > ROAD ? 0.12 : 0.02);
S.vehicle(K, S.wagon({ len: 24, body: '#c8333b', low: '#c8333b', band: '#ece6da', head: '2 ПРИСТАН', num: '2', label: 'ГСП', wire: true }), -3.1, 24, { clue: 'tram' });
for (const x of [-1.9, 1.9]) quad(S.flat('#3b3848'), [[x - 0.03, 5.6, TO], [x + 0.03, 5.6, TO], [x + 0.03, 5.6, FROM], [x - 0.03, 5.6, FROM]]); for (let z = -20; z < 130; z += 25) quad(S.flat('#3b3848'), [[-X, 5.8, z], [X, 5.8, z], [X, 5.76, z], [-X, 5.76, z]]);
// Trees, lamps, cars, guests, people
for (const [x, z] of [[6.4, 34], [6.4, 46], [6.4, -13], [-6.4, -4], [-6.4, 18], [-6.4, 30], [-6.4, 44], [-6.4, 60], [6.4, 58]]) { sprite(lime, x, 0.1, z, 4.4, 7); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); } for (const [x, z] of [[6, 3.6], [-6, 14], [6, 40]]) S.post(K, lamp, x, z, 1.6, 7);
const plate = (t) => texture(1.04, 0.22, 88, (s) => { const u = 1 / 88; s.rect(0, 0, 1.04, 0.22, INK); s.rect(u, u, 89.5 * u, 17 * u, '#ffffff'); s.rect(u, u, 19 * u, 17 * u, '#2450a8'); s.text(THIN, 'SRB', 2 * u, 9 * u, '#ffffff', u); s.text(THIN, 'BG', 22 * u, 6 * u, INK, u); s.rect(35 * u, 2 * u, 9 * u, 7 * u, '#d8343c'); s.rect(39 * u, 3 * u, u, 5 * u, '#ffffff'); s.rect(37 * u, 5 * u, 5 * u, u, '#ffffff'); s.text(THIN, 'БГ', 34 * u, 11 * u, INK, u); s.text(THIN, t, 47 * u, 6 * u, INK, u); });
const old = paint('#b8434a', '#983540'), [hatch, estate, city, taxi, cross] = cars([['hatch', 'white'], ['estate', 'silver'], ['city', 'blue'], ['sedan', 'white', { sign: 'TAXI' }], ['crossover', 'black']]);
car(hatch, 3.7, -4, 1, 0.02, plate('482-KX')); car(old, 3.85, 13, 1, 0.02, plate('917-TR')); car(city, 3.8, 18.4, 1, 0.02, plate('306-ZA')); car(estate, 3.7, 35, 1, 0.02); car(taxi, -5.45, 11, -1, 0.02, plate('745-MB')); car(cross, -5.45, 52, -1, 0.02);
const table = texture(1, 0.8, 40, (s) => { s.rect(0.05, 0, 0.9, 0.08, '#ffffff'); for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) s.rect(0.05 + i * 0.1, k * 0.1, 0.1, 0.1, (i + k) % 2 ? '#ffffff' : '#d8343c'); s.rect(0.46, 0.3, 0.08, 0.4, INK); s.rect(0.25, 0.7, 0.5, 0.07, INK); });
for (const z of [6.2, 9.6]) { sprite(table, -7.8, 0.12, z, 1, 0.8, { clue: 'grill' }); solid.push([-8.8, -6.9, z - 0.6, z + 0.6]); } [[-8.4, 6, '#3f6fa3', '#8d8790'], [-7.2, 6, '#c4505c', '#5b3a2c'], [-8.4, 9.4, '#3b3848', '#262531']].forEach(([x, z, a, b]) => sprite(sitter(a, b), x, 0.14, z, 0.7, 1.3)); sprite(cat, 9.2, 0.12, 8.2, 0.7, 0.6); for (const z of [0.6, 7.4]) S.post(K, plant, 9.2, z === 0.6 ? 7.4 : 15.6, 0.8, 1.3);
S.crowd(K, [[0, 7.4, 28, 60, 34, -1], [3, 7.2, -30, 11, 5, 1, 0.9], [5, 8.8, 23, 58, 44, 1, 1.2], [4, -8, 14, 60, 22, -1], [2, -7.6, -40, 3, -6, 1, 1.2], [1, -8.4, 18, 70, 38, 1]]);
export const pigeons = flock([[7.2, 5.6, 0.12], [7.8, 6.2, 0.12], [6.8, 6.8, 0.12], [-7.6, 1.6, 0.12], [0.6, 4, 0.02]]);
export const areas = [[-X + 0.4, X - 0.4, -13, 38]];
export const START = { x: 6.8, z: -9, yaw: -0.04, pitch: 0.09 };
export const SKY = { tex: skyline(['#78a8dc', '#93bae3', '#b0cde8', '#cedfec', '#e9ebea'], ['#ffffff', '#d6dae6'], (s) => { for (let i = 0; i < 90; i++) s.rect(-180 + i * 4, -1 - rnd(i) * 1.3, 4, 3, i % 2 ? '#b0aeb8' : '#bab8c2'); }), top: 62, below: '#a8a5b0', clue: { id: 'none', az: [0, 0], el: [0, 0] } };
