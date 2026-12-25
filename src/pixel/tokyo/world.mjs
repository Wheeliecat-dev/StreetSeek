// The path along the cemetery of Yanaka. z runs east-south-east, to the Skytree.
import { HAN, INK, S, buns, city, lamps, locals, rows, stood, texture, timber, vending, wires, writer } from '../asia.mjs';
import { lowWall } from '../layouts.mjs';
import { rnd } from '../gfx.mjs';
import { TREES } from '../town.mjs';
import * as M from '../sights2.mjs';
import { G } from './letters.mjs';
export { ANSWER, CLUES } from './clues.mjs';
const w = writer(G, 'ja');
const tails = rows((s, x, y, i) => { const c = ['#d99a4e', '#5b3a2c', '#f0dcb0'][i % 3]; s.rrect(x - 0.05, y - 0.46, 0.1, 0.42, 0.05, c); s.ell(x, y - 0.46, 0.055, 0.05, '#f7efe0'); }, 0.24);
const cat = texture(0.8, 0.75, 40, (s) => { s.ell(0.42, 0.5, 0.25, 0.23, '#ffffff'); s.ell(0.5, 0.44, 0.13, 0.12, '#e0903a'); s.ell(0.3, 0.24, 0.17, 0.15, '#ffffff'); s.poly([[0.15, 0.18], [0.17, 0], [0.28, 0.12]], '#e0903a'); s.poly([[0.33, 0.12], [0.44, 0], [0.45, 0.18]], '#2b2a38'); s.rect(0.22, 0.22, 0.035, 0.05, INK); s.rect(0.35, 0.22, 0.035, 0.05, INK); s.bend([[0.64, 0.6], [0.78, 0.5], [0.72, 0.3]], 0.07, '#2b2a38'); s.rect(0.2, 0.68, 0.45, 0.05, '#ffffff'); });
const plate = (a, b) => w.reg([[a, 11], [b, 14]], { ink: '#1f6f4a', w: 0.66, h: 0.36 });
export const { quads, sprites, solid, tick, pigeons, areas, START, groundAt, SKY } = city({
  left: 'park', width: 34, parkGround: S.pave('#c9c0b0', '#c0b7a7', '#b5ab9b', 1, 1), parkTrees: 0, start: { yaw: -0.3 },
  road: 2.6, X: 4.6, lht: true, zebra: false, base: { w: 7.4, n: 2, floors: 2, floor: 3, ground: 3.9, roof: '#5d6472' }, houses: [{ wall: '#e6d9c0', low: '#d2c4a8', seed: 1, paint: timber() }, { wall: '#d9d4cc', low: '#c4beb4', seed: 2, floors: 3, modern: true, trim: '#b9b3aa' }, { wall: '#e6d9c0', low: '#d2c4a8', seed: 3, paint: timber({ wood: '#4a3a34', dark: '#33282a', wall: '#d9c9a8' }) }, { wall: '#cfc4b0', low: '#bbb09b', seed: 4, floors: 3, modern: true, trim: '#e6dfd2' }, { wall: '#e6d9c0', low: '#d2c4a8', seed: 5, paint: timber({ wood: '#8a5f42', dark: '#5f4030' }) }],
  R: [{ name: '和菓子', back: '#5b2f3a', ink: '#ffe9d0', w: 5, show: buns('#f7d3dc', '#4c9b57'), blades: [{ t: 'だんご', back: '#f4ead0', ink: '#8a3b2e', y: 4.2, z: 5.6 }], card: ['草だんご', '120円', '豆大福', '180円'] }, { tags: [{ lines: [['台東区', 14], ['谷中七丁目', 20]], back: '#23509a', u: 0.5, y: 2.2, clue: 'sign' }, { lines: [['警視庁', 20], ['下谷警察署', 14]], back: '#ffffff', ink: '#23407c', u: 3.4, y: 2.2, clue: 'police' }] }, { name: '猫のしっぽ', back: '#e3b54a', ink: '#3b2a22', w: 5.4, size: 20, show: tails, clue: 'cats' }, { name: '花', back: '#3f8f52', ink: '#ffffff', w: 5, show: S.goods(['#ff9ec4', '#ffffff', '#ffc52e']), tags: [{ lines: [['TEL 03-3821', 14]], back: '#ffffff', ink: INK, u: 0.5, y: 4.3, clue: 'phone' }] }, { name: '豆腐', back: '#f4f1ea', ink: '#23407c', w: 5 }],
  L: [],
  walkers: locals(HAN, INK), riders: [],
  autos: [['city', 'white', plate('足立 580', 'あ 27-14'), { x: -2.5, z: 19, right: false }], ['van', 'silver', plate('足立 400', 'さ 63-05'), { x: 0.6, z: 38, right: true }]], sights: [[M.skytree, 1, 300, 'tower', { k: 0.14 }]], lamps: [], walk: ['#a9a6aa', '#9d9a9f', '#8b888e', 0.5, 0.5], air: 'clear', cats: [], birds: [[1.4, 5], [1.9, 5.6]],
  then({ K, X }) {
    // Graves in rows, with thin wooden boards behind them, under cherry trees
    lowWall(K, -X - 0.1, -40, 110, 0.95, S.pave('#b3aca2', '#a59e94', '#8d867d', 0.5, 0.3), { cap: '#c9c2b8' }); K.solid.push([-X - 0.3, -X + 0.1, -40, 110]);
    const grave = (i) => texture(2.2, 2.6, 34, (s) => { const c = ['#a9a8ac', '#8f9096', '#77787f'][i % 3], d = ['#8f8e94', '#777880', '#5f6068'][i % 3]; for (let k = 0; k < 3 + (i % 3); k++) { s.poly([[1.35 + k * 0.17, 0.35], [1.42 + k * 0.17, 0.12], [1.49 + k * 0.17, 0.35], [1.49 + k * 0.17, 2.2], [1.35 + k * 0.17, 2.2]], '#d9b98a'); for (let q = 0; q < 5; q++) s.rect(1.4 + k * 0.17, 0.5 + q * 0.25, 0.05, 0.14, '#4a3a34'); } s.rect(0, 2.25, 2.2, 0.35, '#b9b4ae'); s.rect(0.35, 1.95, 1.5, 0.32, d); s.rect(0.5, 1.7, 1.2, 0.27, c); s.rect(0.72, 0.55, 0.75, 1.17, c); s.rect(1.3, 0.55, 0.17, 1.17, d); for (let q = 0; q < 4; q++) { s.rect(0.98, 0.7 + q * 0.23, 0.2, 0.04, '#f4f1ea'); s.rect(1.06, 0.68 + q * 0.23, 0.04, 0.16, '#f4f1ea'); s.rect(1, 0.8 + q * 0.23, 0.16, 0.03, '#f4f1ea'); } for (const x of [0.5, 1.6]) { s.rect(x, 1.75, 0.1, 0.25, '#8d8790'); s.ell(x + 0.05, 1.66, 0.13, 0.13, i % 2 ? '#4c9b57' : '#e4a0b4'); } }), G5 = [0, 1, 2, 3, 4].map(grave);
    for (let r = 0; r < 8; r++) for (let i = 0; i < 26; i++) if (rnd(r * 31 + i) > 0.12) K.sprite(G5[(r * 2 + i) % 5], -X - 2 - r * 4, 0.1, -20 + i * 3.4 + (r % 2) * 1.5, 2.2, 2.6 + rnd(i + r) * 0.4, { clue: 'graves' });
    for (let i = 0; i < 15; i++) K.sprite(TREES.pink, -X - 1.6 - (i % 3) * 9, 0.1, -16 + i * 7.6, 7, 8.6, { clue: 'graves' }); { const t = w.tag([['谷中霊園', 24]], { back: '#f4ead0', ink: INK, pad: 6 }); stood(K, -X + 0.35, 6.4, 1.2, t, 'graves'); } wires(K, 3, [-14, 12, 36, 62, 90], { n: 5 }); vending(K, 'R', X, 17.4); lamps(K, 'R', X, -13.4, 5, { clue: undefined }); for (const [x, y, z] of [[3.7, 0.12, 2.4], [-3.7, 0.12, 5.2], [3.8, 0.12, 9.4]]) K.sprite(cat, x, y, z, 0.8, 0.75, { clue: 'cats' });
    stood(K, 2.7, 6.2, 2.2, w.tag([['止まれ', 20]], { back: '#d8202f', pad: 7 }), 'stop'); K.floor(texture(2.1, 1.6, 26, (s) => w.W.text(s, '止まれ', 1.05, 0.4, '#f4f4f6', 1 / 26, 0.5, 18)), -2.3, -0.2, -3, -1.4, 0.025, 2.1, 1.6, { clue: 'stop' }); },
}, w);
