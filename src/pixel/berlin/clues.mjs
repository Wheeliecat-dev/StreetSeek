// See lisbon/clues.mjs for what each field means.
export const ANSWER = { lat: 52.5393, lng: 13.4098, country: 'DE', name: 'Berlin, Germany' };
export const CLUES = [
  { id: 'houses', city: true, wide: true, reach: 28, name: 'Houses', see: 'Five floors, tall windows, plaster frames above them and a big door to a courtyard. Spray paint as high as an arm can reach.', tell: 'Tenements from around 1900, called Altbau. The inner districts of Berlin are full of them, and of graffiti.' },
  { id: 'sign', city: true, reach: 13, name: 'Street sign', see: 'KASTANIENALLEE, black on white, on a pole. A small plate on top says 71-79.', tell: 'German for chestnut avenue. The small plate gives the house numbers of this block. This one is in Prenzlauer Berg.' },
  { id: 'late', reach: 15, name: 'Late shop', see: 'SPÄTKAUF. A wall of bottles, with crates and a bench at the door.', tell: 'German for late purchase. Berliners say Späti and drink their beer right in front of it.' },
  { id: 'imbiss', city: true, reach: 15, name: 'Snack bar', see: 'IMBISS. Meat turns on a tall spit in the window.', tell: 'Imbiss is German for snack bar. Döner in bread became big in Berlin, thanks to its Turkish community.' },
  { id: 'menu', reach: 8, name: 'Prices', see: 'DÖNER 7,50 €, CURRYWURST 4,50 €, CLUB MATE 3,00 €.', tell: 'Euro prices, in German. Currywurst is said to have been invented in Berlin in 1949.' },
  { id: 'tram', city: true, reach: 45, name: 'Tram', see: 'All yellow. It says M1 ROSENTHAL.', tell: 'Trams, buses and underground trains in Berlin are yellow. The trams run mostly in the former east, and the M1 passes here.' },
  { id: 'light', city: true, reach: 10, name: 'Traffic light', see: 'The little red man wears a hat and holds his arms out wide.', tell: 'The Ampelmännchen, from East Berlin. He outlived East Germany and is now in the west of the city too.' },
  { id: 'column', city: true, reach: 15, name: 'Column', see: 'A thick round pillar, covered in posters from top to bottom.', tell: 'A Litfaß column, named after the Berlin printer who set up the first ones there in 1855.' },
  { id: 'bin', city: true, reach: 8, name: 'Litter bin', see: 'Bright orange, with a joke: BITTE FÜTTERN.', tell: 'Please feed. The orange bins of the Berlin cleaning service are known for lines like this.' },
  { id: 'plate', city: true, reach: 5, name: 'Licence plate', see: 'B-KA 4817, with a D in the blue band.', tell: 'D is Germany. The first letters stand for the town or district, and B alone is Berlin.' },
  { id: 'pipe', city: true, reach: 22, name: 'Pink pipe', see: 'A thick pink pipe runs along the street, high above the pavement.', tell: 'Berlin stands on wet sand. Building sites pump the groundwater away through pipes like this.' },
  { id: 'stones', reach: 6, name: 'Brass stones', see: 'Three small brass plates between the paving stones, in front of a door. They begin with HIER WOHNTE.', tell: 'Here lived. Stolpersteine remember people the Nazis drove out or murdered, at their last home. They lie in many countries, but Berlin has thousands.' },
  { id: 'tower', city: true, reach: Infinity, name: 'Tower', see: 'Far away: a thin tower with a ball near the top.', tell: 'The television tower on Alexanderplatz, the tallest building in Germany.' },
  { id: 'church', city: true, reach: Infinity, name: 'Church', see: 'One tall brick tower, with a pointed roof.', tell: 'The Zionskirche, near the end of Kastanienallee. In the 1980s it was a meeting place for the opposition in East Berlin.' },
];
