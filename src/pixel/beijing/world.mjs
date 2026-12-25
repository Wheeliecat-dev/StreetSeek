// Fangzhuanchang Hutong, a lane between courtyard walls. z runs west-north-west, to the Drum Tower.
import { HAN, INK, auto, bowls, city, lamps, locals, stall, texture, wires, writer } from '../asia.mjs';
import { siheyuan } from '../layouts.mjs';
import { TREES } from '../town.mjs';
import * as M from '../sights2.mjs';
import { G } from './letters.mjs';
export { ANSWER, CLUES } from './clues.mjs';
const w = writer(G, 'zh'), blue = (t) => w.reg([[t, 14]], { back: '#23509a', ink: '#ffffff', w: 0.88, h: 0.28 }), green = (t) => w.reg([[t, 14]], { back: '#a9dcb0', w: 0.96, h: 0.28 });
const candied = (s, W) => { s.rect(0.2, 0.1, W - 0.4, 0.5, '#e8d6b4'); for (let i = 0; i < W * 5 - 2; i++) { const x = 0.25 + i * 0.19; for (let k = 0; k < 4; k++) s.ell(x, 0.14 + k * 0.1, 0.05, 0.05, k % 2 ? '#e4323c' : '#c8202f'); } };
const bikes = (c) => texture(1.8, 1.1, 40, (s) => { for (const x of [0.4, 1.4]) { s.ring(x, 0.76, 0.32, 0.05, INK); s.ell(x, 0.76, 0.06, 0.06, c); } s.line(0.4, 0.76, 0.65, 0.35, 0.08, c); s.line(0.65, 0.4, 1.1, 0.6, 0.09, c); s.line(1.1, 0.6, 1.4, 0.76, 0.08, c); s.line(1.1, 0.7, 1.15, 0.28, 0.06, c); s.rect(1, 0.24, 0.32, 0.07, INK); s.rect(0.48, 0.2, 0.26, 0.05, INK); s.rect(0.36, 0.32, 0.3, 0.2, '#6d6b7a'); });
export const { quads, sprites, solid, tick, pigeons, areas, START, groundAt, SKY } = city({
  road: 0, X: 3.5, base: { w: 9.6, n: 3, floors: 1, floor: 3, ground: 4.1, wall: '#94938f', low: '#84837f', roof: '#6a6f74' }, houses: [{ seed: 1, paint: siheyuan() }, { seed: 2, w: 8.4, paint: siheyuan({ brick: '#a09f9a', joint: '#8f8e89' }) }, { seed: 3, w: 11, paint: siheyuan({ gate: '#7a2a26' }) }, { seed: 4, paint: siheyuan({ brick: '#8a8984', joint: '#7a7974', gate: '#2f5a4a' }) }],
  R: [{ tags: [{ lines: [['方砖厂胡同', 24], ['FANGZHUANCHANG HUTONG', 14]], back: '#c8202f', u: 0.3, y: 2 }] }, { name: '老北京炸酱面', back: '#7a2a22', ink: '#ffd98a', w: 6.6, show: bowls('#e8c98a', ['#5b2f1f', '#5fa25a', '#d8528c']), clue: 'noodles', card: ['炸酱面', '28元', '豆汁', '6元', '卤煮火烧', '38元'] }, null, { name: '小卖部', back: '#e9e6e0', ink: '#c8202f', w: 5.6 }],
  L: [{ tags: [{ lines: [['公共厕所', 24], ['TOILET', 14]], back: '#2f6fb8', u: 0.3, y: 2, clue: 'toilet' }] }, { tags: [{ lines: [['电话 010-6401', 14]], back: '#ffffff', ink: INK, u: 0.4, y: 1.9, clue: 'phone' }] }, { tags: [{ lines: [['方砖厂胡同', 24], ['FANGZHUANCHANG HUTONG', 14]], back: '#c8202f', u: 0.3, y: 2 }] }],
  walkers: locals(HAN, INK), sights: [[M.drum, 9, 150, 'tower', { k: 0.8 }]], air: 'pale', skins: [HAN], walk: ['#a5a29f', '#999693', '#7f7c79', 0.7, 0.35], lamps: [[-2.9, 12], [2.9, 41]], to: 96, end: 'open', cats: [[-2.7, 3.4]],
  then({ K, X }) { lamps(K, 'R', X, 1.2, 6, { c: '#d8202f', gap: 0.95, d: 0.5, clue: 'noodles' }); auto(K, 'suv', 'white', 1.35, 25.2, 1, { y: 0.12, plate: blue('京N·47K82') }); auto(K, 'electric', 'black', -3.3, 34, -1, { y: 0.12, plate: green('京AD·18264') });
    stall(K, -3.1, 7.4, w.tag([['冰糖葫芦', 18]], { back: '#c8202f', edge: '#c8202f' }), { back: '#c8202f', roof: '#c8202f', show: candied, w: 2.3, clue: 'candy' }); ['#ffd23c', '#3f8fe0', '#ffd23c'].forEach((c, i) => { K.sprite(bikes(c), 2.4, 0.12, 9.6 + i * 0.75, 1.8, 1.1, { clue: 'bikes' }); }); K.solid.push([1.7, 3.2, 9.4, 11.3]);
    // Scholar trees lean over the walls, and wires cross the sky
    for (const [x, z] of [[-6, -6], [6.4, 10], [-6.2, 20], [6, 33], [-6, 46], [6.2, 62], [-6.4, 78]]) K.sprite(TREES.lime, x, 0.1, z, 8, 10.5); wires(K, -3.2, [-12, 17, 45, 74], { n: 4 });
    // Two people at a game of chess
    K.sprite(texture(2.3, 1.4, 40, (s) => { s.rect(0.75, 0.75, 0.8, 0.08, '#8a5a34'); s.rect(0.85, 0.83, 0.07, 0.5, '#5b3a2c'); s.rect(1.38, 0.83, 0.07, 0.5, '#5b3a2c'); for (let i = 0; i < 6; i++) s.ell(0.84 + i * 0.12, 0.72, 0.045, 0.03, i % 2 ? '#c8202f' : INK); for (const [x, c, h] of [[0.4, '#e9e6e0', '#8d8790'], [1.9, '#3f6fa3', '#c9c4cc']]) { s.rrect(x - 0.22, 0.5, 0.44, 0.5, 0.1, c); s.ell(x, 0.32, 0.15, 0.18, HAN); s.ell(x, 0.21, 0.16, 0.09, h); s.rect(x - 0.18, 0.98, 0.36, 0.14, '#3c4a78'); s.rect(x - 0.16, 1.1, 0.1, 0.28, '#3c4a78'); s.rect(x + 0.06, 1.1, 0.1, 0.28, '#3c4a78'); } }), 2.3, 0.12, 14.6, 2.3, 1.4, { clue: 'chess' }); K.solid.push([1.2, 3.4, 14.3, 14.9]); },
}, w);
