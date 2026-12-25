// A lane in Bukchon with old houses, downhill. z runs south, to Namsan.
import { HAN, INK, buns, city, dress, locals, stood, writer } from '../asia.mjs';
import { hanok, hill, slope } from '../layouts.mjs';
import * as M from '../sights2.mjs';
import { G } from './letters.mjs';
import { ANSWER, CLUES } from './clues.mjs';
export { ANSWER, CLUES };
const w = writer(G, 'ko');
// Visitors in rented dresses with wide skirts
const silk = (top, skirt) => dress({ skin: HAN, hair: INK, top, low: skirt, legs: skirt }, 'sari', skirt, '#ffffff');
const people = locals(HAN, INK, [silk('#ffd9e0', '#c8333b'), undefined, silk('#d8f0dc', '#3f5fa8'), undefined, silk('#ffeaa0', '#d8528c')]);
export const { quads, sprites, solid, tick, pigeons, areas, START, groundAt, SKY } = hill(city({
  road: 0, X: 3.5, base: { w: 9, n: 3, floors: 1, floor: 3, ground: 4.6, wall: '#f0ead8', low: '#e0d8c2', roof: '#4a4e5a' }, houses: [{ seed: 1, paint: hanok() }, { seed: 2, w: 8, paint: hanok({ wall: '#e9dfc8', wood: '#5b3f30' }) }, { seed: 3, w: 10, paint: hanok({ wall: '#b9765c', wood: '#6d4a38' }) }, { seed: 4, paint: hanok({ wall: '#f4f0e4', wood: '#7a523c', stone: '#a89f98' }) }],
  R: [{ tags: [{ lines: [['북촌로11길', 24], ['Bukchon-ro 11-gil', 14]], back: '#23509a', u: 0.4, y: 2.9 }] }, { name: '전통찻집', back: '#5b3a2c', ink: '#ffe9b8', w: 5, show: buns('#f4dce4', '#7fae8a'), clue: 'tea', card: ['쌍화차', '12,000원', '식혜', '7,000원', '인절미', '8,000원'] }, { name: '북촌 한복', back: '#f4f1ea', ink: '#c8333b', w: 5, show: buns('#d8528c', '#3f5fa8'), clue: 'hanbok' }, { tags: [{ lines: [['02-765', 14]], back: '#ffffff', ink: INK, u: 0.4, y: 2.9, clue: 'phone' }] }],
  L: [{ tags: [{ lines: [['정숙', 28], ['Quiet please', 14], ['10:00 - 17:00', 14]], back: '#ffffff', ink: '#c8202f', u: 0.4, y: 1.9, clue: 'quiet' }] }, null, { tags: [{ lines: [['02-765', 14]], back: '#ffffff', ink: INK, u: 0.4, y: 2.9, clue: 'phone' }, { lines: [['북촌로11길', 24], ['Bukchon-ro 11-gil', 14]], back: '#23509a', u: 4.6, y: 2.9 }] }],
  walkers: people, sights: [[M.namsan, 0, 330, 'tower', { k: 0.42, y: 8 }]], lamps: [[-2.9, 13], [2.9, 40]], air: 'clear', skins: [HAN], walk: ['#c4bcb4', '#b7aea6', '#9a918b', 0.6, 0.3], to: 100, end: 'open',
  then({ K }) { const t = w.tag([['안국역', 24], ['Anguk Station', 8]], { back: '#5b3a2c', ink: '#ffffff', edge: '#f07a1f', pad: 8 }); stood(K, 2.2, 7, 2, t, 'subway'); },
}, w), slope([[-60, 5], [-14, 1.2], [-6, 0], [70, -11], [118, -14]]), { lift: 0.07, clues: CLUES });
