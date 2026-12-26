// The Egelantiersgracht, a small canal in the Jordaan in Amsterdam, in May. x is right, z runs east to the Westertoren. Metres.
import { INK, THIN, rnd } from '../gfx.mjs';
import { face, kit, plant, texture } from '../common.mjs';
import { cyclist, lamp, lime, parking, sitter, skyline } from '../parts.mjs';
import { cars } from '../cars.mjs';
import * as S from '../street.mjs';
import * as L from '../landmarks.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const K = kit(), { quads, sprites, solid, quad, put, box, floor, dark, sprite, flock, stroll } = K, car = parking(K);
export { quads, sprites, solid }; export const { tick } = K;
const X = 6.4, E0 = -0.8, W0 = -12.8, XL = -18.2, FROM = -66, TO = 128, WATER = -1.5, B0 = 21, B1 = 26;

const f = (o) => S.facade({ w: 5.4, n: 2, floors: 4, ground: 3.9, floor: 3.2, bricks: true, win: [1.2, 2], door: 1, ...o });
const red = { wall: '#a8584a', low: '#8f4839' }, brown = { wall: '#86564a', low: '#6d4238' }, dark1 = { wall: '#5d4a4c', low: '#4a3a40' }, ochre = { wall: '#c98d6a', low: '#b07654' }, black = { wall: '#46424f', low: '#383441' };
const list = [f({ ...red, gable: 'step', seed: 2, doorC: '#2f5f48' }), f({ ...dark1, gable: 'neck', seed: 5, w: 5.8, doorC: '#23406a' }), f({ ...ochre, gable: 'bell', seed: 9, doorC: '#2f5f48', shutters: null }), f({ ...brown, seed: 12, w: 6.4, n: 3, door: 0, doorC: '#7a2f3a' }), f({ ...black, gable: 'spout', seed: 16, w: 5.2, floors: 5, doorC: '#8a5a34' }), f({ ...red, gable: 'bell', seed: 21, w: 6, n: 3, door: 2, win: [1, 1.9], doorC: '#23406a' }), f({ ...brown, gable: 'neck', seed: 27, doorC: '#2f5f48' }), f({ ...ochre, seed: 31, w: 6.6, n: 3, floors: 3, doorC: '#23406a' }), f({ ...dark1, gable: 'step', seed: 37, w: 5.6, doorC: '#7a2f3a' })];
const beam = (P, h) => { if (!h.gable) return; const y = h.body + h.gh * 0.52, o = { clue: 'beam' }; box(P, S.flat('#4a3a40'), h.w / 2 - 0.1, y, 0.2, 0.22, 0.02, 1.1, 0.95, o); quad(S.flat('#c9c4cc'), [P(h.w / 2 - 0.05, y, 0.9), P(h.w / 2 + 0.05, y, 0.9), P(h.w / 2 + 0.05, y - 0.5, 0.9), P(h.w / 2 - 0.05, y - 0.5, 0.9)], o); };
S.row(K, 'R', X, FROM, TO, list, { each: beam }); S.row(K, 'L', XL, FROM, TO, list, { each: beam, first: 4 });
S.close(K, TO + 14, -34, [0, 3, 5, 1, 7, 2, 4, 6, 8, 0, 5].map((i) => list[i])); S.close(K, FROM - 8, -30, [2, 5, 8, 3, 1, 6, 0, 7].map((i) => list[i]), undefined, true);
L.stand(K, L.wester, -9, 178, 'tower', { k: 0.8 });

