/**
 * Compares the translations in src/languages with the texts in the code.
 * Prints per language what is missing, what nothing uses any more, and what would not work.
 *
 *   node scripts/check-languages.mjs          a summary
 *   node scripts/check-languages.mjs uk       also every text that Ukrainian misses, ready to translate
 */
import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'vite';

const json = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** What the database says to players when something cannot be done. */
const SERVER = [
  'Duel not found',
  'Finish this street first',
  'Game not found',
  'Nobody has joined yet',
  'Only the host can start the duel',
  'Ranked matches have no rematch',
  'Sign in first',
  'The chat opens again after this round',
  'The host has left this room',
  'The next match has started without you',
  'The other player has left this room',
  'The other player has left',
  'The other player is gone',
  'There are no playable places for this mode',
  'There are no videos for today',
  'There is no open room with this code',
  'There is no player with this code',
  'There is no player with this name',
  'This duel is over',
  'This game is finished',
  'This is your own code. Send it to a friend.',
  'This is your own name',
  'This match is not over yet',
  'This player already has the most friends you can have',
  'This player is not one of your friends',
  'This room is full',
  'This room is not open to others',
  'This street cannot be replaced',
  'This street is already finished',
  'Too many duels in a short time. Wait a few minutes.',
  'Too many games in a short time. Wait a few minutes.',
  'Too many streets were replaced in this game',
  'Unknown country',
  'You are sending messages too fast. Wait a moment.',
  'You can only show badges you have earned',
  'You have 100 friends, which is the most you can have',
  'You have already played today. Come back tomorrow.',
  'You have blocked 500 players, which is the most you can block',
  'You have sent many reports today. Try again tomorrow.',
  'You left this match.',
];

/** Texts that are translated where they are shown, not where they are written. */
async function textsInData() {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
  const load = (name) => vite.ssrLoadModule(`/src/${name}`);
  const { LISTED, LANDINGS, HOME } = await load('lib/landing.ts');
  const { PARTS } = await load('lib/character.ts');
  const { WARDROBE } = await load('lib/wardrobe.ts');
  const { PIXEL_BADGES } = await load('lib/pixelBadges.ts');
  const { REGIONS } = await load('pixel/regions.ts');
  const { LEAGUES } = await load('lib/league.ts');
  const { CATEGORIES, RARITIES, TIER_NAMES } = await load('lib/achievements.ts');
  const { capitalsOf } = await load('lib/capitals.ts');
  const { cluesAbout } = await load('lib/clues.ts');
  const { LANDMARKS } = await load('landmarks/models.mjs');
  const { hintsFor } = await load('lib/hints.ts');
  const countries = new Map(json('public/data/countries.json').features.map((f) => [f.properties.code, { ...f.properties, geometry: f.geometry }]));
  const capitals = capitalsOf(countries).map((c) => c.city);
  await vite.close();

  const places = [...countries.values()].map(({ region }) => (region.startsWith('Seven seas') ? 'an ocean, far from any continent'
    : region === 'Australia and New Zealand' ? 'Oceania' : region === 'Caribbean' ? 'the Caribbean' : region));
  const own = new Set(capitals.map((c) => `Its capital is ${c}.`));
  const sounds = [...readFileSync('src/pixel/ambience.ts', 'utf8').matchAll(/\bname: '([^']+)'/g)].map((m) => m[1]);
  return {
    needed: [
      ...LANDMARKS.flatMap((l) => [l.name, ...l.tips]),
      HOME.title, ...LANDINGS.flatMap((l) => [l.name, l.description]),
      ...[...json('src/data/achievements.json'), ...PIXEL_BADGES].flatMap((a) => [a.name, a.description]),
      ...RARITIES, ...CATEGORIES, ...TIER_NAMES, ...LEAGUES.map((l) => l.name), ...REGIONS.map(([, name]) => name),
      ...Object.values(PARTS).flat().filter((p) => typeof p === 'string'), ...WARDROBE.flatMap(([region, list]) => [region, ...list.map((g) => g.name)]),
      ...[...countries.values()].flatMap((c) => [c.continent, c.region]), ...places.map((p) => `It lies in ${p}`), ...sounds,
      ...['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], ...SERVER,
    ],
    // These show in English until somebody translates them.
    optional: [
      ...capitals, ...LANDMARKS.flatMap((l) => l.city ?? []), HOME.description, HOME.heading, ...HOME.text, ...LISTED.flatMap((l) => [l.title, l.heading, ...l.text, ...(l.faq ?? []).flat()]),
      ...[...countries.values()].flatMap((c) => [...cluesAbout(c).filter((h) => !own.has(h) && !h.startsWith('It lies in ')), ...['flags', 'outlines', 'anthems'].flatMap((q) => hintsFor(q, c.code))]),
    ],
  };
}

function textsInCode() {
  const files = readdirSync('src', { recursive: true }).map((f) => `src/${f.replaceAll('\\', '/')}`).filter((f) => /\.tsx?$/.test(f) && !f.endsWith('lib/language.ts'));
  return files.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/(?<![\w.$])(?:t|rich)\(\s*(?:'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)")/g)]
    .map((m) => (m[1] ?? m[2]).replace(/\\n/g, '\n').replace(/\\(.)/g, '$1')));
}

/** A translation may leave a value out, but it cannot use one that is not there, and it needs every element. */
const values = (text) => new Set([...text.matchAll(/\{(\w+)[^}]*\}/g)].map((m) => m[1]));
const elements = (text) => [...text.matchAll(/<(\d+)[/>]/g)].map((m) => m[1]).sort().join(' ');
const forms = (text) => [...text.matchAll(/\{\w+((?:\|[^|{}]*)+)\}/g)].map((m) => m[1].split('|').length - 1);

const { needed, optional } = await textsInData();
const all = new Set([...textsInCode(), ...needed, ...optional].filter(Boolean));
const extras = new Set(optional);
const wanted = process.argv[2];
let broken = false;
for (const file of readdirSync('src/languages').filter((f) => /^[a-z]{2}\.json$/.test(f))) {
  const language = file.slice(0, 2);
  const texts = json(`src/languages/${file}`);
  const missing = [...all].filter((text) => !texts[text]);
  const unused = Object.keys(texts).filter((text) => !all.has(text));
  const count = language === 'uk' ? 3 : 2;
  const wrong = Object.entries(texts).filter(([text, own]) => own && (!values(own).isSubsetOf(values(text)) || elements(text) !== elements(own) || forms(own).some((n) => n !== count)));
  console.log(`${language}: ${Object.keys(texts).length} texts, ${missing.filter((m) => !extras.has(m)).length} missing, ${missing.filter((m) => extras.has(m)).length} background texts missing, ${unused.length} unused, ${wrong.length} wrong`);
  for (const [text, own] of wrong) console.log(`  wrong: ${JSON.stringify(text)}: ${JSON.stringify(own)}`);
  if (language === wanted) {
    for (const text of unused) console.log(`  unused: ${JSON.stringify(text)}`);
    console.log(JSON.stringify(Object.fromEntries(missing.map((m) => [m, ''])), null, 2));
  }
  broken ||= wrong.length > 0;
}
process.exitCode = broken ? 1 : 0;
