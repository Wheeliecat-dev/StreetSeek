// Via della Luce, a small street in Trastevere, Rome. x is right, z runs along the street. Metres.
import * as L0 from '../landmarks.mjs';
import * as A from './art.mjs';
import { face, kit } from '../common.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const K = kit(), { quads, sprites, solid, quad, put, box, floor, dark, sprite, flock, stroll } = K, car = A.parking(K);
export { quads, sprites, solid };
export const { tick } = K;
const X = 4.4, FROM = -64, TO = 56, houses = { clue: 'houses' };
const fronts = [A.front(3, 3, '#e0a458', '#cb8c42', '#f3e3c6', '#4a6b52'), A.front(9, 2, '#cf7450', '#b8603f', '#efdcc0', '#6b4a38'), A.front(15, 3, '#edc896', '#d8b07c', '#f7ecd6', '#5f7f6a'), A.front(22, 2, '#d99378', '#c47c62', '#f0dfca', '#4a6b52'), A.front(28, 3, '#c9803f', '#b36d30', '#efd9b4', '#7a4f38')];

function house(P, i, k, light, low) {
  const F = fronts[low ? 1 : ((k % 5) + 5) % 5], u = i * A.WIDE, w = A.WIDE, H = F.h; put(P, F.tex, u, 0, w, H, 0, { ...houses, light });
  for (const x of [u + 0.02, u + w - 0.02]) quad(F.wall, [P(x, H, -6), P(x, H, 0), P(x, 0, 0), P(x, 0, -6)], { ...houses, light: light * 0.85 });
  quad(A.tile, [P(u, H + 2.2, -6), P(u + w, H + 2.2, -6), P(u + w, H + 0.1, 0.65), P(u, H + 0.1, 0.65)], { ...houses, uv: [4, 2.3], light }); put(P, A.eave, u, H - 0.2, w, 0.3, 0.65, { ...houses, uv: [4, 1], light });
  quad(A.under, [P(u, H - 0.2, 0), P(u + w, H - 0.2, 0), P(u + w, H - 0.2, 0.65), P(u, H - 0.2, 0.65)], { ...houses, light: 0.8 });
}
const R = face.R(X, FROM, TO), L = face.L(-X, FROM);
for (let i = 0; i < 10; i++) { house(R, i, i, 1); house(L, i, i * 2 + 1, 0.86); }
for (let i = -1; i < 2; i++) { house(face.S(TO + 6, -6, 6), i, 0, 0.93, 1); house(face.N(FROM - 6, -6, 6), i, i, 0.9); }

// Behind the end of the street: bell tower and pine
{ const x0 = -3.6, x1 = 0.8, z0 = 74, z1 = 78.4, h = 32, c = { clue: 'tower' }; box(face.S(z0, x0, x1), A.tower, 0, 0, 4.4, h, -4.4, 0, 0.98, { ...c, top: A.under });
  const m = [(x0 + x1) / 2, h + 1.8, (z0 + z1) / 2], a = x0 - 0.3, b = x1 + 0.3, f = z0 - 0.3, g = z1 + 0.3; for (const [p, q, l] of [[[a, h, f], [b, h, f], 1], [[b, h, f], [b, h, g], 0.85], [[b, h, g], [a, h, g], 0.85], [[a, h, g], [a, h, f], 0.95]]) quad(A.tile, [m, m, q, p], { ...c, light: l }); }
sprite(A.pine, 6.2, 0, 72, 17, 23, { clue: 'pine' }); sprite(A.pine, -11, 0, 80, 16, 22, { clue: 'pine' });

