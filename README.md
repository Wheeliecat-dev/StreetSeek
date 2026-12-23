# StreetSeek

A free, single-player geography game. You are dropped on a real street somewhere in the
world, look and walk around, and mark on a map where you think you are.

No accounts, ads, limits, lives, or paid features. No API key is needed.

## Run locally

```bash
npm install
npm run dev
```

`npm run build` type-checks and writes the production site to `dist/`. `npm run preview` serves it.

## Playing

| Mode | Rules |
| --- | --- |
| World, Europe, One country | Five rounds, free movement |
| No moving | Look around from one spot |
| Frozen view | No moving, panning or zooming |
| Country streak | Name the country until you miss |

- **Look:** drag, or use the left and right arrow keys. **Zoom:** scroll, pinch, or `+` and `-`.
- **Walk:** click an arrow on the ground, or use the up and down arrow keys.
- **Score:** `5000 × e^(-distance / 2000 km)` per round, 25,000 per game.

Statistics and settings are kept in the browser's local storage.

## Imagery

Panoramas come from [Panoramax](https://panoramax.fr), an open network of street-level photos.
Pictures are licensed CC-BY-SA 4.0 or Licence Ouverte 2.0, and the game credits the author of each one.
Coverage depends on volunteers: it is strongest in Europe, the Americas, Japan, Taiwan and New Zealand,
and thin or missing in much of Africa and Asia.

The game only talks to the `ImageryProvider` interface in `src/providers/imagery`. A
[Mapillary](https://www.mapillary.com/developer) provider is included; see `.env.example`. It
finds the picture nearest to each location in the database. It has not been tested with a real token yet.

A provider must supply full equirectangular images. Google Street View is not included: its terms
require Google's own viewer, and it needs a billing account.

## Location database

`public/data/locations.json` holds prevalidated locations, and `public/data/countries.json` the borders.
To refresh them:

```bash
npm install --no-save @duckdb/node-api sharp
node scripts/build-locations.mjs
```

The script samples the weekly Panoramax data dump, keeps 360° pictures that belong to street-like
sequences, drops places within about 3 km of a border, limits each country to 50, and rejects
pictures that look dark, blank or indoor. It can take half an hour, because it waits when the image servers ask.

Coordinates never appear in the interface during a round. They are in the browser's network
traffic, though, so the game does not stop someone determined to cheat.

## Structure

```
src/
  lib/                 game rules, scoring, geometry, storage, WebGL panorama renderer
  providers/imagery/   imagery interface and its Panoramax and Mapillary implementations
  components/          screens, panorama viewer, maps
  types/               shared types
scripts/               location database builder
```

## Deploy

The site is static. `vercel.json` is set up for Vercel: import the repository and deploy.

Map tiles default to OpenStreetMap's public server, which is meant for light use. For a site with
real traffic, set `VITE_MAP_TILES` to another tile source. `MapTint.tsx` recolours tiles to the game's
palette and is tuned to OpenStreetMap's standard colours, so another style may need new land and water values.

## Credits

Imagery: Panoramax contributors. Map: OpenStreetMap contributors. Borders and place names: Natural Earth.
Typeface: Overpass (SIL Open Font License).
