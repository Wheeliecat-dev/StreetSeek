# Pixel Cities, live version

Shows at `/pixel-cities`. No page, sitemap or search engine leads there yet (`unlisted` in `src/lib/landing.ts`).

New cities are made in `video.local/pixel`. To put a finished one live:

1. Copy its folder to `src/pixel`, and the shared modules (`gfx`, `common`, `parts`, `street`, `town`, `landmarks`, `sights`, `cars`) if they changed. Copy cities that are already live again when a shared module changed.
2. For a new map, copy `map.mjs`, `score.mjs` and their three JSON files. Then change `/src/lib/` in the imports to `../lib/`.
3. Add a line for the city to `cities.ts`, with the compass bearing of its z direction.
4. Open the city on the dev server with `/pixel-cities?city=<id>`, press Play and run in the console: `await (await import('/src/pixel/test.js')).run()`. Nothing may be missing.
