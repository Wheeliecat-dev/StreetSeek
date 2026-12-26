# Pixel Cities, live version

Shows at `/pixel-cities`, which has a card on the main page. Its home screen is `src/components/PixelHome.tsx`, and progress is kept in the browser and moves to the account of a signed-in player (`src/lib/pixelProgress.ts`). The badges are in `src/lib/pixelBadges.ts` and give no XP. Their goals follow the number of cities in `regions.ts`.

New cities are made in `video.local/pixel`. To put a finished one live:

1. Copy its folder to `src/pixel`, and the shared modules (`gfx`, `common`, `parts`, `street`, `town`, `scene`, `landmarks`, `sights`, `cars`) if they changed. Copy cities that are already live again when a shared module changed.
2. For a new map, copy `map.mjs`, `find.mjs`, `score.mjs` and their three JSON files. Then change `/src/lib/` in the imports to `../lib/`.
3. Add a line for the city to `cities.ts`, with the compass bearing of its z direction, and add its id to `regions.ts`, by country. Add its sounds to `PLACES` in `ambience.ts`: only what somebody could hear in that street. Add the id to `LANDS` in `lifekit.mjs` too, and run `node src/pixel/density.mjs <id>` (see Density).
4. Open the city on the dev server with `/pixel-cities?city=<id>`, press Play and run in the console: `await (await import('/src/pixel/test.js')).run()`. Nothing may be missing.
5. Run `npm run db:seed` and load the seed, so that duels know the city. The server judges those guesses with `private.pixel_score`, which must stay the same as `score.mjs`; `npm run db:test` compares them.

`spread.mjs` runs when a city loads. The worlds are built with their clues close to the start; it moves plain houses from further on in between them, so the walk is longer and the clues stand apart. Porto, Seoul, Delhi and Hanoi call it themselves, before the street is sloped or bent. It leaves open places (`quads.open`) and streets without a plain row of houses as they are. Something built from several pieces that must move as one, such as a station, goes in `whole(K, () => { ... })` from `common.mjs`; boxes and vehicles already stay whole.

## Density

The user wants cities to be dense and alive: more ordinary detail, more side streets and alleys, more things to look at, but not more or louder clues.

`life.mjs` adds a part of this by itself when a city loads (`enliven`, after `spread`). It adds passers-by with local faces and clothes, traffic, small shops, pipes, flowers, washing, lamps, bins, bicycles, benches, street sellers, picnics, plants, marks on the ground, birds, and alleys, side streets and courtyards between houses. It never adds clues and keeps away from them. What fits the country comes from `LANDS` in `lifekit.mjs`, and `RULES` there limits what a special place may get.

For a new city:

1. Put its id in `LANDS`, with the country it looks like. Add a line to `RULES` when it is indoors, on water or otherwise special, such as a bath, a platform or a covered market.
2. Give it its own life first; `life.mjs` only fills the gaps. Bring at least 12 people who do something that belongs there (sell, wait, play, eat), and things that belong to the place itself: goods, tools, vehicles, animals.
3. Leave no large empty ground. From any spot there should be something to look at within 9 m in most directions. Divide a square, park or beach with paths, trees, stalls, seats, a kiosk or a playground.
4. Give the walk side openings: an alley, a gate, a courtyard, a stair or a second street, with something small at its end. In a plain street the houses without clues are opened by `lanes.mjs`; in an open place, build at least two of them yourself.
5. Break up long walls: doors, windows, shutters, pipes, balconies, posters, plants. Different heights and widths next to each other.
6. Keep it ordinary. No extra landmarks for density, and nothing in front of a clue. Clues keep their number and the room around them.
7. Let the tools find their way: windows drawn with `facade` or with the same glass colours, floors as flat quads with a clear colour (grass, sand, paving), roads in the normal asphalt colour with a free lane, and `areas` and `solid` that match what is drawn.

Check it with `node src/pixel/density.mjs <id>`. It counts the people and the things that stand within 9 m, over every spot that can be walked to. Aim for 30 people, 30 things at a typical spot and 10 at the emptiest spots. `THIN` says what is below that: look at the place and add to it, unless the emptiness belongs there. `WRONG` must be solved: a closed alley, ground that can no longer be reached, something without a picture, or an id that is not in `LANDS`. Then look at the start, the middle and the end in the browser. Numbers do not show whether things look natural.

Also run `node src/pixel/stuck.mjs <id>`. It finds boards, shops and sprites that stand in a wall, graphics on the ground that flicker because they overlap, and wide sprites that swing around with the camera.

And run `node src/pixel/floats.mjs <id>`. It finds people and things that float above the ground or sink into it, spots where the player stands on nothing (`HOLE`) and areas that cannot be reached (`CLOSED`). Hanging things such as lamps, puppets and smoke are listed too, so judge each line. On a slope or a terrace, take the height from the ground at that spot (`T.at(x, z)`), never one height for the whole city. A bridge with things on it sets `quads.bridge = [x0, x1, z0, z1]`, so that `spread.mjs` keeps it in one piece.