// Pub, cheese shop, street sign, flag and gable stone
S.shop(K, 'R', X, 0.6, 5.6, { name: "CAFÉ 'T HOEKJE", back: '#4a3230', ink: '#ffdf94', show: S.bottles, clue: 'cafe' });
S.shop(K, 'R', X, 12.4, 4.6, { name: 'KAAS', back: '#2f5f48', ink: '#ffffff', show: S.goods(['#f2c04a', '#e4525c', '#f2c04a', '#e59a4c'], 0.17, 0.13), clue: 'cheese' });
{ const board = S.menu([['BITTERBAL'], ['6 STUKS'], ['8,50 €', 1], ['TOSTI 5,50'], ['JENEVER'], ['4,50 €', 1]]); box(face.S(-0.3, 4.95, 6.4), board, 0, 0.14, 1.45, 1.56, -0.06, 0, 1, { clue: 'menu', side: S.flat('#8a5a34'), top: S.flat('#8a5a34') }); solid.push([4.95, 6.4, -0.4, -0.2]); }
{ const P = face.R(X, 7, 11), blue = '#23509a'; box(P, S.sign(3.1, 0.72, 40, blue, '#ffffff', [['EGELANTIERSGRACHT', 6, '#ffffff'], ['CENTRUM', 19, '#ffffff', 1, THIN]]), 0.4, 3.1, 3.1, 0.72, 0.02, 0.08, 1, { clue: 'sign', side: S.flat('#ffffff'), top: S.flat('#ffffff') }); }
{ const P = face.L(XL, 27.5); box(P, texture(1.1, 1.1, 40, (s) => { s.rect(0, 0, 1.1, 1.1, '#f0e2c4'); s.rect(0.08, 0.08, 0.94, 0.94, '#3f7f9f'); s.rect(0.08, 0.7, 0.94, 0.1, '#6fb0c4'); s.ell(0.5, 0.58, 0.26, 0.15, '#ffffff'); s.bend([[0.72, 0.55], [0.86, 0.36], [0.74, 0.2]], 0.07, '#ffffff'); s.rect(0.62, 0.2, 0.1, 0.05, '#f2843c'); s.text(THIN, '1649', 0.55, 0.83, '#ffe48a', 1 / 40, 0.5); }), 1.4, 1.5, 1.1, 1.1, 0.02, 0.1, 1, { clue: 'stone', side: S.flat('#f0e2c4'), top: S.flat('#f0e2c4') }); }
{ const t = texture(1.8, 1.2, 40, (s, w, h) => { s.rect(0, 0, w, h, '#e4323c'); s.rect(0, 0.36, w, 0.48, INK); for (const x of [0.4, 0.9, 1.4]) { s.line(x - 0.16, 0.44, x + 0.16, 0.76, 0.08, '#ffffff'); s.line(x + 0.16, 0.44, x - 0.16, 0.76, 0.08, '#ffffff'); } }); S.hang(K, t, face.R(X, 18, 23), 2, 4.8, 1.8, 1.2, 'flag'); }

