// See lisbon/clues.mjs for what each field means.
export const ANSWER = { lat: 51.9142, lng: 4.4806, country: 'NL', name: 'Rotterdam, Netherlands' };
export const CLUES = [
  { id: 'flats', city: true, wide: true, reach: 34, name: 'Buildings', see: 'Straight blocks of concrete, brick and glass, with shops below. Not one old house in the street.', tell: 'Bombs and fire destroyed the centre of Rotterdam in May 1940. It was built anew from the ground, and that shows.' },
  { id: 'bridge', city: true, reach: Infinity, name: 'Bridge', see: 'A white bridge with one tall, bent leg and a fan of cables.', tell: 'The Erasmus Bridge over the Maas. Rotterdammers call it the Swan.' },
  { id: 'tram', city: true, reach: 45, name: 'Tram', see: 'RET on the side, and 3 BEVERWAARD on the front.', tell: 'RET runs the trams and the metro in Rotterdam. Beverwaard is a district in the far south east.' },
  { id: 'sign', city: true, reach: 14, name: 'Street sign', see: 'SCHIEDAMSEDIJK, white on blue.', tell: 'The dike towards Schiedam, the town next to Rotterdam. It runs from the centre to the big bridge.' },
  { id: 'snack', city: true, reach: 16, name: 'Snack bar', see: 'KAPSALON. Meat on a spit, and trays of chips.', tell: 'Chips, meat, melted cheese and salad in one tray. Thought up in Rotterdam in 2003, for a hairdresser: kapsalon means hair salon.' },
  { id: 'menu', reach: 8, name: 'Prices', see: 'KAPSALON 9,50 €, PATAT 4,00 €, KROKET 2,75 €.', tell: 'Euros, and Dutch words. Patat is what the north and west of the Netherlands call chips. The south says friet.' },
  { id: 'cranes', city: true, reach: 70, name: 'Cranes', see: 'Old harbour cranes on rails, right beside the street.', tell: 'The harbour museum in the Leuvehaven. Rotterdam has the largest port in Europe.' },
  { id: 'taxi', city: true, reach: 40, name: 'Small boat', see: 'A fast little boat, yellow and black, with TAXI on it.', tell: 'A water taxi. They race across the Maas in Rotterdam all day.' },
  { id: 'flag', city: true, reach: 26, name: 'Flag', see: 'Green, white, green.', tell: 'The flag of Rotterdam.' },
  { id: 'ways', city: true, reach: 16, name: 'Signpost', see: 'Blue, with white arrows: MAASTUNNEL, EUROMAST, CENTRUM.', tell: 'Blue signs with white letters are Dutch. The tunnel under the Maas and the Euromast tower are both in Rotterdam.' },
  { id: 'path', reach: 10, name: 'Red lane', see: 'A smooth red lane between road and pavement, with a white bike on it.', tell: 'Bike lanes of red asphalt are typical of the Netherlands.' },
  { id: 'plate', reach: 5, name: 'Licence plate', see: 'Yellow, with NL in a blue band. ZT-638-P.', tell: 'Yellow with dashes: Dutch. It says nothing about the city.' },
];
