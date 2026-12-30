# StreetSeek

A free geography game, alone or in a duel. You are dropped on a real street somewhere in the
world, look and walk around, and mark on a map where you think you are.

No ads, lives, or paid features. No account or API key is needed to play. Accounts are optional and off
until you connect a Supabase project.

## Run locally

```bash
npm install
npm run dev
```

`npm run build` type-checks and writes the production site to `dist/`. `npm run preview` serves it.

## Playing

| Mode | Rules |
| --- | --- |
| World, One continent, One country | Five rounds, free movement |
| No moving | Look around from one spot |
| Frozen view | No moving, panning or zooming |
| Country streak, Europe streak | Name the country until you miss |
| Continent streak | Name the continent until you miss |
| Distance streak | Land within 500 km until you miss |
| Video walks | Five cities, each shown as a walking video. Also for duels |
| Satellite view | Five places from above, about 10 km across. Also for duels |
| Daily challenge | Five video walks, the same for everyone, once a day |
| Outlines | Name ten countries by their shape. Also for duels |
| Guess the flag | Name ten countries by their flag. Also for duels |
| Guess the anthem | Name ten countries by the first half minute of their anthem |
| Border route | Get from one country to another by naming the ones between, three times. Also for duels |
| Warmer, colder | Find one hidden country from distances and directions. Also for duels |
| Who am I? | Name ten countries from facts. Every further clue costs a point. Also for duels |
| Same country? | Two streets side by side, until the first miss |
| Capitals | Pin five capitals on a map without names. Also for duels |
| Neighbours | Name all neighbours of five countries against the clock. Also for duels |
| Landmarks | Name five wireframe landmarks, their city and their country. The models are in `src/landmarks/models.mjs` |

- **Look:** drag, or use the left and right arrow keys. **Zoom:** scroll, pinch, or `+` and `-`.
- **Walk:** click anywhere in the direction you want to go, or use the up and down arrow keys.
- **Music:** 8-bit tunes for the menus, off until you turn them on in the player on the home screen or in Settings. They stop when a game starts.
- **Score:** `5000 × e^(-distance / 2000 km)` per round, 25,000 per game.

Finished streets earn XP and count towards 35 badges, most with several tiers. Pixel Cities has 13 more, without XP, because the browser awards them. Levels are only for show.
Right guesses in Pixel Cities also earn clothes for the character, one to three pieces per region. `src/lib/wardrobe.ts` says where each comes from, and `src/components/Costumes.tsx` draws them.
A finished game of Pixel Cities can be shared with a link to the same five cities. `src/lib/pixelChallenge.ts` makes it
from the ids of the cities, so changing an id breaks older links. Games from such a link are not saved.
A guest's history and settings are kept in the browser's local storage. Signing in is offered with the results,
on the statistics page and on the home screen, which also offers to move a guest's games to the account.

## Accounts

With an account, history, badges and profile live in a Supabase database. The server then picks the
streets, times the rounds, scores the guesses and awards the badges.

