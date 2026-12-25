// See lisbon/clues.mjs for what each field means.
export const ANSWER = { lat: 36.1597, lng: -115.1485, country: 'US', name: 'Las Vegas, United States' };
export const CLUES = [
  { id: 'tower', city: true, reach: Infinity, name: 'Tower', see: 'Far down the road: a very tall, thin tower on three legs, with a red needle on top.', tell: 'The Strat, the highest observation tower in the United States. It marks the north end of the Las Vegas Strip.' },
  { id: 'chapel', city: true, reach: 24, name: 'Small white church', see: 'WEDDING CHAPEL, OPEN LATE, with a window for cars.', tell: 'In Las Vegas a couple can get a licence in the evening and marry minutes later, without leaving the car.' },
  { id: 'motel', reach: 40, name: 'Motel sign', see: 'DESERT STAR MOTEL, in neon, with an arrow of light bulbs. VACANCY.', tell: 'Signs like this caught drivers in the 1950s. This town made neon its trade mark and keeps old signs in a museum.' },
  { id: 'sign', city: true, reach: 24, name: 'Street sign', see: 'CHARLESTON BL, white on green, high above the crossing.', tell: 'American streets have green signs. Charleston Boulevard crosses Las Vegas from the desert in the west to the desert in the east.' },
  { id: 'pawn', city: true, reach: 18, name: 'Pawn shop', see: 'PAWN, open 24 hours. Rings, watches and guitars.', tell: 'Quick money at any hour. Pawn shops like this stand all around the casinos.' },
  { id: 'store', reach: 18, name: 'Shop', see: 'LIQUOR & SLOTS, with gambling machines behind the glass.', tell: 'Slot machines in ordinary shops are typical of Nevada.' },
  { id: 'plate', city: true, reach: 5, name: 'Licence plate', see: 'NEVADA above, mountains behind the number.', tell: 'American plates name the state. Three out of four people in Nevada live in and around Las Vegas.' },
  { id: 'bus', city: true, reach: 45, name: 'Bus', see: 'A bus with two floors. DEUCE on the front.', tell: 'The Deuce runs day and night between downtown Las Vegas and the Strip.' },
  { id: 'board', city: true, reach: 40, name: 'Billboard', see: 'HURT IN A CRASH? CALL 702 555 0142.', tell: '702 is the area code of Las Vegas. Lawyers who advertise on giant boards are very American.' },
  { id: 'garden', city: true, reach: 14, name: 'Front garden', see: 'Gravel, rocks and cactus, and not one blade of grass.', tell: 'It hardly ever rains here. Las Vegas pays people to take their grass out, to save water.' },
  { id: 'hydrant', reach: 8, name: 'Hydrant', see: 'A short yellow hydrant at the edge of the pavement.', tell: 'Hydrants like this stand on nearly every American street corner.' },
  { id: 'hills', wide: true, reach: Infinity, name: 'Mountains', see: 'Bare brown mountains all around, without a tree.', tell: 'A flat valley in the Mojave Desert, with dry mountains on every side.' },
];