// Quays, water and bridge
const brick = S.pave('#a86a5a', '#9a5c4e', '#8a5046', 0.5, 0.25), stoep = S.pave('#b9b1b0', '#aaa3a6', '#8d8790', 0.75, 0.5), quay = texture(3, 1.7, 26, (s, w, h) => { s.rect(0, 0, w, h, '#7a4a42'); s.rect(0, 0, w, 0.3, '#c9c4cc'); s.rect(0, 0.28, w, 0.04, '#8d8790'); for (let y = 0.4, r = 0; y < h; y += 0.16, r++) { s.rect(0, y, w, 0.03, '#5f3a38'); for (let x = (r % 2) * 0.25; x < w; x += 0.5) s.rect(x, y, 0.03, 0.16, '#5f3a38'); } s.rect(0, h - 0.22, w, 0.22, '#4f6a4c'); }), water = texture(12, 12, 12, (s) => { s.rect(0, 0, 12, 12, '#55786f'); for (let i = 0; i < 90; i++) s.rect(rnd(i) * 12, rnd(i + 90) * 12, 0.8 + rnd(i + 5) * 1.4, 0.12, ['#6f958a', '#486a62', '#9dbfb8', '#6f958a'][i % 4]); });
floor(brick, E0, 4.4, FROM - 8, TO, 0.02, 3, 3); floor(stoep, 4.4, X, FROM - 8, TO, 0.12, 3, 3); floor(brick, -16.4, W0, FROM - 8, TO, 0.02, 3, 3, { light: 0.96 }); floor(stoep, XL, -16.4, FROM - 8, TO, 0.12, 3, 3, { light: 0.92 });
for (const x of [4.4, -16.4]) quad(S.flat('#c9c4cc'), [[x, 0.12, FROM], [x, 0.12, TO], [x, 0.02, TO], [x, 0.02, FROM]], { light: 0.85, flat: 1 });
floor(water, W0, E0, FROM, TO, WATER, 12, 12, { flat: undefined }); for (const x of [E0, W0]) quad(quay, [[x, 0.02, FROM], [x, 0.02, TO], [x, WATER, TO], [x, WATER, FROM]], { uv: [64, 1], light: x === W0 ? 1 : 0.85 });
floor(brick, -40, 34, TO, TO + 14, 0.02, 3, 3); floor(S.flat('#8a7a78'), -90, 90, TO + 14, TO + 160, -0.1, 50, 50);
const mid = (E0 + W0) / 2, half = (E0 - W0) / 2, rise = (x) => 0.03 + 0.95 * Math.max(0, 1 - ((x - mid) / half) ** 2);
const rail = texture(1.5, 1, 30, (s, w, h) => { const c = '#2f3a3c'; s.rect(0, 0, w, 0.08, c); s.rect(0, 0.45, w, 0.05, c); s.rect(0, 0, 0.09, h, c); s.rect(0.75, 0, 0.05, h, c); });
for (let i = 0; i < 8; i++) { const a = W0 + i * 1.5, b = a + 1.5, p = rise(a), q = rise(b); quad(brick, [[a, p, B1], [b, q, B1], [b, q, B0], [a, p, B0]], { uv: [0.5, 1.7], flat: 1 }); for (const z of [B0, B1]) quad(rail, [[a, p + 1, z], [b, q + 1, z], [b, q, z], [a, p, z]], { light: 0.95 }); }
for (const z of [B0 - 0.02, B1 + 0.02]) for (let i = 0; i < 8; i++) { const a = W0 + i * 1.5, b = a + 1.5; quad(archPart(i), [[a, rise(a), z], [b, rise(b), z], [b, WATER, z], [a, WATER, z]], { light: 0.95 }); }
function archPart(i) { return texture(1.5, 2.48, 26, (s, w, h) => { const k = (x) => rise(W0 + i * 1.5 + x) - WATER; s.rect(0, 0, w, h, '#8f4f45'); for (let y = 0, r = 0; y < h; y += 0.16, r++) { s.rect(0, y, w, 0.03, '#77403a'); for (let x = (r % 2) * 0.25; x < w; x += 0.5) s.rect(x, y, 0.03, 0.16, '#77403a'); } for (let x = 0; x < w; x += 1 / 26) { const d = W0 + i * 1.5 + x - mid, top = k(x); for (const [R, H, c] of [[4.2, 1.95, '#e9dfca'], [3.9, 1.65, '#2c3a44']]) if (Math.abs(d) < R) { const y = H * Math.sqrt(1 - (d / R) ** 2), t = h * (1 - y / top); s.rect(x, t, 1.2 / 26, h - t, c); } } }); }
quads.bridge = [W0 - 0.8, E0 + 0.6, B0 - 0.6, B1 + 0.6];
export const groundAt = (x, z) => (x > W0 && x < E0 && z > B0 && z < B1 ? rise(x) : x > 4.4 || x < -16.4 ? 0.12 : 0.03);

