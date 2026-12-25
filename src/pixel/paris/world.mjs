// Rue Oberkampf, a normal street in the east of Paris. x is right, z runs along the street. Metres.
import * as L0 from '../landmarks.mjs';
import * as A from './art.mjs';
import * as V from './life.mjs';
import { face, kit } from '../common.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const K = kit(), { quads, sprites, solid, quad, put, box, floor, sprite, flock, stroll } = K, car = A.parking(K);
export { quads, sprites, solid };
export const { tick } = K;
const ROAD = 2.8, X = 6, FROM = -72, TO = 88, n = (TO - FROM) / A.WIDE, H = A.WALL, houses = { clue: 'houses' }, roofs = { clue: 'roofs' };
const fronts = [A.front(3), A.front(8, '#e8d6b4', '#d0bb95'), A.front(13, '#f3e6cd', '#dccbaa')];

/** One house front with its roof, balconies and chimney wall. P counts from the left end of the row. */
function house(P, i, light, near) {
  const u = i * A.WIDE, w = A.WIDE; put(P, fronts[((i % 3) + 3) % 3], u, 0, w, H, 0, { ...houses, light });
  quad(A.mansard, [P(u, H + 3.2, -1.5), P(u + w, H + 3.2, -1.5), P(u + w, H, -0.1), P(u, H, -0.1)], { ...roofs, light }); quad(A.roof, [P(u, H + 4.2, -7), P(u + w, H + 4.2, -7), P(u + w, H + 3.2, -1.5), P(u, H + 3.2, -1.5)], { ...roofs, light });
  for (const d of [0.02, 0.42]) quad(A.chimney, [P(u + d, H + 5.6, -5), P(u + d, H + 5.6, -1.6), P(u + d, H + 2.8, -1.6), P(u + d, H + 2.8, -5)], { ...roofs, light: light * 0.95 }); quad(A.stone, [P(u + 0.02, H + 4.85, -1.6), P(u + 0.42, H + 4.85, -1.6), P(u + 0.42, H + 2.8, -1.6), P(u + 0.02, H + 2.8, -1.6)], { ...roofs, light });
  box(P, A.slab, u, H - 0.35, w, 0.33, 0.02, 0.35, light, houses);
  if (near === null) for (const x of [2.2, 10.4]) box(P, A.chimney, u + x, H + 2.6, 3.4, 2.6, -2.2, -1.7, light, { ...roofs, side: A.stone, top: A.stone });
  if (near) for (const f of [1, 3]) { const y = A.GROUND + f * A.FLOOR; box(P, A.slab, u + 0.2, y - 0.14, w - 0.4, 0.14, 0.02, 0.75, light, houses); put(P, A.rail, u + 0.2, y, w - 0.4, 0.95, 0.72, { ...houses, uv: [4, 1], light }); if ((i + f) % 3 !== 1) put(P, V.geraniums, u + (f > 1 ? 9.6 : 3.4), y + 0.55, 3.2, 0.5, 0.78, { ...houses, light }); for (const x of [u + 0.2, u + w - 0.2]) quad(A.rail, [P(x, y + 0.95, 0.02), P(x, y + 0.95, 0.72), P(x, y, 0.72), P(x, y, 0.02)], { ...houses, uv: [0.2, 1], light: light * 0.9 }); }
}
const R = face.R(X, FROM, TO), L = face.L(-X, FROM);
for (let i = 0; i < n; i++) { const zr = TO - i * A.WIDE, zl = FROM + i * A.WIDE; house(R, i, 1, zr > -25 && zr < 75); house(L, i, 0.86, zl > -45 && zl < 60); }
// The street ends at other houses, on both sides
for (let i = -1; i < 2; i++) { house(face.S(TO + 7, -X - 2, X + 2), i, 0.93, null); house(face.N(FROM - 7, -X - 2, X + 2), i, 0.9, null); }

