// See lisbon/clues.mjs for what each field means.
export const ANSWER = { lat: 50.439, lng: 30.5985, country: 'UA', name: 'Kyiv, Ukraine' };
export const CLUES = [
  { id: 'flats', wide: true, reach: 24, name: 'Flats', see: 'Big blocks made of concrete panels. Every balcony is closed in differently.', tell: 'Panel blocks with balconies that people glazed themselves stand all over the former Soviet Union.' },
  { id: 'sign', city: true, reach: 14, name: 'Street sign', see: 'РУСАНІВСЬКА НАБЕРЕЖНА. Look at the letter І.', tell: 'Ukrainian and Belarusian use І. Russian and Bulgarian do not. Naberezhna means embankment: Rusanivka is a part of Kyiv on the Dnipro.' },
  { id: 'shop', reach: 14, name: 'Shop name', see: 'ПРОДУКТИ, with an И at the end.', tell: 'Groceries. Ukrainian ends this word with И, Russian with Ы. Belarusian has no И at all.' },
  { id: 'coffee', reach: 8, name: 'Coffee stand', see: 'КАВА 45₴. The price has a sign like an S with two lines.', tell: '₴ is the hryvnia, the money of Ukraine.' },
  { id: 'bus', city: true, reach: 13, name: 'Bus', see: 'A small yellow bus. The board says ЛІВОБЕРЕЖНА.', tell: 'A marshrutka. Most in Kyiv are small yellow Bohdan buses. Livoberezhna means left bank, and is a metro station in Kyiv.' },
  { id: 'plate', city: true, reach: 5, name: 'Licence plate', see: 'Blue strip on the left, then AA, four digits and two letters.', tell: 'Two letters, four digits, two letters is the Ukrainian order. The first two are the region, and AA is Kyiv.' },
  { id: 'chestnut', city: true, wide: true, reach: 13, name: 'Trees', see: 'White candles of flowers, big leaves, and trunks painted white.', tell: 'Horse chestnuts, the tree of Kyiv. They flower in May. White trunks are common in all of eastern Europe.' },
  { id: 'entrance', reach: 9, name: 'Entrance', see: "ПІД'ЇЗД 2. One letter is an І with two dots.", tell: "Pid'yizd is the entrance of a block of flats. Ї is the best letter to know: almost only Ukrainian has it." },
  { id: 'swan', reach: 9, name: 'Yard decoration', see: 'Swans cut from old car tyres.', tell: 'Tyre swans decorate yards in Ukraine and other countries of the former Soviet Union.' },
  { id: 'domes', city: true, reach: Infinity, name: 'Far shore', see: 'Gold domes and a tall white bell tower on a green hill, over a wide river.', tell: 'Kyiv Pechersk Lavra, a monastery on the high right bank of the Dnipro. You stand on the low left bank.' },
];
