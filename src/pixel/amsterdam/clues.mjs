// See lisbon/clues.mjs for what each field means.
export const ANSWER = { lat: 52.3757, lng: 4.8829, country: 'NL', name: 'Amsterdam, Netherlands' };
export const CLUES = [
  { id: 'houses', city: true, wide: true, reach: 30, name: 'Houses', see: 'Tall brick houses, only two or three windows wide. Every top is different: steps, a bell, a neck, a spout.', tell: 'Canal houses from the 1600s and 1700s. No Dutch city has as many as Amsterdam.' },
  { id: 'beam', reach: 26, name: 'Beam', see: 'A beam with a hook sticks out at the very top of the house.', tell: 'For hoisting furniture up the outside, because the stairs are too narrow. Common in old Dutch trading towns.' },
  { id: 'bollard', city: true, reach: 9, name: 'Post', see: 'A brown-red metal post, with three white crosses above each other.', tell: "An Amsterdammertje. The three St Andrew's crosses come from the arms of Amsterdam." },
  { id: 'sign', city: true, reach: 14, name: 'Street sign', see: 'EGELANTIERSGRACHT, white on blue, with CENTRUM below.', tell: 'Gracht means canal in a town. The Egelantiersgracht is in the Jordaan, in the centre of Amsterdam.' },
  { id: 'flag', city: true, reach: 24, name: 'Flag', see: 'Red, black, red, with three white crosses in a row.', tell: 'The flag of Amsterdam.' },
  { id: 'boat', city: true, reach: 24, name: 'Boat', see: 'A house on a flat hull, with curtains, plants and a letterbox.', tell: 'A houseboat. About 2,500 of them lie in the canals and docks of Amsterdam.' },
  { id: 'cafe', reach: 15, name: 'Café', see: "CAFÉ 'T HOEKJE. Dark wood, and rows of bottles.", tell: "'t is short for het, the Dutch word for the. A dark wooden pub like this is called a brown café." },
  { id: 'menu', reach: 8, name: 'Prices', see: 'BITTERBAL 6 STUKS 8,50 €, TOSTI 5,50, JENEVER 4,50 €.', tell: 'Fried meat balls and Dutch gin, in euros.' },
  { id: 'cheese', reach: 15, name: 'Shop', see: 'KAAS, with yellow and red wheels in the window.', tell: 'Kaas is Dutch for cheese.' },
  { id: 'bikes', reach: 12, name: 'Bikes', see: 'Heavy bikes against the bridge, one with a crate in front.', tell: 'Upright bikes with crates are found all over the Netherlands.' },
  { id: 'plate', reach: 5, name: 'Licence plate', see: 'Yellow, with NL in a blue band. K-482-XB.', tell: 'Yellow at the front as well as the back, with dashes: Dutch. It says nothing about the city.' },
  { id: 'stone', city: true, reach: 10, name: 'Stone', see: 'A small painted carving in the wall: a white swan, and the year 1649.', tell: 'A gable stone, used before houses had numbers. Amsterdam still has hundreds, many of them in this district.' },
  { id: 'tower', city: true, reach: Infinity, name: 'Tower', see: 'A tall tower with a blue crown on top.', tell: 'The Westertoren. The crown is the one in the arms of Amsterdam.' },
];
