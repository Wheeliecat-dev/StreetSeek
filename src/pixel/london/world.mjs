// Bellenden Road in Peckham, a normal street in the south-east of London. x is right, z runs north. Metres.
import * as L0 from '../landmarks.mjs';
import * as A from './art.mjs';
import { LIGHT, face, kit } from '../common.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const K = kit(), { quads, sprites, solid, quad, put, box, floor, dark, sprite, flock } = K, car = A.parking(K);
export { quads, sprites, solid };
const ROAD = 3.2, WALK = 5.6, HOUSE = 7.4, FROM = -164, TO = 186, houses = { clue: 'houses' }, kinds = [1, 2, 3].map(A.terrace);

/** A row of houses with roofs, chimneys, bay windows and front gardens. side 1 is right, -1 is left. */
function row(side, z0, z1) {
  const at = side > 0 ? face.R(HOUSE, z0, z1) : face.L(-HOUSE, z0), l = side > 0 ? 1 : 0.84, X = (d) => side * (HOUSE + d), n = (z1 - z0) / 10;
  for (let i = 0; i < n; i++) put(at, kinds[(i * 2 + (side > 0 ? 0 : 1)) % 3], i * 10, 0, 10, A.EAVE, 0, { ...houses, light: l });
  const [a, b] = side > 0 ? [z1, z0] : [z0, z1]; quad(A.slate, [[X(4), 9, a], [X(4), 9, b], [X(-0.2), A.EAVE, b], [X(-0.2), A.EAVE, a]], { ...houses, uv: [(z1 - z0) / 4, 1.2], light: l });
  for (let i = 0; i <= n; i++) { const u = Math.min(z1 - z0 - 1, Math.max(0.1, i * 10 - 0.4)); box(at, A.brick, u, 7.4, 0.8, 2.6, -4.2, -2.4, l, { ...houses }); const z = at(u + 0.4, 0)[2]; quad(A.pots, [[X(2.4), 10.7, z], [X(4.2), 10.7, z], [X(4.2), 10, z], [X(2.4), 10, z]], houses); quad(A.pots, [[X(3.3), 10.7, z - 0.4], [X(3.3), 10.7, z + 0.4], [X(3.3), 10, z + 0.4], [X(3.3), 10, z - 0.4]], { ...houses, uv: [0.5, 1] }); }
  for (let u = 0; u < z1 - z0; u += 5) { const z = at(u, 0)[2]; if (z < -40 || z > 80) continue;
    box(at, A.bay, u + 0.3, 0.06, 2.5, 3.04, 0.02, 0.75, l, { ...houses, side: A.white, top: A.slate });
    const W = side > 0 ? face.R(WALK, z0, z1) : face.L(-WALK, z0); box(W, A.redBrick, u + 0.02, 0.05, 3.2, 0.82, -0.25, 0, l, { top: A.kerb }); box(W, A.redBrick, u + 4.5, 0.05, 0.45, 1.02, -0.25, 0, l, { top: A.kerb });
    if ((u / 5) % 3 !== 1) box(W, A.hedge, u + 0.1, 0.5, 3, 0.95, -0.75, -0.3, l * 0.97); }
}
row(1, FROM, -14); row(1, 6, TO); row(-1, FROM, 6); row(-1, 18, 178);

// Shops, right, close to the start
{ const P = face.R(WALK, -14, 6), h = A.PARADE; put(P, A.parade, 0, 0, 20, h, 0, {}); put(face.N(6, WALK, 15), A.redBrick, 0, 0, 9.4, h, 0, { uv: [2.4, 2.4], light: 0.88 }); put(face.S(-14, WALK, 15), A.redBrick, 0, 0, 9.4, h, 0, { uv: [2.4, 2.4], light: 0.9 });
  [[A.chickenFront, A.chickenBoard, 'chicken', 0.55], [A.offFront, A.offBoard, undefined, 7.05], [A.cutFront, A.cutBoard, undefined, 13.7]].forEach(([f, b, clue, u]) => { put(P, f, u, 0.12, 5.4, 2.8, 0.07, { clue }); box(P, b, u, 3, 5.4, 0.8, 0.02, 0.25, 1, { clue, side: A.white, top: A.white }); });
  box(P, A.menu, 2.0, 1.0, 1.7, 1.4, 0.09, 0.16, 1, { clue: 'menu', side: A.iron, top: A.iron }); box(P, A.streetSign, 1, 4.15, 3.4, 0.62, 0.05, 0.12, 1, { clue: 'sign', side: A.white, top: A.white }); }
