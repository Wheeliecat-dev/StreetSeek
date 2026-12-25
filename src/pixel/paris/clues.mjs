// See lisbon/clues.mjs for what each field means.
export const ANSWER = { lat: 48.8652, lng: 2.3765, country: 'FR', name: 'Paris, France' };
export const CLUES = [
  { id: 'houses', city: true, wide: true, reach: 26, name: 'Houses', see: 'Cream stone, all the same height. A long iron balcony on the second floor and on the fifth, and a steep grey roof.', tell: 'The Haussmann style of the 19th century. Whole streets of Paris look like this.' },
  { id: 'roofs', city: true, reach: 125, name: 'Roofs', see: 'Zinc roofs, and flat chimney walls with a row of small orange pots.', tell: 'The roofs of Paris are mostly zinc. Each pot belonged to one fireplace.' },
  { id: 'sign', city: true, reach: 13, name: 'Street sign', see: 'RUE OBERKAMPF, white on blue with a green edge. On top: 11E ARRT.', tell: 'Blue plates with the number of the arrondissement on top are the street signs of Paris. The 11th is on the east side.' },
  { id: 'bakery', reach: 14, name: 'Bakery', see: 'BOULANGERIE. Long loaves in baskets, croissants in front.', tell: 'French for bakery.' },
  { id: 'tabac', reach: 16, name: 'Red diamond', see: 'A long red diamond on the wall. It says TABAC.', tell: 'The carotte. Every tobacco shop in France hangs one outside.' },
  { id: 'cafe', reach: 14, name: 'Café', see: 'CAFÉ DU COIN. Small round tables, and all chairs look at the street.', tell: 'Du coin means on the corner. Chairs in rows that face the street are typical of Paris.' },
  { id: 'menu', reach: 8, name: 'Menu', see: 'PLAT DU JOUR 14,50 €, UN DEMI 4,20 €.', tell: 'Euro prices, in French. Un demi is a small beer in France.' },
  { id: 'column', city: true, reach: 15, name: 'Column', see: 'A thick dark green column with theatre posters and a small dome on top.', tell: 'A Morris column. Paris has had them for its posters since the 19th century.' },
  { id: 'fountain', city: true, reach: 13, name: 'Fountain', see: 'Four small iron women hold up a dome. Water runs between them.', tell: 'A Wallace fountain, with free drinking water. Around a hundred stand in Paris.' },
  { id: 'plate', city: true, reach: 5, name: 'Licence plate', see: 'GH-482-KT. Blue on both ends: F on the left, 75 on the right.', tell: 'F is France. The number on the right is a department, chosen by the owner, and 75 is Paris.' },
  { id: 'bikes', city: true, reach: 14, name: 'Hire bikes', see: 'A row of heavy bikes, most of them green and some blue. The sign says VÉLIB\'.', tell: 'The hire bikes of Paris. Green ones are normal, blue ones are electric. Lyon and Marseille have other names and colours.' },
  { id: 'bench', city: true, reach: 10, name: 'Bench', see: 'Dark green, with iron legs and a back in the middle, so that people can sit on both sides.', tell: 'The double bench that Gabriel Davioud designed for the boulevards of Paris in the 19th century.' },
  { id: 'mosaic', city: true, reach: 10, name: 'Mosaic', see: 'A small creature made of bathroom tiles, high on the wall. It looks like an old computer game.', tell: 'Street art in the style of Invader, who started in Paris in the 1990s. No other city has as many.' },
  { id: 'flowers', reach: 14, name: 'Flower shop', see: 'FLEURISTE. Buckets of flowers fill the pavement.', tell: 'French for florist.' },
  { id: 'fruit', reach: 14, name: 'Greengrocer', see: 'PRIMEUR. Boxes of fruit under a striped awning.', tell: 'French for a shop with fresh fruit and vegetables.' },
  { id: 'bin', city: true, reach: 9, name: 'Litter bin', see: 'Only a ring on a post, with a see-through bag.', tell: 'Paris swapped its closed bins for clear bags after bomb attacks in the 1990s, so that everyone can see what is inside.' },
  { id: 'church', city: true, reach: Infinity, name: 'Church', see: 'One very tall stone bell tower with a pointed roof.', tell: 'Notre-Dame-de-la-Croix, in Ménilmontant. Its tower stands above the street that carries on where Rue Oberkampf ends.' },
];