// Houseboat, with flowers on its roof
{ const side = texture(13, 2.7, 26, (s, w, h) => { s.rect(0, 1.9, w, 0.8, '#3b3848'); s.rect(0, 1.86, w, 0.1, '#c9c4cc'); s.rect(0.6, 0.12, w - 1.2, 1.78, '#3f7f72'); for (let x = 0.7; x < w - 0.7; x += 0.3) s.rect(x, 0.12, 0.03, 1.78, '#34695f'); s.rect(0.4, 0, w - 0.8, 0.14, '#ffffff'); for (let i = 0; i < 6; i++) { const x = 1 + i * 1.9; if (i === 3) { s.rect(x, 0.4, 0.95, 1.5, '#c4505c'); s.rect(x + 0.15, 0.55, 0.65, 0.5, '#a9c4d8'); s.rect(x + 1.12, 0.95, 0.35, 0.25, '#ffc52e'); } else { s.rect(x - 0.08, 0.42, 1.36, 1, '#ffffff'); s.rect(x, 0.5, 1.2, 0.84, '#3d5876'); s.rect(x, 0.5, 0.3, 0.84, '#f0c9a0'); s.rect(x + 0.9, 0.5, 0.3, 0.84, '#f0c9a0'); s.rect(x - 0.05, 1.42, 1.3, 0.2, '#8a5a34'); for (let k = 0; k < 5; k++) s.ell(x + 0.1 + k * 0.26, 1.38, 0.1, 0.1, ['#ff6f7d', '#ffc52e', '#ffffff'][k % 3]); } } }), end = texture(3.4, 2.7, 26, (s, w, h) => { s.rect(0, 1.9, w, 0.8, '#3b3848'); s.rect(0, 0.12, w, 1.78, '#3f7f72'); s.rect(0, 0, w, 0.14, '#ffffff'); s.rect(0.9, 0.42, 1.6, 1, '#ffffff'); s.rect(1, 0.5, 1.4, 0.84, '#3d5876'); s.rect(1, 0.5, 0.35, 0.84, '#f0c9a0'); });
  S.vehicle(K, { w: 3.4, len: 13, side, front: end, rear: end, top: S.flat('#8d9a94') }, -12.5, 4.6, { h: 2.7, y: WATER, clue: 'boat', solid: false }); for (const z of [6, 9, 13.5, 16]) sprite(plant, -10.8, 1, z, 0.8, 1.2, { clue: 'boat' }); }
{ const end = texture(2, 0.8, 26, (s, w, h) => { s.rect(0, 0, w, h, '#8a4a34'); s.rect(0, 0, w, 0.12, '#e3b54a'); }); S.vehicle(K, { w: 2, len: 6, side: end, front: end, rear: end, top: S.flat('#c98a4e') }, -3.2, 34, { h: 0.8, y: WATER, solid: false }); }

