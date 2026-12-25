// Shuiwei, an urban village in Futian. z runs north-west, to the Ping An tower.
import { HAN, INK, bowls, city, flats, locals, motos, rider, rows, sticks, wires, writer } from '../asia.mjs';
import { washing } from '../layouts.mjs';
import * as M from '../sights2.mjs';
import { G } from './letters.mjs';
export { ANSWER, CLUES } from './clues.mjs';
const w = writer(G, 'zh');
const phones = rows((s, x, y, i) => { s.rrect(x - 0.11, y - 0.42, 0.22, 0.42, 0.04, INK); s.rect(x - 0.09, y - 0.38, 0.18, 0.34, ['#3f8fe0', '#d8528c', '#5fc49a', '#f2a03a'][i % 4]); }, 0.32);
export const { quads, sprites, solid, tick, pigeons, areas, START, groundAt, SKY } = city({
  road: 0, X: 2.5, base: { w: 8, n: 3, floors: 7, floor: 3, ground: 4, modern: true, trim: '#d9d6d0' }, houses: [{ wall: '#e3d9cc', low: '#cfc4b6', seed: 1, paint: flats({ wall: '#e3d9cc', dark: '#cfc4b6', bars: '#c9ced6', ac: 0.7 }) }, { wall: '#d3b8a8', low: '#bfa494', seed: 2, floors: 8, paint: flats({ wall: '#d3b0a0', dark: '#bf9c8c', bars: '#c9ced6', ac: 0.7 }) }, { wall: '#c4d0d6', low: '#b0bcc2', seed: 3, paint: flats({ wall: '#c4d4da', dark: '#aebfc6', bars: '#c9ced6', ac: 0.6 }) }, { wall: '#e9e4d4', low: '#d5d0c0', seed: 4, floors: 8, paint: flats({ wall: '#ece6d4', dark: '#d6cfbc', bars: '#c9ced6', ac: 0.7 }) }],
  R: [{ name: '手机维修', back: '#23509a', ink: '#ffffff', w: 6, show: phones, clue: 'phones', blades: [{ t: '住宿', back: '#c8202f', y: 4.5, z: 7 }] }, { tags: [{ lines: [['水围村', 24], ['SHUIWEI VILLAGE', 14]], back: '#5b3a2c', u: 0.3, y: 2.3 }, { lines: [['福田口岸', 20], ['TO HONG KONG', 14]], back: '#23509a', u: 4.9, y: 2.3, clue: 'border' }] }, { name: '隆江猪脚饭', back: '#ffd23c', ink: '#c8202f', w: 6.2, show: bowls('#8a4a2c', ['#b9603a', '#5fa25a', '#b9603a']), card: ['猪脚饭', '18元', '椰子鸡', '68元', '肠粉', '8元'], blades: [{ t: '网吧', back: '#3f3f8a', y: 4.5, z: 7 }] }, { name: '烧烤', back: '#2b2a38', ink: '#ff8f5c', w: 5.6, show: sticks() }, { name: '便利店', back: '#f07a1f', ink: '#ffffff', w: 5.6 }],
  L: [{ name: '房屋出租', back: '#c8202f', ink: '#ffffff', w: 6, clue: 'rent', blades: [{ t: '公寓', back: '#2f8f5a', y: 4.5, z: 7 }] }, { name: '湖南米粉', back: '#c8333b', ink: '#ffffff', w: 6, show: bowls('#d8502c'), clue: 'migrants' }, { tags: [{ lines: [['来了就是', 24], ['深圳人', 24]], back: '#c8202f', u: 0.4, y: 1.9, clue: 'slogan' }, { lines: [['华强北', 20], ['HUAQIANGBEI', 14]], back: '#2f8f5a', u: 4.6, y: 2.2, clue: 'market' }] }, { name: '东北饺子', back: '#2f6fb8', ink: '#ffffff', w: 6, clue: 'migrants', blades: [{ t: '网吧', back: '#3f3f8a', y: 4.5, z: 7 }] }],
  walkers: locals(HAN, INK), riders: [rider({ top: '#ffc52e', helmet: '#ffc52e', skin: HAN, bike: INK, box: '#ffc52e' }), rider({ top: '#3f8fe0', helmet: '#3f8fe0', skin: HAN, bike: INK, box: '#3f8fe0' })], riderX: [0.05, -0.95],
  sights: [[M.pingan, 0, 260, 'tower', { k: 0.2 }]], lamps: [], air: 'south', skins: [HAN], walk: ['#aba7a6', '#9f9b9b', '#85817f', 0.3, 0.3], birds: [],
  then({ K }) { wires(K, -2.2, [-13, 15, 40, 66, 92], { n: 9 }); washing(K, 2.5, [-1, 9, 17.5, 26, 33], { y: 8.4 }); motos(K, 1.42, [6.4, 7.2, 8], { colours: ['#c8333b', '#e9e6e0', '#3b3848'], clue: 'scooters' }); },
}, w);
