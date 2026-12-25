// See lisbon/clues.mjs for what each field means.
export const ANSWER = { lat: 44.8237, lng: 20.4642, country: 'RS', name: 'Belgrade, Serbia' };
export const CLUES = [
  { id: 'houses', wide: true, reach: 30, name: 'Houses', see: 'Tall fronts from around 1920, once grand. The plaster is grey from traffic and air conditioners hang everywhere.', tell: 'Old city houses in need of paint: common in the big cities of the Balkans.' },
  { id: 'sign', city: true, reach: 14, name: 'Street sign', see: 'УЛИЦА ЦАРА ДУШАНА, with СТАРИ ГРАД below.', tell: 'Tsar Dušan ruled Serbia around 1350. Stari Grad means old town, and is the central municipality of Belgrade.' },
  { id: 'tram', city: true, reach: 45, name: 'Tram', see: 'Red, with 2 ПРИСТАН on the front.', tell: 'Only Belgrade has trams in Serbia. Line 2 goes round the old town, and people call everything inside it the circle of the two.' },
  { id: 'church', city: true, reach: Infinity, name: 'Church', see: 'Stripes of red and cream, low domes and round arches, right beside the street.', tell: 'The church of St Alexander Nevsky in Dorćol, the old quarter of Belgrade near the Danube.' },
  { id: 'plate', city: true, reach: 5, name: 'Licence plate', see: 'BG 482-KX. The blue band says SRB, and there is a small БГ under a shield.', tell: 'SRB is Serbia. BG is Belgrade, Beograd in Serbian. It is not Bulgaria: there BG stands in the blue band.' },
  { id: 'bakery', reach: 15, name: 'Bakery', see: 'ПЕКАРА. Round pies and rolls in the window.', tell: 'Pekara is Serbian for bakery. Ukrainian and Russian would write пекарня.' },
  { id: 'menu', reach: 8, name: 'Prices', see: 'БУРЕК 220 ДИН, ЈОГУРТ 90 ДИН.', tell: 'Dinars, the money of Serbia. The letter Ј is in Serbian and Macedonian, not in Bulgarian or Russian. Burek with yoghurt is breakfast here.' },
  { id: 'grill', reach: 16, name: 'Restaurant', see: 'КАФАНА, with ЋЕВАПИ in the window and checked tablecloths.', tell: 'The letter Ћ exists only in Serbian. A kafana is an old kind of inn, with grilled meat and music.' },
  { id: 'latin', reach: 15, name: 'Pharmacy', see: 'APOTEKA, in Latin letters, with a green cross. The shops beside it use Cyrillic.', tell: 'Serbian is written in both alphabets, often in one street.' },
  { id: 'paint', city: true, reach: 18, name: 'Wall paintings', see: 'ДЕЛИЈЕ in red and white, and ГРОБАРИ in black and white.', tell: 'The fans of Red Star and of Partizan. Both football clubs are from Belgrade, and their supporters paint the whole city.' },
  { id: 'ways', city: true, reach: 16, name: 'Brown sign', see: 'КАЛЕМЕГДАН, with KALEMEGDAN below and an arrow.', tell: 'The fortress of Belgrade, above the place where the Sava flows into the Danube.' },
  { id: 'kiosk', reach: 14, name: 'Kiosk', see: 'A small kiosk full of newspapers. On it: ШТАМПА.', tell: 'Štampa means press in Serbian. Kiosks like this also sell bus tickets, drinks and cigarettes.' },
];
