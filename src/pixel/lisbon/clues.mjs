// city: true marks a clue that points to this city and not only to its country.
// What the notebook says. "see" shows while playing and names no country; "tell" explains the clue after the guess. "reach" is how close you must be, in metres.
export const ANSWER = { lat: 38.7139, lng: -9.1531, country: 'PT', name: 'Lisbon, Portugal' };
export const CLUES = [
  { id: 'sign', reach: 12, name: 'Street sign', see: 'Blue tiles: RUA DE SÃO BENTO. Look at the mark on the A.', tell: 'Rua means street in Portuguese, and ã is a Portuguese letter. Spanish does not use it.' },
  { id: 'bakery', city: true, reach: 13, name: 'Shop name', see: 'PASTELARIA, with small custard tarts in the window.', tell: 'A pastelaria sells pastries and coffee. The custard tarts, pastéis de nata, come from Lisbon.' },
  { id: 'pavement', wide: true, reach: 8, name: 'Pavement', see: 'Small white and black stones, laid in waves.', tell: 'This is calçada portuguesa. You find it all over Portugal, but also in Brazil and Macau.' },
  { id: 'tiles', wide: true, reach: 13, name: 'House front', see: 'The whole wall is covered in blue and white tiles.', tell: 'Azulejos. Whole house fronts in painted tiles are typical of Portugal.' },
  { id: 'tram', city: true, reach: 14, name: 'Tram', see: 'A small, old, yellow tram with number 28.', tell: 'Line 28 crosses the old hills of Lisbon. Few clues point to one city as clearly as this.' },
  { id: 'plate', reach: 4.5, name: 'Licence plate', see: 'Blue strip with a P. Yellow strip with 14 above 08.', tell: 'P is Portugal. Until 2020 the yellow strip gave the year and month of first registration.' },
  { id: 'post', reach: 6, name: 'Post box', see: 'A round red box that says CORREIO.', tell: 'Correio means mail in Portuguese. Spain writes Correos, and its boxes are yellow.' },
  { id: 'menu', city: true, reach: 4, name: 'Menu', see: 'HOJE: SARDINHAS ASSADAS, 9€.', tell: 'Hoje means today, and grilled sardines are a Lisbon summer dish. The euro rules out Brazil.' },
  { id: 'rooster', reach: 4.5, name: 'Rooster', see: 'A black painted rooster with a red comb and hearts.', tell: 'The rooster of Barcelos, from a legend in the north, is a symbol of all Portugal.' },
  { id: 'arms', city: true, reach: 13, name: 'Plaque', see: 'A shield with a sailing ship. A black bird sits at each end of it.', tell: 'The arms of Lisbon. Two ravens guarded the ship that brought the body of Saint Vincent to the city. Porto has other arms.' },
  { id: 'bridge', city: true, reach: Infinity, name: 'Bridge', see: 'A long red suspension bridge over wide water.', tell: 'The 25 de Abril Bridge over the Tagus. It looks like the Golden Gate, but this is Lisbon.' },
  { id: 'basilica', city: true, reach: Infinity, name: 'Church', see: 'A large white dome between two white bell towers.', tell: 'The Basílica da Estrela, from the 18th century. It stands on a hill in Lisbon, west of this street.' },
];