// Shops. House fronts are 12 wide, with their edges at z = -16, -4, 8 and 20 on both sides.
const shop = (P, u, w, tex, sign, clue, light = 1) => { put(P, tex, u, 0.02, w, 2.9, 0.07, { clue, light }); box(P, sign, u, 2.98, w, 0.75, 0.02, 0.22, light, { clue, side: A.white, top: A.white }); };
const r = (z) => TO - z, l = (z) => z - FROM;
shop(R, r(2.4), 5.4, A.bar, A.barBoard, 'bar'); shop(L, l(9), 6.4, A.trattoria, A.trattoriaBoard, 'trattoria', 0.92); shop(R, r(16.5), 5, A.tobacco, A.tobaccoBoard, 'tobacco');
box(R, A.streetSign, r(6.6), 2.7, 2.7, 0.9, 0.05, 0.12, 1, { clue: 'sign', side: A.marble, top: A.marble }); put(L, A.shrine, l(0.2), 2.3, 1.3, 1.9, 0.08, { clue: 'shrine', light: 0.97 });
{ const z = 10.6; for (const d of [-0.05, 0.05]) { const a = d < 0 ? 3.2 : 4.15, b = d < 0 ? 4.15 : 3.2; quad(A.tobaccoSign, [[a, 5.3, z + d], [b, 5.3, z + d], [b, 4, z + d], [a, 4, z + d]], { clue: 'tobacco' }); } quad(A.iron, [[3.2, 5.42, z], [X, 5.42, z], [X, 5.34, z], [3.2, 5.34, z]]); }
for (const [P, u, h] of [[R, r(-6.6), 9], [L, l(17), 9.6], [R, r(27), 10], [L, l(-9), 9]]) put(P, A.ivy, u, 0, 3.4, h, 0.12, { ...houses, light: P === L ? 0.9 : 1 });
box(face.S(8.2, -2.75, -1.2), A.menu, 0, 0.02, 1.55, 1.85, -0.06, 0, 0.98, { clue: 'menu', side: A.iron, top: A.iron }); solid.push([-2.75, -1.2, 8.1, 8.3]);
for (let i = 0; i < 3; i++) { const z = 9.9 + i * 2.1; for (const d of [-0.7, 0.7]) sprite(A.chair, -3.3, 0.02, z + d, 0.5, 0.95, { clue: 'trattoria', light: 0.95 }); sprite(A.cloth, -3.3, 0.02, z, 1, 0.8, { clue: 'trattoria', light: 0.95 }); } solid.push([-3.9, -2.8, 9, 15]);

// Ground
floor(A.setts, -X + 0.5, X - 0.5, FROM - 6, TO + 6, 0, 4.8, 4.8); for (const s of [-1, 1]) floor(A.gutter, s > 0 ? X - 0.5 : -X, s > 0 ? X : 0.5 - X, FROM, TO, 0, 0.5, 1);
for (const [a, b] of [[TO, TO + 6], [FROM - 6, FROM]]) for (const s of [-1, 1]) floor(A.beyond, s > 0 ? X - 0.5 : -18, s > 0 ? 18 : 0.5 - X, a, b, 0, 2, 2);
floor(A.cover, 0.35, 1.25, -5.2, -4.3, 0.02, 0.9, 0.9, { clue: 'cover' }); floor(A.cover, -0.6, 0.3, 16, 16.9, 0.02, 0.9, 0.9, { clue: 'cover' });
export const groundAt = () => 0.02;

const post = (tex, x, z, w, h, clue, q = 0.25) => { sprite(tex, x, 0.02, z, w, h, { clue }); solid.push([x - q, x + q, z - q, z + q]); };
post(A.fountain, -3.7, -2, 0.8, 1.35, 'fountain'); for (let i = 0; i < 4; i++) { const z = 3 + i * 1.15; sprite(A.scooters[i % 3], -3.4, 0.02, z, 1.7, 1.2, { clue: 'scooters', light: 0.95 }); } solid.push([-4.1, -2.7, 2.6, 6.9]);
for (const [x, z] of [[3.8, -4.6], [3.8, 8.9], [-3.9, 21.4], [3.8, 23]]) { sprite(A.plant, x, 0.02, z, 0.9, 1.5); solid.push([x - 0.3, x + 0.3, z - 0.3, z + 0.3]); }
sprite(A.cat, 3.5, 0.02, 9.8, 0.7, 0.6);
[[9.2, 0], [12.7, 1], [14.8, 2]].forEach(([z, i]) => sprite(A.guests[i], -3.3, 0.04, z - 0.05, 0.7, 1.3, { clue: 'trattoria', light: 0.95 })); stroll(A.people[0], 1.4, -20, 14, 0.02, { from: 6, dir: -1 }); stroll(A.people[1], -1.4, 11, 44, 0.02, { from: 24, dir: -1, light: 0.96 });
car(A.greenCar, 2.4, 3.4, 1, 0.02, A.plate); car(A.whiteCar, 2.4, 17.2, 1, 0.02, A.plate2); car(A.redCar, 2.4, 32, 1, 0.02); car(A.greenCar, -4, 36, 1, 0.02);

export const pigeons = flock([[-0.8, 1, 0.02], [-0.2, 1.8, 0.02], [-1.4, 2.3, 0.02], [0.8, 11, 0.02]]);
L0.stand(K, L0.valle, 0.5, -112, 'dome');
export const areas = [[-4, 4, -13, 34]];
export const START = { x: -0.4, z: -9, yaw: 0.03, pitch: 0.13 };
export const SKY = { tex: A.sky, top: A.SKY.top, below: '#a39a98', clue: { id: '', az: [0, 0], el: [0, 0] } };