// Shops. Every house front is 16 wide: right from z = 8 to -8 and 24 to 8, left from -8 to 8 and 8 to 24.
const shop = (P, u, w, tex, board, clue, light = 1) => { put(P, tex, u, 0.12, w, 2.9, 0.07, { clue, light }); box(P, board, u, 3.08, w, 0.75, 0.02, 0.24, light, { clue, side: A.white, top: A.white }); };
const r = (z) => TO - z, l = (z) => z - FROM;
shop(R, r(-0.5), 6, A.bakery, A.bakeryBoard, 'bakery'); shop(L, l(9), 6.4, A.cafe, A.cafeBoard, 'cafe', 0.92); shop(R, r(22.5), 5.4, A.tabac, A.tabacBoard);
quad(A.awning, [L(l(9), 3.05, 0.25), L(l(15.4), 3.05, 0.25), L(l(15.4), 2.55, 1.6), L(l(9), 2.55, 1.6)], { clue: 'cafe', light: 0.95 });
put(R, A.streetSign, r(6.6), 2.75, 2.2, 1, 0.07, { clue: 'sign' });
{ const z = 15.4; for (const d of [-0.05, 0.05]) { const a = d < 0 ? 4.95 : 5.85, b = d < 0 ? 5.85 : 4.95; quad(A.carotte, [[a, 5.9, z + d], [b, 5.9, z + d], [b, 3.9, z + d], [a, 3.9, z + d]], { clue: 'tabac' }); } quad(A.iron, [[5.3, 4.94, z], [6, 4.94, z], [6, 4.86, z], [5.3, 4.86, z]]); }
box(face.S(8.2, -4.9, -3.75), A.menu, 0, 0.12, 1.15, 1.6, -0.06, 0, 0.98, { clue: 'menu', side: A.iron, top: A.iron }); solid.push([-4.9, -3.75, 8.1, 8.3]);
for (let i = 0; i < 4; i++) { const z = 9.7 + i * 1.5; for (const d of [-0.42, 0.42]) sprite(A.chair, -5.3, 0.12, z + d, 0.6, 0.95, { clue: 'cafe', light: 0.95 }); sprite(A.table, -4.7, 0.12, z, 0.7, 0.85, { clue: 'cafe', light: 0.95 }); } solid.push([-5.6, -4.4, 9, 15]);

shop(L, l(-6.6), 5.4, V.flowerShop, V.flowerBoard, 'flowers', 0.92); shop(R, r(15), 5.4, V.fruitShop, V.fruitBoard, 'fruit');
for (const [P, u, w, tex, clue] of [[R, r(-0.5), 6, V.goldAwning, 'bakery'], [R, r(15), 5.4, V.greenAwning, 'fruit']]) quad(tex, [P(u, 3.05, 0.25), P(u + w, 3.05, 0.25), P(u + w, 2.6, 1.3), P(u, 2.6, 1.3)], { clue });
{ const u = r(14.8), w = 4.8; quad(V.stall, [R(u, 1.25, 0.15), R(u + w, 1.25, 0.15), R(u + w, 0.72, 1.1), R(u, 0.72, 1.1)], { clue: 'fruit' }); put(R, V.crate, u, 0.12, w, 0.6, 1.1, { clue: 'fruit', light: 0.95 }); for (const x of [u, u + w]) quad(V.crate, [R(x, 1.25, 0.15), R(x, 0.72, 1.1), R(x, 0.12, 1.1), R(x, 0.12, 0.15)], { clue: 'fruit', uv: [0.2, 1.5], light: 0.85 }); solid.push([4.8, 6, 9.9, 14.9]); }
put(R, V.mosaic, r(3.7), 2.95, 0.88, 0.72, 0.06, { clue: 'mosaic' });
for (let i = 0; i < 8; i++) sprite(V.buckets[i % 5], -5.35 + (i % 2) * 0.45, 0.12, -6.3 + i * 0.52, 0.6, 1, { clue: 'flowers', light: 0.95 }); solid.push([-5.7, -4.7, -6.6, -2.3]);
// Hire bikes along the left kerb, across the road
for (let i = 0; i < 6; i++) { const z = 3.4 + i * 0.75; if (i !== 3) quad(V.bikes[i % 3 === 1 ? 1 : 0], [[-1.05, 1.17, z], [-2.8, 1.17, z], [-2.8, 0.02, z], [-1.05, 0.02, z]], { clue: 'bikes', light: 0.97 }); box(face.S(z - 0.1, -2.98, -2.8), A.iron, 0, 0.1, 0.18, 0.77, -0.2, 0, 0.95, { clue: 'bikes' }); }
sprite(V.totem, -3.25, 0.12, 8, 0.62, 2.3, { clue: 'bikes' }); solid.push([-3, -0.95, 3.1, 7.4], [-3.5, -3, 7.8, 8.2]);
sprite(V.bench, 3.6, 0.12, -4.6, 2.1, 1, { clue: 'bench' }); sprite(V.guests[3], 3.3, 0.14, -4.7, 0.7, 1.3); solid.push([2.9, 4.5, -5, -4.2]);
// People
[[-5.3, 9.28, 0], [-5.3, 11.62, 1], [-5.3, 12.28, 2], [-5.3, 14.62, 3]].forEach(([x, z, i]) => sprite(V.guests[i], x, 0.14, z - 0.05, 0.7, 1.3, { clue: 'cafe', light: 0.95 })); sprite(V.dog, -4.2, 0.12, 11.1, 0.7, 0.7);
stroll(V.waiter, -3.75, 9.4, 14.8, 0.12, { speed: 0.8, light: 0.95 }); stroll(V.people[0], 4.4, -11, 7, 0.12, { from: 0, dir: -1 }); stroll(V.people[1], -3.6, 9, 46, 0.12, { from: 20, dir: -1, light: 0.95 }); stroll(V.people[2], 4.4, 13.5, 50, 0.12, { from: 26 }); stroll(V.people[3], -4.5, -40, -1.5, 0.12, { from: -4, speed: 0.7, light: 0.95 });
stroll(A.cyclist, 0.2, -50, 70, 0.02, { from: 34, dir: -1, speed: 4 });