// Posts, bikes, trees, lamps and cars
const post = texture(0.26, 1, 50, (s) => { s.rect(0.05, 0.08, 0.16, 0.92, '#8f3a34'); s.rect(0.15, 0.08, 0.06, 0.92, '#742c2a'); s.rect(0.03, 0, 0.2, 0.1, '#a5483f'); s.rect(0.02, 0.9, 0.22, 0.1, '#742c2a'); for (const y of [0.16, 0.38, 0.6]) for (const [a, b] of [[0.08, 0], [0.16, 0], [0.12, 0.04], [0.08, 0.08], [0.16, 0.08]]) s.rect(a, y + b, 0.04, 0.04, '#ffffff'); });
for (let z = -13; z < 60; z += 2.6) if (Math.abs(z - 23.5) > 3 && Math.abs(z + 2.6) > 0.5) sprite(post, 4.25, 0.02, z, 0.3, 1.05, { clue: 'bollard' }); for (let z = -12; z < 50; z += 5.2) sprite(post, -16.2, 0.02, z, 0.3, 1.05, { clue: 'bollard' });
const bike = (c, crate) => texture(1.8, 1.15, 40, (s) => { for (const x of [0.36, 1.42]) { s.ring(x, 0.78, 0.35, 0.05, INK); s.ring(x, 0.78, 0.05, 0.05, '#8d8790'); } s.line(0.36, 0.78, 0.6, 0.35, 0.06, c); s.line(0.36, 0.78, 0.82, 0.8, 0.05, c); s.line(0.6, 0.42, 0.82, 0.8, 0.06, c); s.line(0.82, 0.8, 1.26, 0.36, 0.06, c); s.line(0.62, 0.46, 1.24, 0.34, 0.06, c); s.line(1.42, 0.78, 1.22, 0.14, 0.06, c); s.rect(0.46, 0.26, 0.28, 0.08, INK); s.line(1.22, 0.14, 1, 0.12, 0.05, INK); if (crate) { s.rect(1.24, 0.12, 0.5, 0.34, '#4c9b57'); s.rect(1.24, 0.24, 0.5, 0.03, '#35703e'); s.ell(1.36, 0.1, 0.09, 0.09, '#ff6f7d'); s.ell(1.54, 0.08, 0.09, 0.09, '#ffc52e'); } });
const bikes = [bike('#2b2a38', true), bike('#3f6fa3'), bike('#8f3044'), bike('#2f5f48', true)];
for (let i = 0; i < 6; i++) { const x = -11.4 + i * 1.75, a = x - 0.9, b = x + 0.9, z = B0 + 0.1 + (i % 2) * 0.05; quad(bikes[i % 4], [[a, rise(a) + 1.15, z], [b, rise(b) + 1.15, z], [b, rise(b), z], [a, rise(a), z]], { clue: 'bikes' }); } for (const [x, z, i] of [[5.45, 9, 1], [5.45, 19.4, 0], [-17.25, 14, 2], [-17.25, 15.6, 3], [-0.2, 27, 2]]) S.post(K, bikes[i], x, z, 1.8, 1.15, 'bikes', 0.4);
for (const [x, z] of [[-0.2, 15.5], [-0.2, 40], [-0.2, 62], [-13.3, -10], [-13.3, 1.5], [-13.3, 33], [-13.3, 52], [-13.3, 80]]) { sprite(lime, x, 0, z, 4.6, 7.6); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); } for (const [x, z] of [[-0.3, 5], [-13.2, 18], [-0.3, 31]]) S.post(K, lamp, x, z, 1.3, 5, undefined, 0.15, 0.02);
const [hatch, city, electric, estate, van] = cars([['hatch', 'blue'], ['city', 'mint'], ['electric', 'white'], ['estate', 'grey'], ['van', 'white']]), plate = (t) => S.eu('NL', t, '#ffce3a');
car(hatch, -0.5, -0.6, 1, 0.02, plate('K-482-XB')); car(electric, -0.5, 8.4, 1, 0.02, plate('RT-917-L')); car(van, -0.5, 47, 1, 0.02); car(city, -14.6, 5, -1, 0.02, plate('G-306-VD')); car(estate, -14.8, 40, -1, 0.02);
// Life: guests in front of the pub, walkers, a cyclist
for (const [i, z] of [[0, 1.6], [1, 2.7]]) sprite(sitter(['#e8d6b4', '#5f8f6a'][i], ['#8a4a1f', '#262531'][i]), 5.7, 0.12, z, 0.7, 1.3, { clue: 'cafe' }); solid.push([5.3, 6.4, 1.2, 3.1]); for (const z of [0.2, 6.6, 11.8]) { sprite(plant, 6, 0.12, z, 0.7, 1.2); solid.push([5.8, 6.3, z - 0.2, z + 0.2]); }
S.crowd(K, [[0, 3.2, 10, 60, 24, -1, 1.1, 0.02], [1, 2.6, -40, 14, 6, 1, 1.2, 0.02], [4, -15.6, 0, 50, 32, -1, 1, 0.02], [2, -15.2, -12, 40, 8, 1, 1.2, 0.02]]); stroll(cyclist, 1.9, -50, 90, 0.02, { from: 50, dir: -1, speed: 4 });
export const pigeons = flock([[2.4, 3, 0.02], [3, 3.8, 0.02], [1.9, 4.4, 0.02], [-14, 21, 0.02]]);
export const areas = [[E0 + 0.15, 6.1, -13, 38], [W0 - 0.8, E0 + 0.6, B0 + 0.75, B1 - 0.3], [XL + 0.4, W0 - 0.15, -12, 38]];
export const START = { x: 1.9, z: -9, yaw: -0.1, pitch: 0.1 };
export const SKY = { tex: skyline(['#79a9dc', '#93bbe4', '#b0cfea', '#cfe1ee', '#e8edf0'], ['#ffffff', '#d5dcea']), top: 62, below: '#8a7a78', clue: { id: 'none', az: [0, 0], el: [0, 0] } };
