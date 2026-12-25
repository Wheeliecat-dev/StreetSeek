// See lisbon/clues.mjs for what each field means.
export const ANSWER = { lat: 51.4665, lng: -0.0735, country: 'GB', name: 'London, United Kingdom' };
export const CLUES = [
  { id: 'houses', city: true, wide: true, reach: 24, name: 'Houses', see: 'One long row of narrow brick houses, each with a bay window, a small front garden and a chimney.', tell: 'Victorian terraced houses. Britain is full of them. This yellow-brown brick, London stock, is the usual brick of old London streets.' },
  { id: 'sign', city: true, reach: 14, name: 'Street sign', see: 'BELLENDEN ROAD, black on white, with SE15 in red.', tell: 'SE15 is a postal district: London, south-east, number 15. London signs often had the district in red. Bellenden Road is in Peckham.' },
  { id: 'chicken', reach: 15, name: 'Takeaway', see: 'FRIED CHICKEN, red and white, with HALAL on the door.', tell: 'Small chicken shops like this stand on nearly every shopping street in London.' },
  { id: 'menu', reach: 8, name: 'Menu', see: 'WINGS + CHIPS £3.50.', tell: '£ is the pound. Chips are hot potato sticks: American English calls those fries.' },
  { id: 'post', reach: 12, name: 'Post box', see: 'A round red iron pillar with a slot and a black foot.', tell: 'A British pillar box. The same shape in green would be Ireland.' },
  { id: 'plate', city: true, reach: 5, name: 'Licence plate', see: 'Yellow on the back of a car, white on the front. Two letters, two digits, three letters, and the first letter is L.', tell: 'Yellow at the back and white in front is British. The first letter shows where the car was first registered: L is London.' },
  { id: 'crossing', reach: 16, name: 'Crossing', see: 'White stripes, and a yellow ball on a black and white pole at each side.', tell: 'Belisha beacons mark zebra crossings in Britain, and also in Ireland, Hong Kong and a few other places.' },
  { id: 'stop', city: true, reach: 13, name: 'Bus stop', see: 'A red ring with a bar through it, on a tall post.', tell: 'The roundel of Transport for London. Every bus stop in the city has it.' },
  { id: 'pub', reach: 15, name: 'Pub', see: 'THE RED LION, dark green and gold, with a painted board on a bracket.', tell: 'The Red Lion is one of the most common pub names in Britain.' },
  { id: 'board', reach: 13, name: 'Board', see: 'TO LET, on a post in a front garden.', tell: 'British and Irish for "for rent". Agents put these boards in front of the house.' },
  { id: 'fox', city: true, reach: 12, name: 'Animal', see: 'A fox, sitting calmly in a front garden in daylight.', tell: 'Foxes live all over London and are used to people.' },
  { id: 'tower', city: true, reach: Infinity, name: 'Skyline', see: 'One tall glass tower, narrow like a splinter, with an open top.', tell: 'The Shard, at London Bridge. You look at it from the south.' },
  { id: 'dome', city: true, reach: Infinity, name: 'Dome', see: 'A big grey dome with a small stone tower on top.', tell: 'St Paul\'s Cathedral, by Christopher Wren. From the hills of south London you see it over the roofs.' },
];