// Ground
floor(A.setts, -ROAD, ROAD, FROM - 7, TO + 7, 0, 5.6, 5.6);
for (const s of [-1, 1]) { floor(A.pave, s > 0 ? ROAD : -X, s > 0 ? X : -ROAD, FROM, TO, 0.12, 2, 2, { light: s > 0 ? 1 : 0.92 }); floor(A.beyond, s > 0 ? ROAD : -30, s > 0 ? 30 : -ROAD, TO, TO + 7, 0, 2, 2); floor(A.beyond, s > 0 ? ROAD : -30, s > 0 ? 30 : -ROAD, FROM - 7, FROM, 0, 2, 2); quad(A.kerb, [[s * ROAD, 0.12, FROM], [s * ROAD, 0.12, TO], [s * ROAD, 0, TO], [s * ROAD, 0, FROM]], { light: 0.85, flat: 1 }); }
export const groundAt = (x) => (Math.abs(x) > ROAD ? 0.12 : 0.02);

const post = (tex, x, z, w, h, clue, r = 0.2) => { sprite(tex, x, 0.12, z, w, h, { clue }); solid.push([x - r, x + r, z - r, z + r]); };
post(A.column, -4, 1, 1.7, 4.4, 'column', 0.7); post(A.fountain, 4, 11.6, 1.4, 2.8, 'fountain', 0.5); post(A.bin, 3.3, -1.2, 0.7, 1.3, 'bin'); post(A.bin, -3.3, 19, 0.7, 1.3, 'bin');
for (const [x, z] of [[3.3, 7.6], [-3.3, 17], [3.3, 30], [-3.3, -10]]) post(A.lantern, x, z, 0.6, 4.2);
for (const [x, z] of [[3.6, 38], [-3.6, 34], [3.6, 54], [-3.6, 50]]) { sprite(A.lime, x, 0.1, z, 4, 6); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); }
car(A.greyCar, 1, 1.4, 1, 0.02, A.plate); car(A.greenCar, 1, 16, 1, 0.02, A.plate2); car(A.whiteCar, 1, 21, 1, 0.02, A.plate3); car(A.blueCar, 1, 33, 1, 0.02); car(A.whiteCar, 1, 46, 1, 0.02);

export const pigeons = flock([[-1, 8.6, 0.02], [-0.3, 9.4, 0.02], [-1.7, 10, 0.02], [4.6, 8.8, 0.12], [5, 9.6, 0.12]]);
L0.stand(K, L0.belfry('#e6dcc4', '#c4b79c', '#8d93a8', '#73788f'), 1, 128, 'church', { k: 1.1 });
export const areas = [[-5.7, 5.7, -13, 36]];
export const START = { x: -0.4, z: -8, yaw: 0.04, pitch: 0.1 };
export const SKY = { tex: A.sky, top: A.SKY.top, below: '#a8a3ae', clue: { id: '', az: [0, 0], el: [0, 0] } };
