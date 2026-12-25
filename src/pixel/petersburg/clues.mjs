// See lisbon/clues.mjs for what each field means.
export const ANSWER = { lat: 59.9262, lng: 30.302, country: 'RU', name: 'St Petersburg, Russia' };
export const CLUES = [
  { id: 'shop', reach: 15, name: 'Shop name', see: 'ПРОДУКТЫ, with an Ы at the end.', tell: 'Groceries. Russian ends this word with Ы, Ukrainian with И. The letter Ы is used in Russian and Belarusian, not in Ukrainian, Bulgarian or Serbian.' },
  { id: 'sign', city: true, reach: 14, name: 'Street sign', see: 'НАБ. КАНАЛА ГРИБОЕДОВА 97, with GRIBOEDOV CANAL EMB. below.', tell: 'Naberezhnaya means embankment. The Griboyedov canal runs through the old centre of St Petersburg.' },
  { id: 'cafe', city: true, reach: 14, name: 'Café', see: 'ПЫШЕЧНАЯ. A heap of rings with sugar in the window.', tell: 'A doughnut café. In St Petersburg a doughnut is a pyshka, in Moscow a ponchik.' },
  { id: 'menu', reach: 8, name: 'Menu', see: 'ПЫШКА 35₽. The price has a sign like a P with a line through it.', tell: '₽ is the rouble, the money of Russia.' },
  { id: 'clock', city: true, reach: 14, name: 'Clock', see: 'АПТЕКА, a green cross, and 23:40. But it is still light.', tell: 'Almost midnight and no darkness: this is far north, in June. St Petersburg calls them the white nights.' },
  { id: 'plate', city: true, reach: 5, name: 'Licence plate', see: 'А 482 ВТ, and 78 in a box of its own on the right.', tell: 'One letter, three digits, two letters is the Russian order. The box holds the region, and 78 is St Petersburg.' },
  { id: 'boat', city: true, reach: 22, name: 'Boat', see: 'A low boat with many windows. Its name is НЕВА.', tell: 'Neva is the river of St Petersburg. Low boats show visitors the canals, because the bridges are low.' },
  { id: 'yard', city: true, wide: true, reach: 14, name: 'Yard', see: 'Walls on all four sides, and only a small piece of sky.', tell: 'A well yard. The old centre of St Petersburg is full of them, one behind the other, with arches between.' },
  { id: 'entrance', city: true, reach: 10, name: 'Entrance', see: 'ПАРАДНАЯ 2, КВ. 14-26.', tell: 'The entrance of a block of flats. Most of Russia says podyezd. Paradnaya is the best known word of St Petersburg.' },
  { id: 'wrap', city: true, reach: 15, name: 'Snack bar', see: 'ШАВЕРМА. Meat turns on a spit in the window.', tell: 'Shawarma. St Petersburg writes shaverma, Moscow shaurma.' },
  { id: 'griffins', city: true, reach: 20, name: 'Footbridge', see: 'Black beasts with golden wings sit at the ends of the bridge, each with a lamp on its head.', tell: 'The griffins of the Bank Bridge, from 1826. The bridge hangs from chains in their mouths. It crosses the Griboyedov canal in St Petersburg.' },
  { id: 'columns', city: true, reach: 95, name: 'Colonnade', see: 'A long row of tall stone columns, with a grey dome behind.', tell: 'Kazan Cathedral, on Nevsky Prospekt. Its columns were made to look like those of St Peter in Rome.' },
  { id: 'globe', city: true, reach: 90, name: 'Corner tower', see: 'A small tower on a roof, with a globe of glass on top.', tell: 'The Singer House, built in 1904 for the makers of sewing machines. It has long been the best known bookshop of St Petersburg.' },
  { id: 'church', city: true, reach: Infinity, name: 'Church', see: 'Where the canal ends: red brick, and onion domes in many colours.', tell: 'The Church of the Saviour on the Spilled Blood. It stands where Tsar Alexander II was killed in 1881, on this canal.' },
  { id: 'dome', city: true, reach: Infinity, name: 'Skyline', see: 'One big gold dome on a ring of columns, with small towers around it.', tell: "St Isaac's Cathedral, in the centre of St Petersburg." },
];
