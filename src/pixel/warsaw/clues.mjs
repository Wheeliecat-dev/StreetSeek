// See lisbon/clues.mjs for what each field means.
export const ANSWER = { lat: 52.2445, lng: 21.084, country: 'PL', name: 'Warsaw, Poland' };
export const CLUES = [
  { id: 'flats', wide: true, reach: 26, name: 'Flats', see: 'Tall panel flats, neatly packed in smooth plaster with pastel colour bands. The balconies all match.', tell: 'Poland insulated and painted most of its panel blocks after 1990. Further east, they often stay grey and every balcony is different.' },
  { id: 'sign', city: true, reach: 14, name: 'Street sign', see: 'GROCHOWSKA 119 on blue, with PRAGA-POŁUDNIE on a red strip.', tell: 'Blue signs with a red strip are the city signs of Warsaw. Praga is not Prague here: Praga-Południe is a district of Warsaw, east of the river.' },
  { id: 'bar', reach: 15, name: 'Eating place', see: 'BAR MLECZNY. Lace curtains and plain tables behind the glass.', tell: 'A milk bar: a cheap canteen with home cooking, known all over Poland.' },
  { id: 'menu', reach: 8, name: 'Menu', see: 'PIEROGI 16 ZŁ, ŻUREK 11 ZŁ, KOMPOT 4 ZŁ.', tell: 'ZŁ is the złoty, the money of Poland. The letter Ł is a strong sign of Polish.' },
  { id: 'tram', city: true, reach: 16, name: 'Tram', see: 'A yellow and red tram. Line 6, GOCŁAWEK.', tell: 'Yellow and red are the colours of Warsaw, and of its trams. Gocławek is the end of the line in the east of the city.' },
  { id: 'plate', city: true, reach: 5, name: 'Licence plate', see: 'White, with a blue EU strip that says PL. The number starts with WF.', tell: 'The first letter is the region: W is Mazovia, around Warsaw. WF is the district Praga-Południe.' },
  { id: 'lockers', reach: 12, name: 'Yellow lockers', see: 'A wall of small doors with a screen. PACZKI 24/7.', tell: 'Paczki are parcels. Poland has parcel lockers on almost every corner.' },
  { id: 'shrine', city: true, reach: 13, name: 'Shrine', see: 'A small chapel for Mary in the middle of a yard, with flowers and red candles.', tell: 'Yard shrines are typical of Praga, the east side of Warsaw. Many were built during the Second World War, when people prayed in their yards.' },
  { id: 'trzepak', reach: 10, name: 'Metal frame', see: 'Two bars on posts, with a rug over the top one.', tell: 'A trzepak, for beating carpets. It stands in old yards all over Poland, and children climb on it.' },
  { id: 'mural', city: true, reach: 45, name: 'Wall painting', see: 'A mermaid with a sword and a round shield.', tell: 'The mermaid, Syrenka, is the symbol of Warsaw and is on its coat of arms.' },
  { id: 'palace', city: true, reach: Infinity, name: 'Skyline', see: 'A stepped stone tower with a needle on top, between glass towers.', tell: 'The Palace of Culture and Science, from 1955, in the centre of Warsaw. You look at it from the east side of the Vistula.' },
  { id: 'florian', city: true, reach: Infinity, name: 'Church', see: 'Two sharp red brick towers, side by side.', tell: 'St Florian\'s Cathedral, in the Praga district. German troops blew it up in 1944, and Warsaw built it again.' },
];