1. Create a project at [supabase.com](https://supabase.com). The free plan is enough to start.
2. Load the tables, places and badges. The project ref is in the project's URL.

   ```bash
   npx supabase login
   npx supabase link --project-ref your-project-ref
   npx supabase db push --remote --include-seed
   ```

3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Set the
   same variables at your host. Never use the `service_role` or secret key: the game does not need it.
4. In Supabase, under Authentication, URL Configuration, set the site URL to your site, and add
   `http://localhost:5173/` as a redirect URL.
5. Under Authentication, set the minimum password length to 8, and set up your own SMTP server. Supabase's
   built-in mail service is only meant for trying things out.
6. Optional: create a web client in Google Cloud, with your site's address (ending in `/`) as an authorized
   redirect URI. Enable Google in Supabase under Authentication, Providers, with the client's ID and secret,
   then set `VITE_GOOGLE_CLIENT_ID`. The game sends players to Google itself, so that Google shows your
   address instead of the Supabase one.

Confirmation, sign-in and reset links must be opened in the browser that asked for them.

After changing places, videos, borders, `src/data/achievements.json` or the badges in `src/lib/pixelBadges.ts`, run `npm run db:seed` and load the
result. `db push` does not run a seed again once it has been loaded, so use:

```bash
npx supabase db query --remote --file supabase/seed.sql
```

To test the database rules without a Supabase project:

```bash
npm install --no-save @electric-sql/pglite
npm run db:test
```

### Leaderboards

Eight leaderboards rank players for today, this week, this month or all time, by game mode, by continent of
the streets and by home of the player. The rules:

- Only games the server judged count. Games moved from a guest history do not.
- Only public profiles are listed.
- Averages need 25 streets, or 10 for today. Streets left open for an hour count as a miss.
- Periods start at midnight UTC, weeks on Monday. A leaderboard is recalculated at most once a minute.

### Friends

Every player has a friend code and a link with that code. Using it makes both players friends at once, and a new code
makes the old one useless. Friends stand on each other's globe in their home country, see each other's profile even if it is
private, and can invite each other to a room. An open game asks for invitations every ten seconds, but not during a game.

### Daily challenge

The server draws five video walks from different countries for each day, which starts at midnight UTC. Places of the last
60 days are avoided. Everybody sees the same videos from about the same moment.

- A signed-in player gets one attempt, and can leave and continue the same day.
- The page ranks today's finished games. Those games count for statistics, badges and XP, but not for the other score
  leaderboards, because somebody who has played can tell the answers.
- Guests can play too. Their result stays in the browser and is not ranked.
- Three extra places a day stand in for videos that do not play.

### Outlines

This quiz draws the borders in `public/data/countries.json` in the browser, so it needs no pictures and no server. It skips
countries whose shape is too rough in that file. The best score stays in the browser. `src/lib/outlines.ts` lists other
names it accepts.

### Flags and anthems

These quizzes work like Outlines and cover the members of the United Nations, Kosovo, Palestine, Taiwan and Vatican City.
`src/lib/quizzes.ts` holds that list, and the countries that share a flag or melody. Flags come from flagcdn.com, anthems from the
United States Navy Band, through the Internet Archive, and otherwise from Wikimedia Commons.
`src/lib/hints.ts` holds the hints for these quizzes and Outlines. Hints do not change the score.
Anthems without a free recording are left out. The game credits each recording after the guess.

To change a recording, edit `data/anthems.json`, delete its file in `public/anthems` and run the script. It refuses
licences that do not allow this use.

```bash
npm install --no-save sharp ffmpeg-static
node scripts/build-flags.mjs
node scripts/build-anthems.mjs
```

Wikimedia blocks fast downloads for ten minutes at a time. The script then waits and goes on.

### Duels

Two to five signed-in players share a room code or link, and play five streets on the same clock. One match or best of
three, with a rematch afterwards. The server decides everything:

- A match starts when the host starts it, or when the room is full. Nobody can join after that.
- A room opens with video walks unless the host picks another game mode.
- The clock starts when everybody has the street on screen, or after 25 seconds.
- Nobody sees the location or another guess until everybody has guessed or time is up.
- A mark that is not locked in still counts when time is up. No mark scores zero.
- Someone who is gone for 90 seconds is out of the match, and so is someone who leaves. The others play on. The last one
  who stays wins.
- A rematch starts when everybody has accepted, or earlier if the player who asked for it starts it.
- In a best of three, a match without a single winner counts for nobody. After three matches it is over.
- Streets are picked where Google has a picture. If Google refuses, a player sees Panoramax there instead.
- Between rounds, and for ten minutes after the match, players can send each other messages. The server keeps them for a
  day at most. Ranked has no chat.
- Duels count for statistics, badges and XP, but not for the leaderboards.

Pixel Cities and most mini-games work in duels too. All players get the same question, worth 5,000 points at most:

| Mini-game | Points |
| --- | --- |
| Outlines, Guess the flag | 5,000 for a right answer at once, down to 2,500 when time is up. One answer |
| Who am I? | The same, with the clues spread over the round. One answer |
| Warmer, colder | The same, for the moment you find the country. As many guesses as you like |
| Capitals | By the distance of the pin, as for streets |
| Landmarks | 2,500 for the name, 1,500 for the city and 1,000 for the country, or 3,000 and 2,000 outside a city. At the end of the round half of that is left. Hints are free, and three mistakes end the round |
| Pixel Cities | 5,000 for the right city, and a part for the right country or a city close by, as in the solo game. The detective bonus stays apart |
| Neighbours | 4,000 shared between all neighbours, and up to 1,000 for speed if you name every one |
| Border route | 4,500 for a shortest route, 500 less for each extra country, and up to 500 for speed |

- What is typed or named but not handed in still counts when time is up.
- Like the solo quizzes, these duels do not count for statistics, badges or XP. Pixel Cities is the exception: its duels
  earn stamps, clothes, the detective bonus and the badges of Pixel Cities. As in solo games the browser awards those
  (`src/lib/pixelDuel.ts`).
- `private.quiz_pool()` lists the countries, and `private.capitals` and `private.borders` hold what the server needs to
  check the answers. `npm run db:test` checks that they match the lists in `src/lib`.
- `private.landmarks` does that for Landmarks. A new landmark in `src/landmarks/models.mjs` needs a migration that adds
  it there. The browser reads the typed names and sends which answers were right.
- `private.pixel_places` and `private.map_cities` do that for Pixel Cities. `npm run db:seed` fills them from `src/pixel`,
  so load the seed after every new city, or duels do not pick it.

### Ranked

A signed-in player looks for an opponent and plays one match of five streets worldwide, with free movement.

- There is no time limit. Once one player locks in, the other has 15 seconds.
- Rank points follow the Elo formula, with steps of at most 50, and never drop below zero.
- Leagues start at 0 (Bronze), 250 (Silver), 500 (Gold), 750 (Platinum) and 1,000 (Diamond).
- Walking out or being gone for 90 seconds loses the match. There are no rematches.
- Before the first street, both players see each other's character, league, rank points and last five results.

`supabase/migrations/20261223230000_ranked.sql` explains the matchmaking.

Players ask the server for news once a second, so duels need no Realtime setup in Supabase.

### Site numbers

`#/owner` shows visitors, page views, games, clicks, crashes and where visitors come from,
with their country, language, device, browser and first page. The server gives the numbers only to
players listed in `private.owners`, which can only be changed in the database:

```sql
insert into private.owners select id from public.profiles where username = 'your-username';
```

Only visits to streetseek.app count (see `src/lib/tally.ts`), and not those of the owner. The database keeps totals per
day. `supabase/migrations/20261224070000_site_stats.sql` explains how a visitor is counted once a day.

## Imagery

Panoramas come from [Panoramax](https://panoramax.fr), an open network of street-level photos.
Pictures are licensed CC-BY-SA 4.0 or Licence Ouverte 2.0, and the game credits the author of each one.
Coverage depends on volunteers: it is strongest in Europe, the Americas, Japan, Taiwan and New Zealand,
and thin or missing in much of Africa and Asia.

The game only talks to the `ImageryProvider` interface in `src/providers/imagery`. A
[Mapillary](https://www.mapillary.com/developer) provider is included; see `.env.example`. It
finds the picture nearest to each location in the database. It has not been tested with a real token yet.

A provider must supply full equirectangular images.

### Saved pictures

The game keeps its own smaller copy of every starting panorama in Supabase Storage. A player sees that copy when
Panoramax does not answer within 4 seconds or refuses. Walking on still needs Panoramax. To make and upload them:

```bash
npm install --no-save sharp
node scripts/build-panoramas.mjs
npx supabase --experimental storage cp -r --remote -j 8 --cache-control "max-age=31536000" supabase/files/panoramax ss:///pictures
```

### Satellite view

This mode shows the same places as squares of about 10 km from the European Sentinel-2 satellites, at 10 metres per
pixel. The pictures are free to use, also commercially, with the credit line the game shows. The script takes the
clearest day since 2022 and leaves out places without one; the game then picks another place.

```bash
npm install --no-save sharp geotiff proj4
node scripts/build-satellite.mjs
npx supabase --experimental storage cp -r --remote -j 8 --cache-control "max-age=31536000" supabase/files/satellite ss:///pictures
```

Supabase's free plan stores 1 GB and sends 5 GB a month, plus 5 GB from its cache. Beyond that Supabase can restrict the whole
project, accounts included, so check the usage page now and then.

### Google Street View

With a Google key, signed-in games and duels show Google Street View. Guests always see Panoramax. The
streets are the same ones: the game asks Google for a picture within 100 m. It shows Panoramax when there
is none or when Google refuses. `data/no-street-view.txt` lists the places without a Google picture, which duels skip.

1. Create a Google Cloud project with billing, and enable only the Maps JavaScript API.
2. Create a key. Restrict it to that API and to your site's address, because visitors can read it.
3. Under Google Maps Platform, Quotas, set "Map loads per day" to 160. It also counts panoramas. Google gives 5,000 panorama
   loads a month for free and then charges. A budget alert does not stop charges, a quota does.
4. Set `VITE_STREET_VIEW_KEY`.

Google bills each viewer that is created, so the game keeps one for the whole visit. The server shares out the
160 of each day: a player gets 2 for solo games, and the last 60 are kept for duels and ranked. After that the
game shows Panoramax. `supabase/migrations/20261224020000_street_view_ration.sql` holds these numbers; change them
together with the quota. Before going live, read
Google's terms: outside the European Economic Area they forbid Street View next to a map that is not
Google's, and they require a mention in your own terms and privacy policy. Google's logo in the picture can
link to the location, and it may not be removed.

### Video walks

This mode plays walking videos from YouTube, listed in `data/videos.json` with the city, its
coordinates and the maker. Nothing is copied: YouTube's own player shows them, and the maker is credited with a
link after each guess. Every round starts at a random moment between 20% and 70% of the video.

In a duel both players start at the same moment. Distances are measured to the middle of the walked area, not to the exact street.

After changing the list, run `npm run db:seed` and load the seed as described above. That also writes `public/data/videos.txt`, from
which guests play. The ids of videos and that file are scrambled, and the player is asked for the video without
its address appearing in the page. That stops a quick look, not a determined player: the browser has to know
which video to play, and this list is in the repository.

YouTube shows the title, which gives the city away, while a video starts or is paused. The game covers the
player during those seconds. Makers can remove videos or forbid embedding at any time; the game then picks
another one. `node scripts/check-videos.mjs` lists the ones to replace.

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

Coordinates never appear in the interface during a round. For signed-in players the server also keeps
them back until the guess is in. The picture's id still has to reach the browser, and Panoramax's public
API tells where a picture was taken, so this does not stop someone determined to cheat.

## Languages

The game is in English, Ukrainian, German, Spanish, French and Dutch. A new visitor gets the first language of their
device that the game speaks, or else English. The language menu on the home screen and at the bottom of other pages
changes it, and the browser remembers the choice.

English text in the code is also the key of its translation: `t('Play again')` looks up "Play again" in
`src/languages/<language>.json`. Text without a translation shows in English. `src/lib/language.ts` explains values and
plurals. After you change text, see what the translations miss:

```bash
node scripts/check-languages.mjs        # a summary for every language
node scripts/check-languages.mjs uk     # also the texts that Ukrainian misses
```

To add a language, add it to `LANGUAGES` in `src/lib/language.ts` and make its JSON file. The clues in Pixel Cities, the
privacy page and most of the longer texts for search engines are only in English.

The home page and five others also have an address in every language, such as `/nl/vlaggenquiz`. They are listed in
`src/lib/localPages.ts`. The build stops when a text of such a page has no translation.

## Structure

```
src/
  lib/                 game rules, scoring, geometry, storage, sounds, music, WebGL panorama renderer
  providers/imagery/   imagery interface and its Panoramax and Mapillary implementations
  components/          screens, panorama viewer, maps
  data/                badge definitions
  languages/           translations of the texts in the code
  types/               shared types
scripts/               location and seed builders, database tests
supabase/              database schema, server rules and seed data
```

## Deploy

The site is static. `vercel.json` is set up for Vercel: import the repository and deploy.

The map comes from OpenFreeMap, which is free and needs no key, with all names in English. When it
cannot load, the game falls back to OpenStreetMap's own tiles, which show local names. To use another
raster map, set `VITE_MAP_TILES`.

## Android app

The `android` folder holds the app for Google Play, which shows this site full screen. See
[android/README.md](android/README.md). The site can also be installed from the browser, and shows
`public/offline.html` without a connection.

## Credits

Imagery: Panoramax contributors. Map: OpenFreeMap, OpenMapTiles and OpenStreetMap contributors. Borders and place names: Natural Earth.
Typeface: Overpass (SIL Open Font License).
