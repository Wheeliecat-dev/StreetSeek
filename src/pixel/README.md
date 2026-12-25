# Pixel Cities, live version

Shows at `/pixel-cities`, which has a card on the main page. Its home screen is `src/components/PixelHome.tsx`, and progress is kept in the browser and moves to the account of a signed-in player (`src/lib/pixelProgress.ts`). The badges are in `src/lib/pixelBadges.ts` and give no XP. Their goals follow the number of cities in `regions.ts`.

New cities are made in `video.local/pixel`. To put a finished one live:

1. Copy its folder to `src/pixel`, and the shared modules (`gfx`, `common`, `parts`, `street`, `town`, `scene`, `landmarks`, `sights`, `cars`) if they changed. Copy cities that are already live again when a shared module changed.
2. For a new map, copy `map.mjs`, `find.mjs`, `score.mjs` and their three JSON files. Then change `/src/lib/` in the imports to `../lib/`.
3. Add a line for the city to `cities.ts`, with the compass bearing of its z direction, and add its id to `regions.ts`, by country. Add its sounds to `PLACES` in `ambience.ts`: only what somebody could hear in that street.
4. Open the city on the dev server with `/pixel-cities?city=<id>`, press Play and run in the console: `await (await import('/src/pixel/test.js')).run()`. Nothing may be missing.
5. Run `npm run db:seed` and load the seed, so that duels know the city. The server judges those guesses with `private.pixel_score`, which must stay the same as `score.mjs`; `npm run db:test` compares them.

`spread.mjs` runs when a city loads. The worlds are built with their clues close to the start; it moves plain houses from further on in between them, so the walk is longer and the clues stand apart. Porto, Seoul, Delhi and Hanoi call it themselves, before the street is sloped or bent. It leaves open places (`quads.open`) and streets without a plain row of houses as they are. Something built from several pieces that must move as one, such as a station, goes in `whole(K, () => { ... })` from `common.mjs`; boxes and vehicles already stay whole.