// The pub, left
{ const P = face.L(-WALK, 6), h = A.PARADE, c = { clue: 'pub' }; put(P, A.pub, 0, 0, 12, h, 0, { ...c, light: 0.88 }); for (const F of [face.S(6, -15, -WALK), face.N(18, -15, -WALK)]) put(F, A.brick, 0, 0, 9.4, h, 0, { uv: [2.4, 2.4], light: 0.9 });
  box(P, A.pubBoard, 2.5, 3.07, 7, 0.7, 0.02, 0.14, 0.95, { ...c, side: A.iron, top: A.iron });
  const z = 8.2; for (const d of [-0.04, 0.04]) quad(A.pubSign, d < 0 ? [[-5.2, 5.2, z + d], [-4.1, 5.2, z + d], [-4.1, 3.8, z + d], [-5.2, 3.8, z + d]] : [[-4.1, 5.2, z + d], [-5.2, 5.2, z + d], [-5.2, 3.8, z + d], [-4.1, 3.8, z + d]], c);
  quad(A.iron, [[-5.6, 5.35, z], [-4, 5.35, z], [-4, 5.27, z], [-5.6, 5.27, z]], {}); }

// Ground
floor(A.asphalt, -ROAD, ROAD, FROM, TO, 0, 6.4, 8); floor(A.zebra, -ROAD, ROAD, 8, 11, 0.02, 6.4, 3, { clue: 'crossing' });
for (const s of [-1, 1]) { const [a, b] = s > 0 ? [ROAD, WALK] : [-WALK, -ROAD]; floor(A.slabs, a, b, FROM, TO, 0.12, 1.8, 1.8, { light: s > 0 ? 1 : 0.92 }); floor(A.garden, s > 0 ? WALK : -HOUSE, s > 0 ? HOUSE : -WALK, FROM, TO, 0.11, 2, 2); quad(A.kerb, [[s * ROAD, 0.12, FROM], [s * ROAD, 0.12, TO], [s * ROAD, 0, TO], [s * ROAD, 0, FROM]], { light: 0.85, flat: 1 }); }
floor(A.garden, -70, 70, TO, TO + 130, -0.1, 50, 50);
export const groundAt = (x) => (Math.abs(x) > ROAD ? 0.12 : 0.02);

const post = (tex, x, z, w, h, clue) => { sprite(tex, x, 0.12, z, w, h, { clue }); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); };
for (const x of [-3.5, 3.5]) for (const z of [7.7, 11.3]) if ((x > 0) === (z < 9)) post(A.beacon, x, z, 0.6, 3.2, 'crossing');
post(A.postbox, 3.7, 2.6, 0.8, 1.7, 'post'); post(A.stop, -3.6, -1, 0.9, 3.4, 'stop'); sprite(A.toLet, 5.95, 0.12, 14.4, 1.3, 3, { clue: 'board' }); sprite(A.fox, -6.1, 0.12, 24.1, 0.95, 0.86, { clue: 'fox' }); sprite(A.bins, 6.3, 0.12, 19.2, 1.4, 1.1); sprite(A.bins, -6.4, 0.12, -6, 1.4, 1.1);
for (const [x, z] of [[4, 22], [-4, 30]]) post(A.lamp, x, z, 1.6, 7);
for (const [x, z] of [[4, 40], [-4, 44], [4, 62], [-4, -18]]) { sprite(A.lime, x, 0.1, z, 4.6, 6.6); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); }
sprite(A.walker, 4.6, 0.12, 12.5, 0.8, 1.8); sprite(A.walker, -4.7, 0.12, 20, 0.8, 1.8, { light: 0.92 }); solid.push([4.3, 4.9, 12.2, 12.8], [-5, -4.4, 19.7, 20.3]);
car(A.blueCar, -3, 0.6, 1, 0.02, A.rear1); car(A.greyCar, -3, 14, 1, 0.02, A.rear2); car(A.blackCar, 1.3, 15, -1, 0.02, A.front1); car(A.whiteCar, 1.3, 21, -1, 0.02, A.front2); car(A.greyCar, 1.3, 34, -1, 0.02); car(A.blueCar, -3, 38, 1, 0.02);

export const pigeons = flock([[1.6, 4.6, 0.02], [2.3, 5.2, 0.02], [0.9, 5.6, 0.02], [4.8, -2, 0.12]]);
L0.stand(K, L0.paul, 24, 240, 'dome', { k: 1.7 });
export const areas = [[-5.3, 5.3, -13, 36]];
export const START = { x: 1.2, z: -9, yaw: 0.02, pitch: 0.08 };
export const SKY = { tex: A.sky, top: A.SKY.top, below: '#a8a5b8', clue: { id: 'tower', az: [-1.6, 0.9], el: [0.3, 5.8] } };
