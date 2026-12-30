/**
 * Runs the migration and seed in an in-memory Postgres and checks the rules.
 *
 *   npm install --no-save @electric-sql/pglite
 *   npm run db:test
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const engine = await vite.ssrLoadModule('/src/lib/gameEngine.ts');
const badges = await vite.ssrLoadModule('/src/lib/achievements.ts');
const geo = await vite.ssrLoadModule('/src/lib/geo.ts');
const scrambling = await vite.ssrLoadModule('/src/lib/scramble.ts');
const pixel = await vite.ssrLoadModule('/src/lib/pixelProgress.ts');
const { PIXEL_BADGES } = await vite.ssrLoadModule('/src/lib/pixelBadges.ts');
const { pointsFor } = await vite.ssrLoadModule('/src/lib/scoring.ts');
const { xpOf } = await vite.ssrLoadModule('/src/lib/xp.ts');

const { locations } = JSON.parse(readFileSync('public/data/locations.json', 'utf8'));
const videos = JSON.parse(scrambling.unscramble(readFileSync('public/data/videos.txt', 'utf8')));
const { features } = JSON.parse(readFileSync('public/data/countries.json', 'utf8'));
const data = {
  provider: 'panoramax', locations,
  countries: new Map(features.map((f) => [f.properties.code, { ...f.properties, geometry: f.geometry }])),
};

const db = new PGlite();
// The parts of Supabase the migration relies on.
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth; grant usage on schema auth, public to anon, authenticated;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema storage; create table storage.buckets (id text primary key, name text, public boolean);
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;`);
for (const file of readdirSync('supabase/migrations').sort()) {
  await db.exec(readFileSync(`supabase/migrations/${file}`, 'utf8'));
}
const seed = readFileSync('supabase/seed.sql', 'utf8');
await db.exec(seed);
await db.exec(seed); // Seeding again must not fail.

const ann = '00000000-0000-4000-8000-00000000000a';
const bob = '00000000-0000-4000-8000-00000000000b';
await db.exec(`insert into auth.users values ('${ann}', 'ann@example.com'), ('${bob}', 'bob@example.com')`);

const as = async (user, sql, params = []) => {
  await db.exec(`set request.jwt.claim.sub = '${user ?? ''}'; set role ${user ? 'authenticated' : 'anon'}`);
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
};
const call = async (user, fn, ...args) =>
  (await as(user, `select public.${fn}(${args.map((_, i) => `$${i + 1}`).join(', ')}) as r`, args))[0].r;
const answer = async (id) =>
  (await db.query('select l.* from private.locations l where id = $1', [id])).rows[0];
let checks = 0;
const test = async (name, run) => {
  await run();
  checks++;
  console.log(`ok  ${name}`);
};

await test('guests cannot start, read or import anything online', async () => {
  await assert.rejects(call(null, 'start_game', 'world'), /permission denied/);
  await assert.rejects(call(null, 'my_player'), /permission denied/);
  await assert.rejects(as(null, 'select * from public.profiles'), /permission denied/);
});

await test('game tables and internal functions are closed to players', async () => {
  for (const sql of [
    'select * from private.locations', 'select * from private.rounds', 'select private.award(auth.uid())',
    `insert into public.player_achievements values ('${ann}', 'dead-on', 1)`,
    `delete from public.player_achievements`, `update public.profiles set xp = 99999`,
    `insert into public.profiles (id, username) values ('${ann}', 'other')`,
  ]) await assert.rejects(as(ann, sql), /permission denied/, sql);
});

let game = await call(ann, 'start_game', 'world', null);
await test('a new street gives away nothing but the panorama', () => {
  assert.deepEqual(Object.keys(game.round).sort(), ['heading', 'id', 'locationId']);
});

await test('an open street does not show up in the history', async () => {
  assert.equal((await call(ann, 'my_player')).games.length, 0);
});

await test('another player cannot touch the game', async () => {
  await assert.rejects(call(bob, 'submit_guess', game.round.id, 0, 0), /not found/);
  await assert.rejects(call(bob, 'next_round', game.gameId), /not found/);
  await assert.rejects(call(bob, 'replace_round', game.round.id), /not found/);
});

await test('a player can save a character, but not just any text', async () => {
  await as(ann, `update public.profiles set character = 'abcdefab'`);
  assert.equal((await call(ann, 'my_player')).profile.character, 'abcdefab');
  assert.equal((await call(bob, 'get_profile', (await call(ann, 'my_player')).profile.username)).profile.character, 'abcdefab');
  await assert.rejects(as(ann, `update public.profiles set character = '<b>'`), /check constraint/);
  await as(ann, `update public.profiles set character = 'b'`);
  assert.equal((await call(bob, 'my_player')).profile.character, null);
});

await test('invalid coordinates are refused', async () => {
  await assert.rejects(call(ann, 'submit_guess', game.round.id, 91, 0), /Invalid guess/);
  await assert.rejects(call(ann, 'submit_guess', game.round.id, 5, null), /Invalid guess/);
});

await test('the next street waits for the current one', async () => {
  await assert.rejects(call(ann, 'next_round', game.gameId), /Finish this street/);
});

await test('five exact guesses score 25,000, never repeat a place, and finish the game', async () => {
  const seen = new Set();
  let { round } = game;
  for (let n = 1; n <= 5; n++) {
    seen.add(round.locationId);
    await call(ann, 'round_ready', round.id);
    const spot = await answer(round.locationId);
    const result = await call(ann, 'submit_guess', round.id, spot.latitude, spot.longitude);
    assert.equal(result.score, 5000);
    assert.equal(result.location.country, spot.country);
    await assert.rejects(call(ann, 'submit_guess', round.id, 0, 0), /already finished/);
    if (n < 5) round = await call(ann, 'next_round', game.gameId);
  }
  assert.equal(seen.size, 5);
  await assert.rejects(call(ann, 'next_round', game.gameId), /finished/);
  const { unlocks } = await call(ann, 'my_player');
  assert(unlocks.some((u) => u.id === 'perfectionist'));
});

await test('a street that was shown cannot be swapped, an unseen one can', async () => {
  game = await call(ann, 'start_game', 'europe', null);
  const other = await call(ann, 'replace_round', game.round.id);
  assert.notEqual(other.locationId, game.round.locationId);
  await call(ann, 'round_ready', other.id);
  await assert.rejects(call(ann, 'replace_round', other.id), /cannot be replaced/);
});

await test('time running out scores zero', async () => {
  const result = await call(ann, 'submit_guess', game.round.id, null, null);
  assert.equal(result.score, 0);
  assert.equal(result.km, null);
});

await test('streaks go on when right and stop when wrong', async () => {
  for (const mode of ['streak', 'streak-europe', 'streak-continent', 'streak-distance']) {
    const s = await call(ann, 'start_game', mode, null);
    const spot = await answer(s.round.locationId);
    assert((await call(ann, 'submit_guess', s.round.id, spot.latitude, spot.longitude)).correct, `${mode} ${spot.id}`);
    const second = await call(ann, 'next_round', s.gameId);
    assert(!(await call(ann, 'submit_guess', second.id, -89, 0)).correct);
    await assert.rejects(call(ann, 'next_round', s.gameId), /finished/);
  }
});

await test('country mode stays in the country', async () => {
  const c = await call(ann, 'start_game', 'country', 'JP');
  assert.equal((await answer(c.round.locationId)).country, 'JP');
  await assert.rejects(call(ann, 'start_game', 'country', 'VA'), /no playable places/);
  await assert.rejects(call(ann, 'start_game', 'nonsense', null), /check constraint/);
});

await test('continent modes have the same streets as in the browser, and their own leaderboards', async () => {
  for (const { id, continent, streak } of engine.MODES.filter((m) => m.continent)) {
    const { rows } = await db.query('select id from private.playable($1, null) order by id', [id]);
    const expected = engine.locationsFor({ mode: id }, data).map((l) => l.id).sort();
    assert(expected.length >= 50, id);
    assert.deepEqual(rows.map((r) => r.id).sort(), expected, id);
    if (streak) continue;
    const g = await call(ann, 'start_game', id, null);
    assert.equal(data.countries.get((await answer(g.round.locationId)).country).continent, continent);
    for (const board of ['best-game', 'average', 'games']) await call(ann, 'leaderboard', board, id, 'all', '', '');
  }
});

await test('video games show only videos, other modes never do, and the maker is named after the guess', async () => {
  const source = JSON.parse(readFileSync('data/videos.json', 'utf8'));
  assert.equal(videos.length, source.length);
  assert.deepEqual(videos.map((v) => scrambling.videoOf(v.id).youtubeId), source.map((v) => v.id));
  const { rows: [kinds] } = await db.query(`select
    (select count(*)::int from private.playable('video', null)) videos,
    (select count(*)::int from private.playable('world', null)) streets,
    (select count(*)::int from private.playable('country', 'EG')) egypt`);
  assert.deepEqual(kinds, { videos: videos.length, streets: locations.length, egypt: 0 });
  const v = await call(ann, 'start_game', 'video', null);
  assert.deepEqual(Object.keys(v.round).sort(), ['heading', 'id', 'locationId']);
  let { round } = v;
  for (let n = 1; n <= 5; n++) {
    const spot = videos.find((x) => x.id === round.locationId);
    const result = await call(ann, 'submit_guess', round.id, spot.latitude, spot.longitude);
    assert.deepEqual([result.score, result.location.videoBy, result.location.place], [5000, spot.videoBy, spot.place]);
    if (n < 5) round = await call(ann, 'next_round', v.gameId);
  }
  assert((await call(ann, 'my_player')).games.some((g) => g.mode === 'video' && g.finished));
});

await test('satellite games and duels use the street places and have their own leaderboard', async () => {
  const { gameId, round } = await call(ann, 'start_game', 'satellite', null);
  assert(gameId && locations.some((l) => l.id === round.locationId));
  await assert.rejects(call(null, 'leaderboard', 'best-game', 'elsewhere'));
  assert(await call(null, 'leaderboard', 'best-game', 'satellite'));
  assert(await call(null, 'leaderboard', 'games', 'satellite'));
  await call(ann, 'leave_duel', await call(ann, 'create_duel', 'satellite', 90, 1));
});

await test('browser and database both find every place in its own country', async () => {
  const { rows } = await db.query(`select id, country, private.country_at(latitude, longitude) as found
    from private.locations where private.country_at(latitude, longitude) is distinct from country`);
  assert.deepEqual(rows, []);
  const wrong = [...locations, ...videos].filter((l) =>
    geo.countryAt({ lat: l.latitude, lng: l.longitude }, data.countries.values()) !== l.country);
  assert.deepEqual(wrong, []);
});

await test('players edit only their own profile, within the rules', async () => {
  await as(bob, `update public.profiles set username = 'Bob_1', bio = 'Hi', country = 'NL'`);
  assert.equal((await db.query(`select count(*)::int n from public.profiles where username = 'Bob_1'`)).rows[0].n, 1);
  await assert.rejects(as(ann, `update public.profiles set username = 'bob_1'`), /profiles_username/);
  await assert.rejects(as(ann, `update public.profiles set username = 'a b'`), /check constraint/);
  await assert.rejects(as(bob, `update public.profiles set showcase = '{perfectionist}'`), /only show badges/);
  await as(ann, `update public.profiles set showcase = '{perfectionist}'`);
  assert.equal((await as(bob, 'select * from public.profiles')).length, 1);
});

await test('private profiles are hidden from everyone else', async () => {
  assert.equal((await call(null, 'get_profile', 'BOB_1')).profile.username, 'Bob_1');
  await as(bob, `update public.profiles set visibility = 'private'`);
  assert.equal(await call(null, 'get_profile', 'Bob_1') ?? null, null);
  assert.equal(await call(ann, 'get_profile', 'Bob_1') ?? null, null);
  assert.equal((await call(bob, 'get_profile', 'Bob_1')).profile.username, 'Bob_1');
});

// A long, varied guest history, to compare the browser's numbers with the database's.
let state = 7;
const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
const pick = (list) => list[Math.floor(random() * list.length)];
const codes = [...data.countries.keys()];
const guestGames = Array.from({ length: 160 }, (_, i) => {
  const { id: mode, streak } = pick(engine.MODES);
  const skill = random();
  const rounds = Array.from({ length: streak ? 1 + Math.floor(random() * 14) : 5 }, (_, k, all = 0) => {
    const { country } = pick(mode === 'video' ? videos : locations);
    const guessCountry = random() < 0.1 ? null : random() < 0.7 ? country : pick(codes);
    const pinned = !streak || streak === 'distance';
    const km = pinned ? (random() < 0.05 ? null : random() ** (2 + 8 * skill) * 9000) : null;
    return {
      country, guessCountry, km, ms: Math.floor(random() ** 2 * 60000),
      score: pinned ? (km === null ? 0 : pointsFor(mode, country, km)) : null,
      correct: streak === 'distance' ? km !== null && km <= 500
        : streak === 'continent' ? Boolean(guessCountry) && data.countries.get(guessCountry).continent === data.countries.get(country).continent
          : guessCountry === country,
    };
  });
  return {
    id: `10000000-0000-4000-8000-${String(i).padStart(12, '0')}`, mode, country: null,
    at: new Date(Date.UTC(2026, 0, 1) + i * 86_400_000 * 0.7).toISOString(),
    finished: random() < 0.9, rounds,
  };
});

await test('browser and database give the same points, and small maps are stricter', async () => {
  for (const mode of ['world', 'europe', 'africa', 'asia', 'north-america', 'oceania', 'south-america', 'country', 'video']) for (const code of ['NL', 'LU', 'FR', 'US']) {
    let last = Infinity;
    for (const km of [0, 0.2, 0.21, 1, 5, 15, 50, 200, 1000, 9000]) {
      const { rows: [{ p }] } = await db.query('select private.points($1, $2, $3) p', [mode, code, km]);
      assert.equal(p, pointsFor(mode, code, km), `${mode} ${code} ${km}`);
      assert(p <= last, 'farther is never better');
      last = p;
    }
  }
  assert.equal((await db.query("select private.points('europe', 'NL', null) p")).rows[0].p, 0);
  assert.equal(pointsFor('country', 'NL', 0.1), 5000);
  assert(pointsFor('world', 'NL', 15) > 4900 && pointsFor('europe', 'NL', 15) < 4500 && pointsFor('country', 'NL', 15) < 4000);
});

await test('guest history transfers once, with recomputed scores', async () => {
  const cheated = structuredClone(guestGames);
  cheated[0].rounds[0].score = 999_999;
  assert.equal((await call(bob, 'import_games', JSON.stringify(cheated))).added, 160);
  assert.equal((await call(bob, 'import_games', JSON.stringify(guestGames))).added, 0);
  assert.equal((await call(ann, 'import_games', JSON.stringify(guestGames))).added, 0);
  assert.deepEqual((await call(bob, 'my_player')).games.map((g) => g.rounds.map((r) => r.score)),
    guestGames.map((g) => g.rounds.map((r) => r.score)));
});

await test('browser and database agree on every metric, badge and XP', async () => {
  const world = badges.worldOf(data);
  const all = badges.achievementsFor(world);
  const local = badges.metricsOf(guestGames, world, 'NL');
  const { rows: [{ m }] } = await db.query('select private.player_metrics($1) m', [bob]);
  assert.deepEqual(Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Number(v)]).sort()),
    Object.fromEntries(Object.entries(local).sort()));
  for (const a of all) assert(a.metric in local, a.metric);
  const key = (u) => `${u.id}:${u.tier}`;
  const expected = badges.newUnlocks(all, local, []);
  const { unlocks, xp } = await call(bob, 'my_player');
  assert.deepEqual(unlocks.map(key).sort(), expected.map(key).sort());
  assert.equal(xp, xpOf(guestGames, expected, all));
  console.log(`    ${Object.keys(local).length} metrics, ${expected.length} badge tiers, ${xp} XP`);
});

await test('progress in Pixel Cities adds up in the account as in the browser', async () => {
  const empty = { cities: {}, games: 0, best: 0, bonus: 0, run: 0, bestRun: 0, blind: 0, near: 0, badges: [], lead: 0, missed: false };
  const save = (user, n, part) => call(user, 'save_pixel', `30000000-0000-4000-8000-${String(n).padStart(12, '0')}`, JSON.stringify(part));
  const plain = ({ lead, missed, badges: _, ...rest }) => rest;
  const { xp } = await call(bob, 'my_player');
  const visit = () => {
    const right = random() < 0.7;
    const step = Number(right);
    const seen = ['bus', 'arch-2', 'arch', 'tram', 'menu', 'sign', '7th'].filter(() => random() < 0.3).sort();
    return {
      ...empty, run: step, bestRun: step, lead: step, missed: !right, blind: Number(right && random() < 0.3), near: Number(!right && random() < 0.5),
      games: Number(random() < 0.2), best: Math.floor(random() * 25001), bonus: Math.floor(random() * 5001),
      cities: { [pick(['lisbon', 'porto', 'rome', 'tokyo'])]: { right, clues: seen.length || Math.floor(random() * 5), of: 12 + Math.floor(random() * 2), last: Math.floor(random() * 1e6), seen } },
    };
  };
  let whole = empty;
  for (let n = 0; n < 40; n++) {
    const part = Array.from({ length: Math.floor(random() * 6) }, visit).reduce(pixel.merge, empty);
    whole = pixel.merge(whole, part);
    const state = await save(bob, n, part);
    assert.deepEqual(plain(state), plain(whole));
    // Sent again because the answer got lost.
    if (n % 5 === 0) assert.deepEqual(await save(bob, n, part), state);
  }
  assert(whole.bestRun > 2 && whole.near && whole.blind);
  // Browsers from before the ids were kept only send a number, and made-up ids are left out.
  const old = (await save(ann, 50, { ...empty, cities: { oslo: { right: true, clues: 9, of: 13, last: 5 } } })).cities.oslo;
  assert.deepEqual([old.clues, old.seen], [9, []]);
  const odd = (await save(ann, 51, { ...empty, cities: { oslo: { right: false, clues: 1, of: 13, last: 6, seen: ['tram', '<b>', 'tram', 7, null, 'x'.repeat(50)] } } })).cities.oslo;
  assert.deepEqual([odd.right, odd.clues, odd.seen], [true, 9, ['7', 'tram']]);

  const at = '2026-01-01T00:00:00.000Z';
  const badge = (id, tier) => ({ id, tier, at });
  const earned = await save(bob, 100, { ...empty, badges: [badge('pixel-stamps', 1), badge('pixel-stamps', 1), badge('pixel-stamps', 2), badge('pixel-stamps', 9), badge('dead-on', 1), badge('nonsense', 1)] });
  assert.deepEqual(earned.badges.map((b) => [b.id, b.tier]), [['pixel-stamps', 1], ['pixel-stamps', 2]]);
  assert.equal(Date.parse(earned.badges[0].at), Date.parse(at));
  const mine = await call(bob, 'my_player');
  assert.deepEqual(mine.pixel, earned);
  assert(mine.unlocks.some((u) => u.id === 'pixel-stamps') && !mine.unlocks.some((u) => u.id === 'dead-on' && u.at === at));
  assert.equal(mine.xp, xp);
  await db.query('select private.award($1)', [bob]);
  assert.equal((await call(bob, 'my_player')).xp, xp);
  await as(bob, `update public.profiles set showcase = '{pixel-stamps}'`);
  await as(bob, `update public.profiles set showcase = '{}'`);

  const wild = await save(ann, 1, { ...empty, games: -5, best: 1e9, bonus: 1e9, cities: { 'Bad Name': {}, rome: { right: true, clues: 1e6, of: null, last: 1e20 } } });
  assert.deepEqual([wild.games, wild.best, wild.bonus, Object.keys(wild.cities).sort(), wild.cities.rome.clues], [0, 25000, 5000, ['oslo', 'rome'], 100]);
  assert(wild.cities.rome.last <= Date.now() + 1000);
  await assert.rejects(save(ann, 2, []), /Invalid progress/);
  await assert.rejects(save(null, 3, empty), /permission denied/);
  await assert.rejects(as(bob, 'select * from private.pixel_cities'), /permission denied/);
  const { rows } = await db.query(`select id, jsonb_array_length(tiers) n from public.achievement_definitions where category = 'cities' order by id`);
  assert.deepEqual(rows.map((r) => [r.id, r.n]), PIXEL_BADGES.map((b) => [b.id, b.tiers.length]).sort());
});

// Leaderboards: players with known results, written straight into the tables.
const player = async (n, { country = 'NL', visibility = 'public' } = {}) => {
  const id = `20000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  await db.query('insert into auth.users values ($1, $2)', [id, `p${n}@example.com`]);
  await db.query('update public.profiles set username = $2, country = $3, visibility = $4 where id = $1',
    [id, `rank_${n}`, country, visibility]);
  return id;
};
/** A finished game. Each street is [country, km], or null for one that was left open. */
const played = async (user, mode, streets, { ago = '0', imported = false } = {}) => {
  const { rows: [{ id }] } = await db.query(`insert into private.games (user_id, mode, started_at, finished, imported)
    values ($1, $2, now() - $3::interval, $4, $5) returning id`, [user, mode, ago, !streets.includes(null), imported]);
  for (const [n, street] of streets.entries()) {
    await db.query(`insert into private.rounds (game_id, n, country, issued_at, submitted_at, km, score, correct, ms)
      values ($1, $2, $3, now() - interval '2 hours', case when $4 then now() end, $5::float8,
        round(5000 * exp(-$5::float8 / 2000)), $4 and $5::float8 < 100, 1000)`,
    [id, n + 1, street?.[0] ?? 'FR', street !== null, street?.[1] ?? null]);
  }
};
const board = async (user, ...args) => {
  await db.exec('delete from private.leaderboards');
  return call(user, 'leaderboard', ...args);
};
const names = (b) => b.entries.map((e) => `${e.rank} ${e.username}`);
const five = (country, km) => Array(5).fill([country, km]);
await db.query('delete from private.games where user_id = $1', [ann]);
const good = await player(1);
const fair = await player(2, { country: 'JP' });
const hidden = await player(3, { visibility: 'private' });
const quitter = await player(4);
for (let i = 0; i < 5; i++) {
  await played(good, 'world', five('FR', 10));
  await played(fair, 'world', [...five('FR', 500).slice(1), ['JP', 1]]);
  await played(hidden, 'world', five('FR', 0));
  // Perfect on easy streets, but walks away from the hard ones.
  await played(quitter, 'world', [['FR', 0], ['FR', 0], ['FR', 0], ['FR', 0], null]);
}

await test('best games rank public players only, and never transferred games', async () => {
  await played(fair, 'world', five('FR', 0), { imported: true });
  assert.deepEqual(names(await board(null, 'best-game', 'world')), ['1 rank_1', '2 rank_2']);
  assert.equal((await board(hidden, 'best-game', 'world')).me, null);
  assert.equal((await board(fair, 'best-game', 'world')).me.rank, 2);
  assert(!JSON.stringify(await board(fair, 'best-game', 'world')).includes('0000-4000'), 'no account ids');
});

await test('leaving hard streets does not help an average', async () => {
  const b = await board(null, 'average', 'world');
  assert.deepEqual(names(b), ['1 rank_1', '2 rank_2', '3 rank_4']);
  assert.equal(b.entries[2].value, 4000);
  assert.equal(b.minimum, 25);
  assert.equal((await board(null, 'distance', 'world')).entries[2].value, 4000);
});

await test('boards filter by continent of the street and by home of the player', async () => {
  assert.deepEqual(names(await board(null, 'best-guess', 'world', 'all', 'Asia')), ['1 rank_2']);
  assert.deepEqual(names(await board(null, 'average', 'world', 'all', 'Asia')), []); // Too few streets.
  assert.deepEqual(names(await board(null, 'best-game', 'world', 'all', '', 'JP')), ['1 rank_2']);
  assert.deepEqual(names(await board(null, 'best-game', 'world', 'all', '', 'Europe')), ['1 rank_1']);
  assert.deepEqual(names(await board(null, 'best-game', 'nmpz')), []);
});

await test('periods leave out older games without deleting them', async () => {
  const old = await player(5);
  await played(old, 'world', five('FR', 0), { ago: '40 days' });
  assert.equal((await board(null, 'best-game', 'world', 'all')).entries[0].username, 'rank_5');
  for (const p of ['day', 'week', 'month']) {
    assert(!names(await board(null, 'best-game', 'world', p)).join().includes('rank_5'), p);
  }
});

await test('streak, perfect run, day streak and game count', async () => {
  const runner = await player(6);
  await played(runner, 'streak', [['FR', 5], ['FR', 5], ['FR', 5], ['FR', 900]]);
  assert.equal((await board(null, 'streak', 'streak')).entries[0].value, 3);
  assert.equal((await board(null, 'perfect-run', 'world')).entries[0].value, 25);
  for (const ago of ['1 day', '2 days', '3 days', '5 days']) await played(runner, 'nmpz', five('FR', 900), { ago });
  assert.equal((await board(runner, 'days')).me.value, 4);
  assert.equal((await board(runner, 'games')).me.value, 4);
  assert.equal((await board(runner, 'games', 'world')).me, null);
});

await test('video walks have their own boards', async () => {
  const walker = await player(7);
  await played(walker, 'video', five('EG', 100));
  assert.deepEqual(names(await board(null, 'best-game', 'video')), ['1 rank_7']);
  assert.equal((await board(walker, 'games', 'video')).me.value, 1);
  assert.equal((await board(walker, 'best-game', 'world')).me, null);
});

await test('players outside the top 100 still see their place', async () => {
  for (let n = 100; n < 205; n++) await played(await player(n), 'no-move', five('FR', n));
  const last = '20000000-0000-4000-8000-000000000204';
  const b = await board(last, 'best-game', 'no-move');
  assert.equal(b.entries.length, 100);
  assert.equal(b.total, 105);
  assert(b.me.rank > 100);
});

await test('boards are reused for a minute, but privacy applies at once', async () => {
  await board(null, 'best-game', 'world');
  await played(fair, 'world', five('FR', 0));
  assert.equal((await call(fair, 'leaderboard', 'best-game', 'world')).me.rank, 3);
  await db.exec("update public.profiles set visibility = 'private' where username = 'rank_1'");
  assert.equal((await call(fair, 'leaderboard', 'best-game', 'world')).me.rank, 2);
  await db.exec("update private.leaderboards set computed_at = now() - interval '2 minutes'");
  assert.equal((await call(fair, 'leaderboard', 'best-game', 'world')).me.rank, 1);
});

await test('unknown boards and filters are refused', async () => {
  for (const args of [['nonsense'], ['best-game'], ['best-game', 'country'], ['streak', 'streak-x'], ['days', '', 'year'],
    ['best-game', 'world', 'all', 'Asia'], ['average', 'world', 'all', 'Atlantis'], ['average', null]]) {
    await assert.rejects(call(null, 'leaderboard', ...args), /no such leaderboard/, String(args));
  }
  await assert.rejects(as(ann, 'select * from private.leaderboards'), /permission denied/);
});

// Duels. Tests move the clock by moving the stored times back.
const cat = await player(301);
const dan = await player(302);
const eve = await player(303);
const passes = async (id, time) => {
  await db.query(`update private.duels set host_seen = host_seen - $2::interval, guest_seen = guest_seen - $2::interval where id = $1`, [id, time]);
  await db.query(`update private.duel_rounds set issued_at = issued_at - $2::interval, starts_at = starts_at - $2::interval,
    resolved_at = resolved_at - $2::interval where duel = $1`, [id, time]);
  await db.query('update private.duel_seats set seen = seen - $2::interval where duel = $1', [id, time]);
};
const present = (id) => db.query('update private.duels set host_seen = clock_timestamp(), guest_seen = clock_timestamp() where id = $1', [id]);
const latest = (state) => state.rounds.at(-1);
const opened = async (...args) => {
  const id = await call(cat, 'create_duel', ...args);
  const { code } = await call(cat, 'duel_state', id);
  assert.equal(await call(dan, 'join_duel', code), id);
  return id;
};
/** Loads the current street for both and waits for the countdown. Returns the round and its answer. */
const started = async (id) => {
  const round = latest(await call(cat, 'duel_state', id));
  await call(cat, 'duel_loaded', id, round.n, round.locationId);
  await call(dan, 'duel_loaded', id, round.n, round.locationId);
  await passes(id, '4 seconds');
  return { ...round, spot: await answer(round.locationId) };
};
const both = async (id, n) => {
  await call(cat, 'duel_continue', id, n);
  return call(dan, 'duel_continue', id, n);
};
/** Plays a whole match. Cat is exact in the given streets and far off in the others. Dan is always 300 km or so off. */
const match = async (id, exact) => {
  for (let n = 1; n <= 5; n++) {
    const { spot } = await started(id);
    const hit = exact.includes(n);
    await call(cat, 'duel_guess', id, n, hit ? spot.latitude : -spot.latitude, hit ? spot.longitude : spot.longitude / 2);
    await call(dan, 'duel_guess', id, n, spot.latitude - 3 * Math.sign(spot.latitude), spot.longitude);
    if (n < 5) await both(id, n);
  }
  return call(cat, 'duel_state', id);
};

await test('a duel needs an account, a valid code and two different players', async () => {
  await assert.rejects(call(null, 'create_duel', 'world'), /permission denied/);
  await assert.rejects(call(null, 'join_duel', 'ABCDEF'), /permission denied/);
  await assert.rejects(call(cat, 'create_duel', 'streak'), /check constraint/);
  await assert.rejects(call(cat, 'create_duel', 'world', 5), /check constraint/);
  await assert.rejects(call(dan, 'join_duel', 'ZZZZZZ'), /no open room/);
  const id = await call(cat, 'create_duel', 'world', 90, 1);
  const { code, status, opponent } = await call(cat, 'duel_state', id);
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.deepEqual([status, opponent], ['waiting', null]);
  assert.equal(await call(cat, 'join_duel', code), id);
  assert.equal((await call(cat, 'duel_state', id)).status, 'waiting');
  assert.equal(await call(dan, 'join_duel', ` ${code.slice(0, 3).toLowerCase()}-${code.slice(3)} `), id);
  await assert.rejects(call(eve, 'join_duel', code), /full/);
  for (const [fn, ...args] of [['duel_state'], ['leave_duel'], ['duel_again'], ['duel_loaded', 1, 'x'], ['duel_replace', 1, 'x'],
    ['duel_guess', 1, 0, 0], ['duel_continue', 1]]) await assert.rejects(call(eve, fn, id, ...args), /Duel not found/, fn);
  await assert.rejects(as(cat, 'select * from private.duel_guesses'), /permission denied/);
});

await test('both players get the same street, and the clock waits for both', async () => {
  const id = await opened('europe', 60, 1);
  const a = latest(await call(cat, 'duel_state', id));
  assert.equal(latest(await call(dan, 'duel_state', id)).locationId, a.locationId);
  assert.equal(latest(await call(cat, 'duel_loaded', id, 1, a.locationId)).startsAt, null);
  await call(cat, 'duel_guess', id, 1, 1, 1); // Too early, so ignored.
  const s = latest(await call(dan, 'duel_loaded', id, 1, a.locationId));
  assert.equal(s.endsAt - s.startsAt, 60_000);
  assert.equal(s.guessed, false);
  assert.equal(latest(await call(cat, 'duel_state', id)).startsAt, s.startsAt);
});

await test('nothing about the street or the other guess leaks until both are done', async () => {
  const id = await opened('world', 90, 1);
  const { spot } = await started(id);
  const mine = await call(cat, 'duel_guess', id, 1, spot.latitude, spot.longitude);
  const theirs = await call(dan, 'duel_state', id);
  for (const view of [mine, theirs]) {
    const { location, mine: m, theirs: t } = latest(view);
    assert.deepEqual([location, m, t], [null, null, null]);
    assert(!JSON.stringify(view).includes(String(spot.latitude)));
    assert.equal(view.me.total + view.opponent.total, 0);
  }
  assert.equal(latest(theirs).opponentGuessed, true);
  const before = (await call(cat, 'my_player')).games.length;
  await call(cat, 'duel_guess', id, 1, 0, 0); // A second guess changes nothing.
  const done = await call(dan, 'duel_guess', id, 1, -spot.latitude, spot.longitude);
  assert.equal(done.opponent.total, 5000);
  assert.equal(latest(done).location.id, spot.id);
  assert.equal((await call(cat, 'my_player')).games.length, before + 1);
});

await test('late guesses do not count and a missed street scores zero', async () => {
  const id = await opened('world', 30, 1);
  const { spot } = await started(id);
  await call(cat, 'duel_guess', id, 1, spot.latitude, spot.longitude);
  await passes(id, '33 seconds');
  const state = await call(dan, 'duel_guess', id, 1, spot.latitude, spot.longitude);
  assert.deepEqual([state.me.total, state.opponent.total], [0, 5000]);
  assert.equal(latest(state).mine.guess, null);
  assert.equal(latest(state).mine.ms, 30_000);
});

await test('results wait for both players, but not forever', async () => {
  const id = await opened('world', 90, 1);
  const { spot } = await started(id);
  await call(cat, 'duel_guess', id, 1, 0, 0);
  await call(dan, 'duel_guess', id, 1, spot.latitude, 0);
  assert.equal((await call(cat, 'duel_continue', id, 1)).rounds.length, 1);
  await passes(id, '21 seconds');
  assert.equal((await call(cat, 'duel_state', id)).rounds.length, 2);
});

await test('five streets decide a match, and it lands in both histories', async () => {
  const id = await opened('world', 90, 1);
  const state = await match(id, [1, 2, 3, 4, 5]);
  assert.deepEqual([state.status, state.ended, state.result, state.me.total], ['finished', 'played', 'won', 25000]);
  assert.equal((await call(dan, 'duel_state', id)).result, 'lost');
  assert.equal(new Set(state.rounds.map((r) => r.locationId)).size, 5);
  for (const p of [cat, dan]) {
    const { games, xp } = await call(p, 'my_player');
    const game = games.find((g) => g.finished && g.rounds.length === 5);
    assert(game && xp > 0);
  }
  const { won, recent } = await call(cat, 'my_duels');
  assert.equal(won, 1);
  assert.deepEqual([recent[0].opponent, recent[0].result, recent[0].mine], ['rank_302', 'won', 25000]);
  assert.equal((await board(cat, 'best-game', 'world')).me, null, 'duels stay off the solo leaderboards');
});

await test('a duel can be about videos', async () => {
  const id = await opened('video', 90, 1);
  assert.equal(latest(await call(cat, 'duel_state', id)).location, null);
  const state = await match(id, [1, 2, 3, 4, 5]);
  assert.deepEqual([state.result, state.me.total], ['won', 25000]);
  for (const r of state.rounds) assert.equal(r.location.videoBy, videos.find((v) => v.id === r.locationId).videoBy);
});

await test('a duel can be a quiz, which stays out of history, badges and XP', async () => {
  const quizzes = await vite.ssrLoadModule('/src/lib/quizzes.ts');
  const { outlineCountries } = await vite.ssrLoadModule('/src/lib/outlines.ts');
  const all = [...data.countries.values()];
  for (const [mode, list] of [['outlines', outlineCountries(all)], ['flags', quizzes.states(all)]]) {
    const { rows: [{ pool }] } = await db.query('select private.quiz_pool($1) pool', [mode]);
    assert.deepEqual([...pool].sort(), list.map((c) => c.code).sort(), `${mode} are the same on the server and in the browser`);
  }
  for (const [a, b] of [['ID', 'MC'], ['RO', 'TD'], ['ID', 'RO'], ['FR', 'NL'], ['FR', 'FR']]) {
    const { rows: [{ ok }] } = await db.query("select private.quiz_correct('flags', $1, $2) ok", [a, b]);
    assert.equal(ok, quizzes.sameFlag({ code: a }, { code: b }), `${a} ${b}`);
  }
  const before = await call(cat, 'my_player');
  const quizStart = async (id) => {
    const r = latest(await call(cat, 'duel_state', id));
    for (const p of [cat, dan]) await call(p, 'duel_loaded', id, r.n, r.locationId);
    await passes(id, '4 seconds');
    return r;
  };
  for (const mode of ['outlines', 'flags']) {
    const id = await opened(mode, 60, 3);
    const swapped = latest(await call(cat, 'duel_state', id)).locationId;
    assert.notEqual(latest(await call(cat, 'duel_replace', id, 1, swapped)).locationId, swapped);
    let state;
    for (let n = 1; n <= 5; n++) {
      const r = await quizStart(id);
      assert.deepEqual([r.n, r.location, r.mine, r.theirs], [n, null, null, null]);
      await assert.rejects(call(cat, 'duel_name', id, n, 'QQ'), /Unknown country/);
      await call(cat, 'duel_guess', id, n, 0, 0); // A pin is no answer.
      const waiting = latest(await call(cat, 'duel_name', id, n, r.locationId));
      assert.deepEqual([waiting.guessed, waiting.mine], [true, null]);
      await call(cat, 'duel_name', id, n, null); // Too late to change it.
      state = await call(dan, 'duel_name', id, n, n === 1 ? null : n === 2 ? r.locationId : r.locationId === 'NL' ? 'BE' : 'NL');
      const done = latest(state);
      assert.equal(done.location.country, r.locationId);
      assert.deepEqual([done.theirs.named, done.theirs.correct, done.mine.correct], [r.locationId, true, n === 2]);
      assert(done.theirs.score > 4700 && done.theirs.score <= 5000);
      if (n < 5) await both(id, n);
    }
    assert.deepEqual([state.status, state.result, state.seriesOver], ['finished', 'lost', false]);
    assert.equal(state.opponent.total, state.rounds.reduce((sum, r) => sum + r.theirs.score, 0));
    assert.equal(new Set(state.rounds.map((r) => r.locationId)).size, 5);
    const [recent] = (await call(cat, 'my_duels')).recent;
    assert.deepEqual([recent.mode, recent.mine, recent.theirs], [mode, state.opponent.total, state.me.total]);
    const next = await call(cat, 'duel_again', id);
    await call(dan, 'duel_again', id);
    const again = await quizStart(next);
    await passes(next, '30 seconds');
    await call(cat, 'duel_name', next, 1, again.locationId);
    const half = latest(await call(dan, 'duel_name', next, 1, again.locationId));
    assert(Math.abs(half.mine.score - 3700) < 100, 'half the time costs a quarter of the points');
    await both(next, 1);
    const second = await quizStart(next);
    await passes(next, '63 seconds');
    const late = latest(await call(dan, 'duel_name', next, 2, second.locationId));
    assert.deepEqual([late.mine.named, late.mine.score, late.mine.ms], [null, 0, 60_000]);
  }
  const after = await call(cat, 'my_player');
  assert.deepEqual([after.games.length, after.xp], [before.games.length, before.xp]);
  await assert.rejects(call(eve, 'duel_name', await opened('flags', 60, 1), 1, 'FR'), /Duel not found/);
  await assert.rejects(call(cat, 'start_game', 'flags', null), /check constraint/);
});

await test('the server knows the same capitals and borders as the browser', async () => {
  const quizzes = await vite.ssrLoadModule('/src/lib/quizzes.ts');
  const { capitalsOf } = await vite.ssrLoadModule('/src/lib/capitals.ts');
  const borders = await vite.ssrLoadModule('/src/lib/borders.ts');
  const states = quizzes.states(data.countries.values()).map((c) => c.code);
  const known = capitalsOf(data.countries);
  const { rows } = await db.query('select country, city, latitude, longitude from private.capitals order by country');
  assert.deepEqual(rows, known.map((c) => ({ country: c.country.code, city: c.city, latitude: c.at.lat, longitude: c.at.lng }))
    .sort((a, b) => (a.country < b.country ? -1 : 1)));

  const { rows: pairs } = await db.query('select a, b, overseas from private.borders');
  const near = (code, overseas) => pairs.filter((p) => p.a === code && p.overseas === overseas).map((p) => p.b).sort();
  for (const code of data.countries.keys()) {
    assert.deepEqual(near(code, false), [...borders.neighboursOf(code)].sort(), `neighbours of ${code}`);
    for (const other of near(code, true)) assert(borders.meetOverseas(code, other), `${code} ${other}`);
    assert.equal(pairs.some((p) => p.a === code), borders.hasBorders(code));
  }
  for (const [mode, codes] of [
    ['whoami', states], ['warmer', states], ['capitals', known.map((c) => c.country.code)],
    ['neighbours', states.filter((c) => borders.neighboursOf(c).size >= 2)], ['route', states.filter((c) => borders.neighboursOf(c).size)],
  ]) {
    const { rows: [{ pool }] } = await db.query('select private.quiz_pool($1) pool', [mode]);
    assert.deepEqual([...pool].sort(), [...codes].sort(), mode);
  }
  for (const [from, to, named] of [['PT', 'DE', ['FR', 'ES']], ['PT', 'DE', ['ES']], ['ES', 'DZ', ['MA']], ['FR', 'BR', []], ['NL', 'JP', ['DE']], ['PT', 'IT', ['ES', 'FR', 'BR']]]) {
    const { rows: [{ ok }] } = await db.query('select private.is_linked($1, $2, $3) ok', [from, to, named]);
    assert.equal(ok, borders.isLinked(from, to, named), `${from} ${to}`);
  }
});

await test('capitals, clues, a hidden country, neighbours and routes work as duels', async () => {
  const borders = await vite.ssrLoadModule('/src/lib/borders.ts');
  const { capitalsOf } = await vite.ssrLoadModule('/src/lib/capitals.ts');
  const { distanceKm } = geo;
  const { scoreFor } = await vite.ssrLoadModule('/src/lib/scoring.ts');
  const capitals = new Map(capitalsOf(data.countries).map((c) => [c.country.code, c]));
  const before = await call(cat, 'my_player');
  /** Both have the question on screen, and the clock has been running for some time. */
  const ask = async (id, seconds = 0) => {
    const r = latest(await call(cat, 'duel_state', id));
    for (const p of [cat, dan]) await call(p, 'duel_loaded', id, r.n, r.locationId);
    await passes(id, `${3 + seconds} seconds`);
    return r;
  };
  const close = (score, expected, about) => assert(Math.abs(score - expected) <= 25, `${about}: ${score} is not about ${expected}`);
  /** Plays five rounds. Each move says what a player does with a question. */
  const playAll = async (mode, cats, dans, check, seconds = 0) => {
    const id = await opened(mode, 60, 1);
    let state;
    for (let n = 1; n <= 5; n++) {
      const r = await ask(id, seconds);
      assert.deepEqual([r.n, r.location, r.mine, r.theirs], [n, null, null, null]);
      const waiting = latest(await call(cat, ...cats(id, r)));
      assert.deepEqual([waiting.guessed, waiting.mine, waiting.location], [true, null, null], mode);
      state = await call(dan, ...dans(id, r));
      check(latest(state), r);
      if (n < 5) await both(id, n);
    }
    assert.equal(state.status, 'finished');
    assert.deepEqual([state.me.total, state.opponent.total], ['mine', 'theirs'].map((s) => state.rounds.reduce((sum, r) => sum + r[s].score, 0)));
    assert.equal(new Set(state.rounds.map((r) => r.locationId)).size, 5);
    assert.equal((await call(cat, 'my_duels')).recent[0].mode, mode);
    return state;
  };

  // The closest pin wins, with the points of a street.
  const pins = await playAll('capitals',
    (id, r) => ['duel_guess', id, r.n, capitals.get(r.locationId).at.lat, capitals.get(r.locationId).at.lng],
    (id, r) => ['duel_guess', id, r.n, 10, 20],
    (done, r) => {
      const { at, city } = capitals.get(r.locationId);
      assert.deepEqual([done.location.place, done.location.latitude, done.location.longitude, done.location.country], [city, at.lat, at.lng, r.locationId]);
      assert.deepEqual([done.theirs.score, done.theirs.km, done.theirs.guess.lat], [5000, 0, at.lat]);
      assert.equal(done.mine.score, scoreFor(distanceKm({ lat: 10, lng: 20 }, at)));
      assert.deepEqual([done.mine.guess.country, done.mine.named, done.mine.correct], [geo.countryAt({ lat: 10, lng: 20 }, data.countries.values()), null, r.locationId === 'TD']);
    });
  assert.equal(pins.result, 'lost');

  await playAll('whoami', (id, r) => ['duel_name', id, r.n, r.locationId], (id, r) => ['duel_name', id, r.n, r.locationId === 'NL' ? 'BE' : 'NL'],
    (done, r) => {
      close(done.theirs.score, 3750, 'half the time');
      assert.deepEqual([done.theirs.named, done.mine.score], [r.locationId, 0]);
    }, 30);

  // Only the last country is the answer, and those before it cost nothing.
  await playAll('warmer', (id, r) => ['duel_list', id, r.n, ['EH', 'GL', r.locationId]], (id, r) => ['duel_list', id, r.n, [r.locationId, 'EH']],
    (done, r) => {
      close(done.theirs.score, 5000, 'found at once');
      assert.deepEqual([done.theirs.list, done.theirs.correct], [['EH', 'GL', r.locationId], true]);
      assert.deepEqual([done.mine.correct, done.mine.score], [false, 0]);
    });

  await playAll('neighbours', (id, r) => ['duel_list', id, r.n, [...borders.neighboursOf(r.locationId)]],
    (id, r) => ['duel_list', id, r.n, ['AU', ...[...borders.neighboursOf(r.locationId)].slice(1), 'JP']],
    (done, r) => {
      const all = borders.neighboursOf(r.locationId).size;
      close(done.theirs.score, 4500, 'all of them in half the time');
      assert.deepEqual([done.theirs.correct, done.mine.correct, done.mine.score], [true, false, Math.round((4000 * (all - 1)) / all)]);
    }, 30);

  const routes = await playAll('route', (id, r) => ['duel_list', id, r.n, borders.routeBetween(r.locationId, r.to).example],
    (id, r) => ['duel_list', id, r.n, r.n === 5 ? [] : [...borders.routeBetween(r.locationId, r.to).example, 'AU', 'JP', 'AU']],
    (done, r) => {
      assert.equal(borders.routeBetween(r.locationId, r.to).between, [2, 2, 3, 3, 4][r.n - 1]);
      close(done.theirs.score, 5000, 'the shortest route at once');
      close(done.mine.score, r.n === 5 ? 0 : 4000, 'two countries more');
      assert.equal(done.mine.correct, r.n !== 5);
    });
  assert.equal(new Set(routes.rounds.flatMap((r) => [r.locationId, r.to])).size, 10, 'no country comes back');

  // The time only ever breaks ties: a slow short route beats a quick longer one.
  const slow = await opened('route', 60, 1);
  const r = await ask(slow);
  const { example } = borders.routeBetween(r.locationId, r.to);
  await call(cat, 'duel_list', slow, 1, [...example, 'AU']);
  await passes(slow, '59 seconds');
  const tied = latest(await call(dan, 'duel_list', slow, 1, example));
  assert(tied.mine.score > tied.theirs.score, `${tied.mine.score} beats ${tied.theirs.score}`);

  // Wrong kinds of answers are ignored or refused, and so is a late one.
  await both(slow, 1);
  const second = await ask(slow);
  await assert.rejects(call(cat, 'duel_list', slow, 2, ['QQ']), /Unknown country/);
  await assert.rejects(call(cat, 'duel_list', slow, 2, [null]), /Unknown country/);
  assert.equal(latest(await call(cat, 'duel_guess', slow, 2, 1, 1)).guessed, false);
  await assert.rejects(call(eve, 'duel_list', slow, 2, []), /Duel not found/);
  await assert.rejects(call(null, 'duel_list', slow, 2, []), /permission denied/);
  await passes(slow, '64 seconds');
  const late = latest(await call(cat, 'duel_list', slow, 2, borders.routeBetween(second.locationId, second.to).example));
  assert.deepEqual([late.mine.score, late.mine.list, late.mine.ms], [0, null, 60_000]);
  const flags = await opened('flags', 60, 1);
  const flag = await ask(flags);
  assert.equal(latest(await call(cat, 'duel_list', flags, 1, [flag.locationId])).guessed, false, 'a list does not answer a flag');

  const after = await call(cat, 'my_player');
  assert.deepEqual([after.games.length, after.xp], [before.games.length, before.xp]);
});

await test('Pixel Cities work as duels, judged as in the browser', async () => {
  const { judge } = await vite.ssrLoadModule('/src/pixel/score.mjs');
  const { cityOf, measure } = await vite.ssrLoadModule('/src/pixel/find.mjs');
  const { PLACES } = await vite.ssrLoadModule('/src/pixel/regions.ts');
  const cities = JSON.parse(readFileSync('src/pixel/cities.json', 'utf8')).map(measure);
  const named = (n) => cities.find((c) => c.n === n);
  const answerOf = async (id) => cityOf({ cities }, (await vite.ssrLoadModule(`/src/pixel/${id}/clues.mjs`)).ANSWER);
  const { rows: known } = await db.query('select id, latitude, longitude, name, country from private.pixel_places join private.map_cities using (latitude, longitude) order by id');
  assert.equal(known.length, PLACES.size);
  for (const k of known) {
    const { at, n, c } = await answerOf(k.id);
    assert.deepEqual([k.latitude, k.longitude, k.name, k.country], [...at, n, c], k.id);
    assert.equal(c, PLACES.get(k.id).country, `${k.id} is in the same country on the map`);
  }
  const { rows: [{ count }] } = await db.query('select count(*)::int from private.map_cities');
  assert.equal(count, cities.length);

  // Every way in which two countries can relate, and many random pairs.
  const pairs = [['Copenhagen', 'Malmö'], ['Paris', 'London'], ['Singapore', 'Kuala Lumpur'], ['Paris', 'Rome'], ['Lisbon', 'Porto'], ['Tokyo', 'Lima']]
    .map((p) => p.map(named)).filter(([a, b]) => a && b);
  assert(pairs.length >= 5);
  for (let i = 0; i < 400; i++) pairs.push([pick(cities), pick(cities)]);
  const { rows: scores } = await db.query(`select private.pixel_score(g, a) score from unnest($1::float8[], $2::float8[], $3::float8[], $4::float8[]) with ordinality x(a1, a2, b1, b2, i)
    join private.map_cities g on (g.latitude, g.longitude) = (a1, a2) join private.map_cities a on (a.latitude, a.longitude) = (b1, b2) order by i`,
    [pairs.map(([a]) => a.at[0]), pairs.map(([a]) => a.at[1]), pairs.map(([, b]) => b.at[0]), pairs.map(([, b]) => b.at[1])]);
  assert.deepEqual(scores.map((s) => s.score), pairs.map(([a, b]) => judge(a, b).total));

  const before = await call(cat, 'my_player');
  let id = await opened('pixel', 60, 3);
  const first = latest(await call(cat, 'duel_state', id)).locationId;
  assert(PLACES.has(first));
  assert.notEqual(latest(await call(cat, 'duel_replace', id, 1, first)).locationId, first);
  const seen = [];
  for (let match = 0; match < 2; match++) {
    let state;
    for (let n = 1; n <= 5; n++) {
      const r = latest(await call(cat, 'duel_state', id));
      seen.push(r.locationId);
      for (const p of [cat, dan]) await call(p, 'duel_loaded', id, n, r.locationId);
      assert.deepEqual([r.n, r.location, r.mine, r.theirs], [n, null, null, null]);
      assert(!JSON.stringify(r).includes('latitude'));
      await passes(id, '4 seconds');
      const right = await answerOf(r.locationId);
      const wrong = pick(cities.filter((c) => c !== right));
      const waiting = latest(await call(cat, 'duel_guess', id, n, ...right.at));
      assert.deepEqual([waiting.guessed, waiting.mine, waiting.location], [true, null, null]);
      if (n === 5) {
        await passes(id, '64 seconds');
        state = await call(dan, 'duel_state', id);
        assert.deepEqual([latest(state).mine.guess, latest(state).mine.named, latest(state).mine.score], [null, null, 0], 'no guess');
      } else {
        // Not exactly on a city: the nearest one counts, wherever a changed browser points.
        state = await call(dan, 'duel_guess', id, n, wrong.at[0] + 1e-7, wrong.at[1]);
        const { mine } = latest(state);
        const { total, km } = judge(wrong, right);
        assert.deepEqual([mine.score, mine.named, mine.guess, mine.correct], [total, wrong.n, { lat: wrong.at[0], lng: wrong.at[1], country: wrong.c }, false]);
        assert(Math.abs(mine.km - km) < 0.01);
      }
      const { theirs, location } = latest(state);
      assert.deepEqual([theirs.score, theirs.named, theirs.km, theirs.correct], [5000, right.n, 0, true]);
      assert.deepEqual([location.place, location.country, location.latitude, location.longitude], [right.n, right.c, ...right.at]);
      if (n < 5) await both(id, n);
    }
    assert.deepEqual([state.status, state.result, state.opponent.total], ['finished', 'lost', 25000]);
    if (!match) {
      const next = await call(cat, 'duel_again', id);
      await call(dan, 'duel_again', id);
      id = next;
    }
  }
  assert.equal(new Set(seen).size, 10, 'no city comes back in a series');
  const after = await call(cat, 'my_player');
  assert.deepEqual([after.games.length, after.xp, after.pixel], [before.games.length, before.xp, before.pixel]);
  await assert.rejects(call(cat, 'start_game', 'pixel', null), /check constraint/);
  await assert.rejects(as(cat, 'select * from private.pixel_places'), /permission denied/);
});

await test('landmarks work as duels, with the points of the browser', async () => {
  const { LANDMARKS } = await vite.ssrLoadModule('/src/landmarks/models.mjs');
  const { answersOf, landmarkScore } = await vite.ssrLoadModule('/src/lib/landmarks.ts');
  const { rows: known } = await db.query('select id, name, country, in_city from private.landmarks order by id collate "C"');
  assert.deepEqual(known, LANDMARKS.map((l) => ({ id: l.id, name: l.name, country: l.codes[0], in_city: Boolean(l.city) })).sort((a, b) => (a.id < b.id ? -1 : 1)));
  for (const l of [LANDMARKS.find((x) => x.city), LANDMARKS.find((x) => !x.city)]) {
    for (const found of [[], ['name'], ['country'], ['name', 'country'], answersOf(l)]) {
      const { rows: [{ score }] } = await db.query('select private.landmark_score($1, $2) score', [found, Boolean(l.city)]);
      assert.equal(score, landmarkScore(l, found), `${l.id} ${found}`);
    }
  }

  // The tests open more duels than a player may in ten minutes.
  await db.query("update private.duels set created_at = created_at - interval '11 minutes'");
  const before = await call(cat, 'my_player');
  const id = await opened('landmarks', 60, 1);
  const first = latest(await call(cat, 'duel_state', id)).locationId;
  assert.notEqual(latest(await call(cat, 'duel_replace', id, 1, first)).locationId, first);
  let state;
  for (let n = 1; n <= 5; n++) {
    const r = latest(await call(cat, 'duel_state', id));
    const landmark = LANDMARKS.find((l) => l.id === r.locationId);
    assert.deepEqual([r.n, r.location, r.mine, r.theirs], [n, null, null, null]);
    for (const p of [cat, dan]) await call(p, 'duel_loaded', id, n, r.locationId);
    await passes(id, '34 seconds');
    const waiting = latest(await call(cat, 'duel_landmark', id, n, answersOf(landmark)));
    assert.deepEqual([waiting.guessed, waiting.mine, waiting.location], [true, null, null]);
    await call(cat, 'duel_landmark', id, n, []); // Too late to change it.
    if (n === 5) await passes(id, '64 seconds');
    state = await call(dan, 'duel_landmark', id, n, ['country', 'nonsense', 'country']);
    const { theirs, mine, location } = latest(state);
    assert.deepEqual([theirs.found, theirs.correct, theirs.named, theirs.km], [answersOf(landmark), true, null, null]);
    // In the last round the clock moves on after the answer, so it counts as given at the end.
    assert(Math.abs(theirs.score - (n === 5 ? 2500 : 3750)) < 50, `half the time costs a quarter: ${theirs.score}`);
    if (n === 5) assert.deepEqual([mine.found, mine.score], [null, 0], 'too late');
    else {
      assert.deepEqual([mine.found, mine.correct], [['country'], false]);
      assert(Math.abs(mine.score - landmarkScore(landmark, ['country']) * 0.75) < 20);
    }
    assert.deepEqual([location.place, location.country], [landmark.name, landmark.codes[0]]);
    if (n < 5) await both(id, n);
  }
  assert.deepEqual([state.status, state.result], ['finished', 'lost']);
  assert.equal(new Set(state.rounds.map((r) => r.locationId)).size, 5);
  const after = await call(cat, 'my_player');
  assert.deepEqual([after.games.length, after.xp], [before.games.length, before.xp]);
  await assert.rejects(call(eve, 'duel_landmark', id, 1, []), /Duel not found/);
  await assert.rejects(call(null, 'duel_landmark', id, 1, []), /permission denied/);
  await assert.rejects(as(cat, 'select * from private.landmarks'), /permission denied/);
  const flags = await opened('flags', 60, 1);
  await call(cat, 'duel_state', flags);
  assert.equal(latest(await call(cat, 'duel_landmark', flags, 1, ['name'])).guessed, false, 'a landmark does not answer a flag');
});

await test('a Pixel Cities duel fills the collection once, and only from the browser that walked', async () => {
  const stored = new Map();
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (k) => stored.get(k) ?? null, setItem: (k, v) => stored.set(k, v), removeItem: (k) => stored.delete(k),
  } });
  try {
    const { awardDuel, cluesIn, saveGuessed, saveWalk } = await vite.ssrLoadModule('/src/lib/pixelDuel.ts');
    const round = (n, locationId, country, mine) => ({ n, locationId, location: { country }, mine });
    const rounds = [
      round(1, 'lisbon', 'PT', { correct: true, guess: { country: 'PT' } }),
      round(2, 'porto', 'PT', { correct: false, guess: { country: 'PT' } }),
      round(3, 'rome', 'IT', { correct: false, guess: null }),
    ];
    const duel = { id: 'one', mode: 'pixel', status: 'playing', ended: null, rounds, me: { total: 8500 } };
    assert.deepEqual(awardDuel(duel), { awards: {}, fresh: false }, 'not walked here');
    saveWalk('one', 1, 'lisbon', ['tram', 'arms'], 12);
    saveGuessed('one', 1);
    saveWalk('one', 1, 'lisbon', ['tram', 'arms', 'menu'], 12); // Found while waiting for the others.
    saveWalk('one', 2, 'tokyo', ['sign'], 10);
    saveWalk('one', 2, 'porto', [], 10); // The first city did not load.
    saveWalk('one', 3, 'rome', ['cat'], 10);
    assert.deepEqual(cluesIn('one', 1, 'lisbon'), ['tram', 'arms', 'menu']);
    const first = awardDuel(duel);
    assert(first.fresh);
    assert.deepEqual([first.awards[1].stamp, first.awards[1].found, first.awards[1].bonus], [true, 2, 167]);
    assert(first.awards[1].garments.length > 0);
    assert.deepEqual([first.awards[2].stamp, first.awards[2].bonus, first.awards[3].bonus], [false, 0, 100]);
    assert.deepEqual(awardDuel(duel), { ...first, fresh: false }, 'a reload counts nothing twice');
    const over = { ...duel, status: 'finished', ended: 'played' };
    assert(awardDuel(over).fresh);
    assert(!awardDuel(over).fresh);
    const saved = pixel.loadPixel();
    assert.deepEqual([saved.games, saved.best, saved.bonus, saved.bestRun, saved.run, saved.near, saved.blind], [1, 8500, 267, 1, 0, 1, 0]);
    assert.deepEqual([saved.cities.lisbon.right, saved.cities.lisbon.seen, saved.cities.porto.right], [true, ['arms', 'menu', 'tram'], false]);
    saveWalk('two', 1, 'lisbon', [], 12);
    assert(!awardDuel({ ...duel, id: 'two', rounds: rounds.slice(0, 1) }).awards[1].stamp, 'a stamp is new only once');
    assert.equal(awardDuel(over).fresh, false, 'an old duel gives nothing again');
    awardDuel({ ...duel, id: 'two', status: 'finished', ended: 'forfeit', rounds: rounds.slice(0, 1) });
    assert.equal(pixel.loadPixel().games, 1, 'a match that somebody left is no full game');
  } finally {
    if (had) Object.defineProperty(globalThis, 'localStorage', had);
    else delete globalThis.localStorage;
  }
});

await test('best of three goes on until somebody has two wins', async () => {
  let id = await opened('world', 90, 3);
  assert.equal((await match(id, [1, 2, 3, 4, 5])).seriesOver, false);
  for (const [exact, wins, over] of [[[], [1, 1], false], [[1, 2, 3, 4, 5], [2, 1], true]]) {
    const next = await call(cat, 'duel_again', id);
    assert.deepEqual((await call(dan, 'duel_state', id)).next, { id: next, by: 'rank_301', joined: false, started: false });
    await assert.rejects(call(eve, 'duel_again', id), /Duel not found/);
    assert.equal(await call(dan, 'duel_again', id), next);
    id = next;
    const s = await match(id, exact);
    assert.deepEqual([[s.me.wins, s.opponent.wins], s.seriesOver], [wins, over]);
  }
  assert.equal((await call(cat, 'duel_state', id)).match, 3);
  const rematch = await call(dan, 'duel_again', id);
  await call(cat, 'duel_again', id);
  const fresh = await call(cat, 'duel_state', rematch);
  assert.deepEqual([fresh.match, fresh.me.wins, fresh.opponent.wins, fresh.bestOf], [1, 0, 0, 3]);
});

await test('a short disconnection is fine, a long one loses, and leaving loses at once', async () => {
  let id = await opened('world', 300, 1);
  await started(id);
  await passes(id, '60 seconds');
  let state = await call(cat, 'duel_state', id);
  assert.deepEqual([state.status, state.opponentAway], ['playing', true]);
  assert.equal((await call(dan, 'duel_state', id)).status, 'playing');
  await db.query("update private.duels set guest_seen = now() - interval '91 seconds' where id = $1", [id]);
  state = await call(cat, 'duel_state', id);
  assert.deepEqual([state.ended, state.result], ['forfeit', 'won']);

  id = await opened('world', 90, 1);
  await call(cat, 'leave_duel', id);
  assert.deepEqual([(await call(cat, 'duel_state', id)).result, (await call(dan, 'duel_state', id)).result], ['lost', 'won']);

  id = await opened('world', 90, 1);
  await passes(id, '10 minutes');
  state = await call(dan, 'duel_state', id);
  assert.deepEqual([state.ended, state.result], ['abandoned', null]);
});

await test('duels only use places with Street View', async () => {
  const { rows: [{ n }] } = await db.query("select count(*)::int n from private.locations where not street_view");
  assert(n > 100);
  // With one covered place left, a duel can only start there.
  await db.exec("create temp table kept as select id from private.locations where street_view and video_by is null; update private.locations set street_view = false where video_by is null");
  const { rows: [only] } = await db.query("update private.locations set street_view = true where id = (select min(id) from kept) returning id");
  const id = await opened('world', 90, 1);
  assert.equal(latest(await call(cat, 'duel_state', id)).locationId, only.id);
  await db.exec('update private.locations set street_view = true where id in (select id from kept)');
});

await test('a street that does not load is swapped for both, but never after the start', async () => {
  const id = await opened('world', 90, 1);
  const { n, locationId } = latest(await call(cat, 'duel_state', id));
  await call(dan, 'duel_loaded', id, n, locationId);
  const other = latest(await call(cat, 'duel_replace', id, n, locationId)).locationId;
  assert.notEqual(other, locationId);
  assert.equal(latest(await call(dan, 'duel_replace', id, n, locationId)).locationId, other, 'the same complaint counts once');
  assert.equal(latest(await call(dan, 'duel_loaded', id, n, locationId)).startsAt, null);
  await started(id);
  assert.equal(latest(await call(cat, 'duel_replace', id, n, other)).locationId, other);
});

await test('deleting an account leaves the other player their match', async () => {
  const id = await opened('world', 90, 1);
  await started(id);
  await call(dan, 'delete_account');
  assert.equal((await call(cat, 'duel_state', id)).opponent, null);
  await present(id);
  await call(cat, 'leave_duel', id);
  await assert.rejects(call(cat, 'duel_again', id), /gone/);
  assert((await call(cat, 'my_duels')).recent.length > 0);
});

// Rooms for up to five.
// Older duels must not count for the limit on new ones.
await db.query("update private.duels set created_at = created_at - interval '11 minutes'");
const crowd = [cat, eve, await player(331), await player(332), await player(333)];
const [, , flo, hal, zoe] = crowd;
const whoIs = async (id) => (await db.query('select username from public.profiles where id = $1', [id])).rows[0].username;
const room = async (guests, mode = 'flags', bestOf = 1) => {
  const id = await call(cat, 'create_duel', mode, 60, bestOf, 5);
  const { code } = await call(cat, 'duel_state', id);
  for (const p of guests) assert.equal(await call(p, 'join_duel', code), id);
  return { id, code };
};
/** Everybody loads the current round and the countdown passes. */
const allLoad = async (id, players) => {
  const r = latest(await call(players[0], 'duel_state', id));
  for (const p of players) await call(p, 'duel_loaded', id, r.n, r.locationId);
  await passes(id, '4 seconds');
  return r;
};
/** Plays the rest of a flags match. `right` are the players who know every flag. */
const playFlags = async (id, players, right) => {
  for (let n = latest(await call(players[0], 'duel_state', id)).n; n <= 5; n++) {
    const r = await allLoad(id, players);
    for (const p of players) await call(p, 'duel_name', id, n, right.includes(p) ? r.locationId : null);
    if (n < 5) for (const p of players) await call(p, 'duel_continue', id, n);
  }
};

await test('a room gathers players until the host starts, and people can leave it', async () => {
  const { id, code } = await room([eve, flo]);
  let state = await call(flo, 'duel_state', id);
  assert.deepEqual([state.status, state.size, state.hosting, state.others.map((p) => p.username)],
    ['waiting', 5, false, [await whoIs(cat), await whoIs(eve)]]);
  assert.equal((await call(cat, 'duel_state', id)).hosting, true);
  await assert.rejects(call(eve, 'start_duel', id), /Only the host/);
  await assert.rejects(call(hal, 'start_duel', id), /Duel not found/);
  await assert.rejects(call(null, 'start_duel', id), /permission denied/);
  await call(eve, 'leave_duel', id);
  await assert.rejects(call(eve, 'duel_state', id), /Duel not found/);
  await call(flo, 'leave_duel', id);
  await assert.rejects(call(cat, 'start_duel', id), /Nobody has joined/);
  await call(hal, 'join_duel', code);
  await call(zoe, 'join_duel', code);
  state = await call(cat, 'start_duel', id);
  assert.deepEqual([state.status, state.others.length], ['playing', 2]);
  await assert.rejects(call(eve, 'join_duel', code), /already started/);
  await assert.rejects(call(eve, 'duel_state', id), /Duel not found/);
  await assert.rejects(call(cat, 'create_duel', 'flags', 60, 1, 6), /check constraint/);

  const closed = await room([eve]);
  await call(cat, 'leave_duel', closed.id);
  await assert.rejects(call(eve, 'duel_state', closed.id), /Duel not found/);
  const deserted = await room([eve]);
  await db.query("update private.duels set host_seen = now() - interval '91 seconds' where id = $1", [deserted.id]);
  await assert.rejects(call(eve, 'duel_state', deserted.id), /Duel not found/);
});

await test('five players fill a room, play the same streets and all get their history', async () => {
  const { id } = await room(crowd.slice(1), 'world');
  assert.equal((await call(cat, 'duel_state', id)).status, 'playing', 'a full room starts by itself');
  const places = new Set();
  for (let n = 1; n <= 5; n++) {
    const first = latest(await call(cat, 'duel_state', id));
    for (const p of crowd.slice(0, 4)) await call(p, 'duel_loaded', id, n, first.locationId);
    assert.equal(latest(await call(cat, 'duel_state', id)).startsAt, null, 'the clock waits for the fifth');
    const r = await allLoad(id, crowd);
    places.add(r.locationId);
    const spot = await answer(r.locationId);
    // The later in the list, the further off.
    for (const [i, p] of crowd.entries()) {
      const seen = latest(await call(p, 'duel_state', id));
      assert.equal(seen.location, null);
      assert.equal(seen.rivals.filter((x) => x.guessed).length, i);
      assert(seen.rivals.every((x) => x.result === null), 'no guess leaks');
      await call(p, 'duel_guess', id, n, spot.latitude - 4 * i * Math.sign(spot.latitude), spot.longitude);
    }
    const done = latest(await call(zoe, 'duel_state', id));
    assert.equal(done.location.id, spot.id);
    const scores = done.rivals.map((x) => x.result.score);
    assert.deepEqual(scores, scores.toSorted((a, b) => b - a));
    assert(scores.at(-1) > done.mine.score);
    for (const p of crowd) if (n < 5) await call(p, 'duel_continue', id, n);
  }
  assert.equal(places.size, 5);
  const ends = [];
  for (const p of crowd) {
    const end = await call(p, 'duel_state', id);
    ends.push(end.result);
    assert.equal(end.me.total, end.rounds.reduce((sum, r) => sum + r.mine.score, 0));
    end.others.forEach((o, i) => assert.equal(o.total, end.rounds.reduce((sum, r) => sum + r.rivals[i].result.score, 0)));
  }
  assert.deepEqual(ends, ['won', 'lost', 'lost', 'lost', 'lost']);
  const { rows } = await db.query('select count(*)::int as games, bool_and(finished) as finished from private.games where duel = $1', [id]);
  assert.deepEqual(rows[0], { games: 5, finished: true });
  const [recent] = (await call(zoe, 'my_duels')).recent;
  assert.deepEqual([recent.id, recent.result, recent.opponent, recent.more], [id, 'lost', await whoIs(cat), 3]);
});

await test('a group plays on without somebody who leaves or disappears, until one is left', async () => {
  const { id } = await room([eve, flo, hal]);
  await call(cat, 'start_duel', id);
  const r = await allLoad(id, [cat, eve, flo, hal]);
  await call(cat, 'duel_name', id, 1, r.locationId);
  await call(eve, 'duel_name', id, 1, null);
  await call(flo, 'duel_name', id, 1, null);
  await call(hal, 'leave_duel', id);
  const gone = await call(hal, 'duel_state', id);
  assert.deepEqual([gone.status, gone.ended, gone.result, gone.canGoOn], ['finished', 'forfeit', 'lost', false]);
  await assert.rejects(call(hal, 'duel_again', id), /not over/);
  let state = await call(cat, 'duel_state', id);
  assert(latest(state).location, 'nobody waits for the one who left');
  assert.deepEqual([state.status, state.others.map((p) => p.left)], ['playing', [false, false, true]]);
  await db.query("update private.duel_seats set seen = now() - interval '91 seconds' where duel = $1 and side = 'third'", [id]);
  state = await call(cat, 'duel_state', id);
  assert.deepEqual([state.status, state.others.map((p) => p.left)], ['playing', [false, true, true]]);
  await call(eve, 'leave_duel', id);
  state = await call(cat, 'duel_state', id);
  assert.deepEqual([state.status, state.ended, state.result, state.canGoOn], ['finished', 'forfeit', 'won', true]);
});

await test('a shared first place is a draw for those who share it, and a loss for the others', async () => {
  const { id } = await room([eve, flo]);
  await call(cat, 'start_duel', id);
  await playFlags(id, [cat, eve, flo], []);
  assert.equal((await call(flo, 'duel_state', id)).result, 'draw', 'all without points');
  const again = await room([eve, flo]);
  await call(cat, 'start_duel', again.id);
  await playFlags(again.id, [cat, eve, flo], [flo]);
  await db.query("update private.duels set winner = 'draw', tied = '{host,third}' where id = $1", [again.id]);
  const results = [];
  for (const p of [cat, eve, flo]) results.push((await call(p, 'duel_state', again.id)).result);
  assert.deepEqual(results, ['draw', 'lost', 'draw']);
});

await test('a group goes on to the next match, and the host need not wait for everybody', async () => {
  const { id } = await room([eve, flo], 'flags', 3);
  await call(cat, 'start_duel', id);
  await playFlags(id, [cat, eve, flo], [flo]);
  const next = await call(eve, 'duel_again', id);
  assert.equal(await call(flo, 'duel_again', id), next);
  let state = await call(flo, 'duel_state', next);
  assert.deepEqual([state.status, state.size, state.match, state.code, state.me.wins], ['waiting', 3, 2, null, 1]);
  assert.equal((await call(cat, 'duel_state', id)).next.by, await whoIs(eve));
  assert.equal(await call(cat, 'duel_again', id), next);
  assert.equal((await call(cat, 'duel_state', next)).status, 'playing', 'starts when all are in');
  await playFlags(next, [eve, flo, cat], [flo]);
  state = await call(flo, 'duel_state', next);
  assert.deepEqual([state.seriesOver, state.result, state.me.wins], [true, 'won', 2]);

  const rematch = await call(cat, 'duel_again', next);
  await call(eve, 'duel_again', next);
  await call(cat, 'start_duel', rematch);
  assert.equal((await call(flo, 'duel_state', next)).next.started, true);
  await assert.rejects(call(flo, 'duel_again', next), /without you/);
  await call(cat, 'leave_duel', rematch);
});

await test('a room with nobody at the door does not block a rematch, and friends keep their score in groups', async () => {
  const { id } = await room([eve, flo]);
  await call(cat, 'start_duel', id);
  await call(cat, 'add_friend', (await call(flo, 'my_friends')).code);
  const score = async () => (await call(cat, 'my_friends')).friends.find((f) => f.username === 'rank_331');
  const before = await score();
  await playFlags(id, [cat, eve, flo], [flo]);
  assert.equal((await score()).lost, before.lost + 1);
  assert.equal((await score()).won, before.won);
  const left = await call(eve, 'duel_again', id);
  await db.query("update private.duels set host_seen = now() - interval '91 seconds' where id = $1", [left]);
  const fresh = await call(cat, 'duel_again', id);
  assert.notEqual(fresh, left);
  assert.equal(await call(flo, 'duel_again', id), fresh);
  const { id: mine } = await room([flo]);
  await assert.rejects(call(flo, 'invite_friend', mine, await whoIs(cat)), /not open to others/);
  await call(cat, 'leave_duel', mine);
});

// Ranked.
const fay = await player(304);
const gus = await player(305);
await db.query('select private.add_bots($1)', [Array.from({ length: 60 }, (_, i) => `rival_${i}`)]);
/** Moves everything in a duel back in time, guesses included. */
const waits = async (id, time) => {
  await passes(id, time);
  await db.query('update private.duel_guesses set submitted_at = submitted_at - $2::interval where duel = $1', [id, time]);
};

await test('ranked connects two people who are searching, and one lock-in gives the other 15 seconds', async () => {
  await assert.rejects(call(null, 'find_ranked'), /permission denied/);
  assert.equal((await call(fay, 'find_ranked')).duel, null);
  const { duel: id } = await call(gus, 'find_ranked');
  assert.equal((await call(fay, 'find_ranked')).duel, id);
  const { n, locationId } = latest(await call(fay, 'duel_state', id));
  await call(fay, 'duel_loaded', id, n, locationId);
  await call(gus, 'duel_loaded', id, n, locationId);
  await waits(id, '80 seconds');
  await present(id);
  assert.equal(latest(await call(fay, 'duel_state', id)).endsAt, null, 'no time limit');
  const state = await call(fay, 'duel_guess', id, n, 1, 1);
  const left = latest(state).endsAt - state.now;
  assert(left > 14000 && left <= 15001, String(left));
  await waits(id, '18 seconds');
  assert.equal(latest(await call(gus, 'duel_state', id)).theirs.score > 0, true);
  await call(gus, 'leave_duel', id);
  assert.deepEqual([(await call(fay, 'my_ranked')).rating, (await call(gus, 'my_ranked')).rating], [25, 0]);
});

await test('after 15 seconds a bot plays a whole match, and nothing says so', async () => {
  assert.equal((await call(gus, 'find_ranked')).duel, null);
  await db.query("update private.ranked_queue set joined_at = joined_at - interval '15 seconds'");
  const { duel: id } = await call(gus, 'find_ranked');
  let state = await call(gus, 'duel_state', id);
  assert(!/bot/i.test(JSON.stringify(state)));
  const sides = await call(gus, 'duel_versus', id);
  assert(!/bot/i.test(JSON.stringify(sides)));
  assert.match(sides.opponent.character, /^[a-z]{8}$/);
  assert.deepEqual(sides.me.recent, ['lost'], 'only real matches for a person');
  assert.equal(sides.opponent.recent.length, 5);
  assert.deepEqual(await call(gus, 'duel_versus', id), sides, 'a made-up past stays the same');
  await assert.rejects(call(ann, 'duel_versus', id), /not found/);
  assert.equal(await call(gus, 'get_profile', state.opponent.username), null);
  for (let i = 0; i < 60 && state.status === 'playing'; i++) {
    const r = latest(state);
    if (r && r.startsAt === null) await call(gus, 'duel_loaded', id, r.n, r.locationId);
    else if (r && !r.guessed && r.startsAt < state.now) await call(gus, 'duel_guess', id, r.n, 48, 10);
    else if (r?.location) await call(gus, 'duel_continue', id, r.n);
    await waits(id, '14 seconds');
    await present(id);
    await db.query("update private.duels set guest_seen = 'infinity' where id = $1", [id]);
    state = await call(gus, 'duel_state', id);
  }
  assert.equal(state.ended, 'played');
  assert(state.rounds.every((r) => r.theirs.guess), 'the bot always guesses');
  const after = (await call(gus, 'duel_versus', id)).opponent.recent;
  const theirs = { won: 'lost', lost: 'won', draw: 'draw' }[state.result];
  assert.deepEqual(after, [theirs, ...sides.opponent.recent.slice(0, 4)], 'the real match comes first');
});

await test('walking out on a bot costs the match', async () => {
  await call(fay, 'find_ranked');
  await db.query("update private.ranked_queue set joined_at = joined_at - interval '15 seconds'");
  const { duel: id } = await call(fay, 'find_ranked');
  await db.query("update private.duels set host_seen = now() - interval '91 seconds' where id = $1", [id]);
  const { active, lost, rating } = await call(fay, 'my_ranked');
  assert.equal(active, null);
  assert.equal(lost, 1);
  assert(rating < 25);
});

await test('bots play better in higher leagues', async () => {
  const averages = [];
  for (const rating of [100, 375, 625, 875, 1200]) {
    const { rows } = await db.query(`select avg(5000 * exp(-private.distance_km(l.latitude, l.longitude, g.latitude, g.longitude) / 2000))::int as a
      from (select * from private.locations where video_by is null order by random() limit 1000) l, lateral private.bot_guess(l.id, $1) g`, [rating]);
    averages.push(rows[0].a * 5);
  }
  console.log('    points per match, Bronze to Diamond:', averages.join(', '));
  assert.deepEqual(averages, averages.toSorted((a, b) => a - b));
});

await test('a bot that is wrong marks a country that looks alike', async () => {
  const { rows: missing } = await db.query(`select distinct country from private.locations
    where video_by is null and country not in (select country from private.lookalikes)`);
  assert.deepEqual(missing, [], 'every country with streets has lookalikes');
  const { rows: empty } = await db.query(`select country, other from private.lookalikes, unnest(others) other
    where other = country or not exists (select 1 from private.locations l where l.country = other and l.video_by is null)`);
  assert.deepEqual(empty, [], 'every lookalike has streets');
  const { rows } = await db.query(`select x.*, x.europe and exists (select 1 from private.lookalikes m
      join public.countries c on c.code = m.country where m.country = x.marked and m.tell < 0.35 and c.continent = 'Europe') as vague
    from (select l.country, a.others, a.tell < 0.35 and c.continent = 'Europe' as europe,
        private.country_at(g.latitude, g.longitude) as marked
      from (select * from private.locations where video_by is null order by random() limit 600) l
      join public.countries c on c.code = l.country join private.lookalikes a on a.country = l.country,
      lateral private.bot_guess(l.id, 0) g) x`);
  // A mark on a coast or border can fall just outside.
  const odd = rows.filter((r) => r.marked !== r.country && !r.others.includes(r.marked) && !r.vague);
  assert(odd.length <= rows.length * 0.02, JSON.stringify(odd));
  assert(rows.some((r) => r.marked !== r.country), 'bots still make mistakes');
  const { rows: chinese } = await db.query(`select private.country_at(g.latitude, g.longitude) as marked
    from private.locations l, lateral private.bot_guess(l.id, 0) g where l.country = 'CN' and l.video_by is null`);
  assert(chinese.every((r) => ['CN', 'TW', 'JP', null].includes(r.marked)), JSON.stringify(chinese));
});

await test('Google viewers are shared out, with the last ones kept for duels', async () => {
  const fill = (n) => db.query(`insert into private.street_view_loads
    select (now() at time zone 'America/Los_Angeles')::date, null, true from generate_series(1, $1::int)`, [n]);
  await db.exec("insert into private.street_view_loads values ('2020-01-01', null, false)");
  await assert.rejects(call(null, 'claim_street_view'), /permission denied/);
  assert.deepEqual([await call(ann, 'claim_street_view'), await call(ann, 'claim_street_view'), await call(ann, 'claim_street_view')], [true, true, false]);
  assert.equal((await db.query('select count(*)::int as n from private.street_view_loads')).rows[0].n, 2, 'older days are erased');
  const duel = await call(ann, 'create_duel', 'world', 90, 1);
  assert.equal(await call(ann, 'claim_street_view', duel), true);
  await assert.rejects(call(bob, 'claim_street_view', duel), /not found/);
  await fill(96);
  assert.equal(await call(bob, 'claim_street_view'), true);
  assert.equal(await call(gus, 'claim_street_view'), false, 'the last 60 are not for solo games');
  assert.equal(await call(ann, 'claim_street_view', duel), true);
  await fill(59);
  assert.equal(await call(ann, 'claim_street_view', duel), false, 'never more than 160');
  await call(ann, 'leave_duel', duel);
  await db.exec('delete from private.street_view_loads');
});

await test('the daily challenge is the same for everybody, once a day, with its own ranking', async () => {
  const cat = await player(90);
  const dan = await player(91);
  const guest = await call(null, 'daily_challenge');
  assert.equal(new Set(guest.places).size, 5);
  assert.equal(new Set(guest.places.map((id) => videos.find((v) => v.id === id).country)).size, 5);
  assert.deepEqual((await call(null, 'daily_challenge')).places, guest.places);
  await assert.rejects(call(null, 'start_daily'), /permission denied/);

  const finish = async (user, offset) => {
    let { gameId, round } = await call(user, 'start_daily');
    const seen = [];
    for (let n = 1; n <= 5; n++) {
      seen.push(round.locationId);
      const spot = await answer(round.locationId);
      const { score } = await call(user, 'submit_guess', round.id, spot.latitude > 0 ? spot.latitude - offset : spot.latitude + offset, spot.longitude);
      assert.equal(score === 5000, offset === 0);
      if (n === 2) {
        // Leaving and coming back continues the same game.
        const back = await call(user, 'start_daily');
        assert.equal(back.gameId, gameId);
        assert.deepEqual(back.done.map((r) => [r.location.id, r.score === 5000]), seen.map((id) => [id, offset === 0]));
        assert.equal((await call(user, 'start_daily')).round.id, back.round.id);
        assert.deepEqual((await call(user, 'daily_challenge')).mine.streets, 2);
        round = back.round;
      } else if (n < 5) round = await call(user, 'next_round', gameId);
    }
    return seen;
  };
  assert.deepEqual(await finish(cat, 5), guest.places);
  assert.deepEqual(await finish(dan, 0), guest.places);
  await assert.rejects(call(cat, 'start_daily'), /already played/);

  const today = await call(cat, 'daily_challenge');
  assert.equal(today.places, null);
  assert.equal(today.mine.finished, true);
  assert.deepEqual(names(today.board), ['1 rank_91', '2 rank_90']);
  assert.equal(today.board.me.rank, 2);
  assert(!names(await board(null, 'best-game', 'video')).some((n) => /rank_9[01]/.test(n)), 'not on the ordinary leaderboard');
  assert(names(await board(null, 'games', 'video')).some((n) => /rank_90/.test(n)));
});

await test('a daily video that does not play gets a stand-in, and the others stay', async () => {
  const eve = await player(92);
  const { places } = await call(null, 'daily_challenge');
  let { gameId, round } = await call(eve, 'start_daily');
  const other = await call(eve, 'replace_round', round.id);
  assert(!places.includes(other.locationId));
  const third = await call(eve, 'replace_round', round.id);
  assert(!places.includes(third.locationId) && third.locationId !== other.locationId);
  await call(eve, 'submit_guess', round.id, 0, 0);
  for (const place of places.slice(1)) {
    round = await call(eve, 'next_round', gameId);
    assert.equal(round.locationId, place);
    await call(eve, 'submit_guess', round.id, 0, 0);
  }
  assert.equal((await call(eve, 'daily_challenge')).mine.finished, true);
});

await test('the next video is known early, stays the same, and starts no clock', async () => {
  const fay = await player(93);
  let { gameId, round } = await call(fay, 'start_game', 'video', null);
  await assert.rejects(call(ann, 'peek_round', gameId), /not found/);
  await assert.rejects(call(null, 'peek_round', gameId), /permission denied/);
  const seen = new Set();
  for (let n = 1; n <= 5; n++) {
    seen.add(round.locationId);
    const early = await call(fay, 'peek_round', gameId);
    assert.equal(await call(fay, 'peek_round', gameId), early);
    assert.equal((await db.query('select count(*)::int as n from private.rounds where game_id = $1', [gameId])).rows[0].n, n);
    await call(fay, 'submit_guess', round.id, 0, 0);
    assert.equal(await call(fay, 'peek_round', gameId), early);
    if (n === 5) assert.equal(early, null);
    else {
      round = await call(fay, 'next_round', gameId);
      assert.equal(round.locationId, early);
    }
  }
  assert.equal(seen.size, 5);
  const streets = await call(fay, 'start_game', 'world', null);
  assert.equal(await call(fay, 'peek_round', streets.gameId), null, 'only for videos');
});

await test('knowing the next daily video early changes nothing about the challenge', async () => {
  const gil = await player(94);
  const { places } = await call(null, 'daily_challenge');
  let { gameId, round } = await call(gil, 'start_daily');
  for (let n = 1; n <= 5; n++) {
    assert.equal(round.locationId, places[n - 1]);
    assert.equal(await call(gil, 'peek_round', gameId), places[n] ?? null);
    await call(gil, 'submit_guess', round.id, 0, 0);
    if (n === 2) ({ round } = await call(gil, 'start_daily'));
    else if (n < 5) round = await call(gil, 'next_round', gameId);
  }
});

await test('the next day has other places', async () => {
  const { places } = await call(null, 'daily_challenge');
  await db.exec('update private.daily_places set day = day - 1; update private.games set daily = daily - 1 where daily is not null');
  const next = await call(null, 'daily_challenge');
  assert(next.places.every((id) => !places.includes(id)));
  assert.equal(next.board.total, 0);
});

const visit = async (user, ip, event, detail, agent = 'Firefox') => {
  await db.query("select set_config('request.headers', $1, false)", [JSON.stringify({ 'cf-connecting-ip': ip, 'user-agent': agent })]);
  await call(user, 'tally', event, detail);
};

await test('site numbers count visitors once a day, and leave out robots, the owner and nonsense', async () => {
  await db.query('insert into private.owners values ($1)', [ann]);
  await visit(null, '1.1.1.1', 'view', 'home');
  await visit(null, '1.1.1.1', 'view', 'flags');
  await visit(null, '1.1.1.1', 'start', 'flags');
  await visit(null, '1.1.1.1', 'crash', 'flags.typeerror');
  await visit(bob, '2.2.2.2', 'view', 'home');
  await visit(null, '3.3.3.3', 'view', 'home', 'Googlebot/2.1');
  await visit(ann, '4.4.4.4', 'view', 'home');
  await visit(null, '5.5.5.5', 'view', '<b>');
  await visit(null, '5.5.5.5', 'visitor', 'all');
  await visit(null, '5.5.5.5', null, null);
  const stats = await call(ann, 'site_stats', 30);
  assert.equal(stats.days.length, 1);
  const { day, ...totals } = stats.days[0];
  assert.deepEqual(totals, { visitors: 2, views: 3, starts: 1, finishes: 0 });
  assert.deepEqual(stats.details.filter((d) => d.event === 'view'), [
    { event: 'view', detail: 'home', total: 2 }, { event: 'view', detail: 'flags', total: 1 }]);
  assert.deepEqual(stats.details.filter((d) => d.event === 'crash'), [{ event: 'crash', detail: 'flags.typeerror', total: 1 }]);
  const { rows: [real] } = await db.query('select count(*)::int n from public.profiles where id not in (select id from private.bots)');
  assert.equal(stats.players, real.n);
});

await test('site numbers describe each visitor once, and tell which first page led to an account', async () => {
  // Undone at the end, because the later tests count visitors too.
  await db.exec('begin');
  const seen = async (user, detail, headers) => {
    await db.query("select set_config('request.headers', $1, false)", [JSON.stringify(headers)]);
    await call(user, 'tally', 'view', detail);
  };
  const phone = {
    'cf-connecting-ip': '7.7.7.7', 'cf-ipcountry': 'NL', 'accept-language': 'nl-NL,nl;q=0.9,en;q=0.8',
    'user-agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  };
  const total = async (event, detail) => (await call(ann, 'site_stats', 30)).details
    .find((d) => d.event === event && d.detail === detail)?.total ?? 0;
  const before = await total('joined', 'flags');
  await seen(null, 'flags', phone);
  await seen(null, 'home', phone);
  assert.equal(await total('joined', 'flags'), before);
  await db.query("update public.profiles set created_at = now() - interval '3 days' where id = $1", [bob]);
  await seen(bob, 'home', phone);
  assert.equal(await total('joined', 'flags'), before, 'an older account is not new');
  await db.query('update public.profiles set created_at = now() where id = $1', [bob]);
  await seen(bob, 'home', phone);
  await seen(bob, 'stats', phone);
  assert.equal(await total('joined', 'flags'), before + 1);
  for (const [event, detail] of [['country', 'nl'], ['language', 'nl'], ['device', 'phone'], ['browser', 'chrome'], ['entry', 'flags']]) {
    assert.equal(await total(event, detail), 1, event);
  }
  await seen(null, 'home', { 'cf-connecting-ip': '7.7.7.8', 'cf-ipcountry': 'T1', 'accept-language': '*', 'user-agent': 'x' });
  for (const event of ['country', 'language', 'device', 'browser']) assert(await total(event, 'unknown') >= 1, event);
  await db.exec('rollback');
});

await test('nobody but the owner sees the site numbers or can become owner', async () => {
  assert.equal(await call(bob, 'site_stats', 30), null);
  await assert.rejects(call(null, 'site_stats', 30), /permission denied/);
  for (const sql of [`insert into private.owners values ('${bob}')`, 'select * from private.tallies',
    'select * from private.visitors', "select private.bump('view', 'home')"]) {
    await assert.rejects(as(bob, sql), /permission denied/, sql);
  }
});

await test('made-up details cannot fill the table, and one visitor cannot count forever', async () => {
  for (let i = 0; i < 110; i++) await visit(null, '6.6.6.6', 'source', `site${i}.example`);
  const { rows } = await db.query("select * from private.tallies where event = 'source'");
  assert.equal(rows.length, 101);
  await db.exec('update private.visitors set events = 1000');
  await visit(null, '6.6.6.6', 'click', 'share');
  assert.equal((await db.query("select * from private.tallies where event = 'click'")).rows.length, 0);
});

await test('the next day erases the visitor codes and keeps the totals', async () => {
  await db.exec(`alter table private.visitors drop constraint visitors_day_fkey;
    update private.visitors set day = day - 1; update private.visit_salts set day = day - 1;
    alter table private.visitors add constraint visitors_day_fkey foreign key (day) references private.visit_salts on delete cascade;
    update private.tallies set day = day - 1`);
  await visit(null, '1.1.1.1', 'view', 'home');
  assert.equal((await db.query('select * from private.visitors')).rows.length, 1);
  assert.equal((await db.query('select * from private.visit_salts')).rows.length, 1);
  assert.deepEqual((await call(ann, 'site_stats', 0)).days.map((d) => d.visitors), [3, 1]);
  assert.deepEqual((await call(ann, 'site_stats', 1)).days.map((d) => d.visitors), [1]);
  await db.exec("select set_config('request.headers', '', false)");
});

// Friends.
const ivy = await player(310);
const jon = await player(311);
const kim = await player(312);
const nameOf = async (user) => (await call(user, 'my_player')).profile.username;

await test('a friend code makes two players friends, and only once', async () => {
  const { code, friends } = await call(ivy, 'my_friends');
  assert.match(code, /^[A-HJKMNP-Z2-9]{8}$/);
  assert.deepEqual(friends, []);
  assert.equal((await call(ivy, 'my_friends')).code, code);
  assert.deepEqual(await call(jon, 'friend_of_code', code), { username: await nameOf(ivy), character: null, own: false, already: false });
  assert.equal((await call(ivy, 'friend_of_code', code)).own, true);
  assert.equal(await call(jon, 'friend_of_code', 'NOTACODE'), null);
  await assert.rejects(call(ivy, 'add_friend', code), /your own code/);
  await assert.rejects(call(jon, 'add_friend', 'NOTACODE'), /no player/);
  for (let i = 0; i < 2; i++) assert.equal(await call(jon, 'add_friend', ` ${code.toLowerCase()}`), await nameOf(ivy));
  for (const [me, other] of [[ivy, jon], [jon, ivy]]) {
    const list = (await call(me, 'my_friends')).friends;
    assert.deepEqual(list.map((f) => [f.username, f.won, f.lost, f.invited]), [[await nameOf(other), 0, 0, null]]);
  }
});

await test('a new code replaces the old one and keeps the friends', async () => {
  const { code } = await call(ivy, 'my_friends');
  const fresh = await call(ivy, 'renew_friend_code');
  assert.notEqual(fresh, code);
  await assert.rejects(call(kim, 'add_friend', code), /no player/);
  assert.deepEqual([(await call(ivy, 'my_friends')).code, (await call(ivy, 'my_friends')).friends.length], [fresh, 1]);
});

await test('friends see a private profile, others do not', async () => {
  await as(ivy, `update public.profiles set visibility = 'private'`);
  const name = await nameOf(ivy);
  assert.equal((await call(jon, 'get_profile', name)).profile.username, name);
  assert.equal(await call(kim, 'get_profile', name), null);
  assert.equal(await call(null, 'get_profile', name), null);
});

await test('friends can be invited to an open room, others cannot', async () => {
  const room = await call(ivy, 'create_duel', 'world', 90, 1);
  await assert.rejects(call(ivy, 'invite_friend', room, await nameOf(kim)), /not one of your friends/);
  await assert.rejects(call(jon, 'invite_friend', room, await nameOf(ivy)), /Duel not found/);
  await call(ivy, 'invite_friend', room, await nameOf(jon));
  assert.equal((await call(ivy, 'my_friends')).friends[0].invited, 'waiting');
  const { friends, invites } = await call(jon, 'my_invites');
  assert.deepEqual([friends, invites.length, invites[0].duel, invites[0].from], [1, 1, room, await nameOf(ivy)]);
  assert.deepEqual((await call(kim, 'my_invites')).invites, []);
  await call(kim, 'decline_invite', room);
  assert.equal((await call(jon, 'my_invites')).invites.length, 1);

  await call(jon, 'decline_invite', room);
  await call(ivy, 'invite_friend', room, await nameOf(jon));
  assert.deepEqual((await call(jon, 'my_invites')).invites, [], 'a no is a no for this room');
  assert.equal((await call(ivy, 'my_friends')).friends[0].invited, 'declined');

  const second = await call(ivy, 'create_duel', 'world', 90, 1);
  await call(ivy, 'invite_friend', second, await nameOf(jon));
  await db.query("update private.duels set host_seen = now() - interval '1 minute' where id = $1", [second]);
  assert.deepEqual((await call(jon, 'my_invites')).invites, [], 'nobody is waiting there any more');
  await call(ivy, 'duel_state', second);
  const [invite] = (await call(jon, 'my_invites')).invites;
  assert.equal(await call(jon, 'join_duel', invite.code), second);
  assert.deepEqual((await call(jon, 'my_invites')).invites, []);
  await assert.rejects(call(ivy, 'invite_friend', second, await nameOf(jon)), /not open/);
  await call(jon, 'leave_duel', second);
  assert.deepEqual((await call(ivy, 'my_friends')).friends.map((f) => [f.won, f.lost]), [[1, 0]]);
  assert.deepEqual((await call(jon, 'my_friends')).friends.map((f) => [f.won, f.lost]), [[0, 1]]);
});

await test('removing a friend works for both sides, and guests have no friends', async () => {
  await call(kim, 'add_friend', (await call(ivy, 'my_friends')).code);
  await call(jon, 'remove_friend', await nameOf(ivy));
  assert.deepEqual((await call(jon, 'my_friends')).friends, []);
  assert.deepEqual((await call(ivy, 'my_friends')).friends.map((f) => f.username), [await nameOf(kim)]);
  assert.equal(await call(jon, 'get_profile', await nameOf(ivy)), null);
  await call(kim, 'delete_account');
  assert.deepEqual((await call(ivy, 'my_friends')).friends, []);
  await assert.rejects(call(null, 'my_friends'), /permission denied/);
  await assert.rejects(as(jon, 'select * from private.friends'), /permission denied/);
});

await test('players can chat between rounds, but not during one, in ranked or after leaving', async () => {
  const id = await call(cat, 'create_duel', 'flags', 60, 1);
  await call(ivy, 'join_duel', (await call(cat, 'duel_state', id)).code);
  const say = (user, text) => call(user, 'duel_say', id, text);
  const chatOf = async (user) => (await call(user, 'duel_state', id)).chat;
  assert.equal(await chatOf(cat), null);
  await assert.rejects(say(cat, 'Too early'), /opens again after this round/);
  const r = latest(await call(cat, 'duel_state', id));
  for (const p of [cat, ivy]) await call(p, 'duel_loaded', id, 1, r.locationId);
  await passes(id, '4 seconds');
  await assert.rejects(say(cat, 'It is France'), /opens again after this round/);
  for (const p of [cat, ivy]) await call(p, 'duel_name', id, 1, r.locationId);
  assert.deepEqual(await chatOf(cat), []);

  const sent = (await say(cat, '  Well\n\tplayed  ')).chat;
  assert.deepEqual(sent.map((m) => [m.by, m.mine, m.text]), [[await nameOf(cat), true, 'Well played']]);
  assert.deepEqual((await chatOf(ivy)).map((m) => [m.mine, m.text]), [[false, 'Well played']]);
  assert.equal((await say(cat, ' \n ')).chat.length, 1, 'an empty message is not sent');
  assert.equal((await say(ivy, 'x'.repeat(300))).chat[1].text.length, 200);
  await assert.rejects(say(jon, 'Hello'), /Duel not found/);
  await assert.rejects(say(null, 'Hello'), /permission denied/);
  await assert.rejects(as(cat, 'select * from private.duel_messages'), /permission denied/);
  for (let n = 0; n < 4; n++) await say(cat, `${n}`);
  await assert.rejects(say(cat, 'One more'), /too fast/);

  await call(ivy, 'block_player', await nameOf(cat));
  assert.deepEqual((await chatOf(ivy)).map((m) => m.mine), [true]);
  await call(ivy, 'unblock_player', await nameOf(cat));

  for (const p of [cat, ivy]) await call(p, 'duel_continue', id, 1);
  assert.equal(latest(await call(cat, 'duel_state', id)).n, 2);
  assert.equal(await chatOf(cat), null);
  await call(ivy, 'leave_duel', id);
  assert.equal(await chatOf(ivy), null);
  assert.equal((await chatOf(cat)).length, 6);

  await db.query(`update private.duel_messages set sent_at = sent_at - interval '2 days'`);
  assert.deepEqual((await say(cat, 'Bye')).chat.map((m) => m.text), ['Bye']);
  await db.query('update private.duels set ranked = true, seconds = null where id = $1', [id]);
  assert.equal(await chatOf(cat), null);
  await db.query(`update private.duels set ranked = false, seconds = 60, finished_at = finished_at - interval '11 minutes' where id = $1`, [id]);
  assert.equal(await chatOf(cat), null);
});

await test('blocking keeps two players apart, from both sides', async () => {
  const [i, j] = [await nameOf(ivy), await nameOf(jon)];
  await call(jon, 'add_friend', (await call(ivy, 'my_friends')).code);
  const room = await call(ivy, 'create_duel', 'world', 90, 1, 3);
  const { code } = (await db.query('select code from private.duels where id = $1', [room])).rows[0];
  await call(jon, 'join_duel', code);
  await call(ivy, 'block_player', j.toUpperCase());
  await call(ivy, 'block_player', j);
  assert.deepEqual(await call(ivy, 'my_blocks'), [j]);
  assert.deepEqual(await call(jon, 'my_blocks'), []);
  for (const user of [ivy, jon]) assert.deepEqual((await call(user, 'my_friends')).friends, []);
  assert.equal((await db.query('select count(*)::int as n from private.duel_lobby where duel = $1', [room])).rows[0].n, 0);
  await assert.rejects(call(jon, 'join_duel', code), /not open to others/);
  for (const [user, other] of [[ivy, jon], [jon, ivy]]) {
    const theirs = (await call(other, 'my_friends')).code;
    assert.equal(await call(user, 'friend_of_code', theirs), null);
    await assert.rejects(call(user, 'add_friend', theirs), /no player with this code/);
  }
  await call(ivy, 'leave_duel', room);

  // A rematch, for the one who blocked and for the one who is blocked.
  const { rows: [{ id: played }] } = await db.query(`insert into private.duels
    (best_of, mode, seconds, host, guest, started_at, finished_at, ended, winner) values (1, 'world', 90, $1, $2, now(), now(), 'played', 'draw') returning id`, [ivy, jon]);
  for (const user of [ivy, jon]) await assert.rejects(call(user, 'duel_again', played), /other player is gone/);

  // In ranked they wait side by side.
  assert.equal((await call(ivy, 'find_ranked')).duel, null);
  assert.equal((await call(jon, 'find_ranked')).duel, null);
  for (const user of [ivy, jon]) await call(user, 'stop_ranked');

  await assert.rejects(call(ivy, 'block_player', i), /your own name/);
  await assert.rejects(call(ivy, 'block_player', 'nobody_at_all'), /no player with this name/);
  await call(ivy, 'unblock_player', j);
  assert.deepEqual(await call(ivy, 'my_blocks'), []);
  assert.equal((await call(ivy, 'find_ranked')).duel, null);
  const { duel } = await call(jon, 'find_ranked');
  assert.ok(duel);
  await call(jon, 'leave_duel', duel);
  await call(jon, 'add_friend', (await call(ivy, 'my_friends')).code);
  await call(jon, 'remove_friend', i);
  await assert.rejects(call(null, 'my_blocks'), /permission denied/);
  await assert.rejects(as(jon, 'select * from private.blocks'), /permission denied/);
});

await test('a blocked computer player does not come back, and nothing gives away that it is one', async () => {
  const { rows } = await db.query('select p.username from private.bots b join public.profiles p on p.id = b.id');
  const spared = rows.pop().username;
  for (const { username } of rows) await db.query(`insert into private.blocks select $1, id from public.profiles where username = $2`, [ivy, username]);
  await call(ivy, 'find_ranked');
  await db.query(`update private.ranked_queue set joined_at = now() - interval '1 minute' where user_id = $1`, [ivy]);
  const { duel } = await call(ivy, 'find_ranked');
  const { rows: [rival] } = await db.query('select p.username from private.duels d join public.profiles p on p.id = d.guest where d.id = $1', [duel]);
  assert.equal(rival.username, spared);
  await call(ivy, 'leave_duel', duel);
  await call(ivy, 'block_player', spared);
  assert.ok((await call(ivy, 'my_blocks')).includes(spared));
  await call(ivy, 'report_player', spared, 'cheating', '');
  await db.query('delete from private.blocks where user_id = $1', [ivy]);
  const [report] = await call(ann, 'open_reports');
  assert.equal(report.bot, true);
  await call(ann, 'settle_report', report.id, true);
  assert.equal((await db.query('select count(*)::int as n from public.profiles where username = $1', [spared])).rows[0].n, 1);
});

await test('reports reach only the owner, who can reset a name and a text', async () => {
  const j = await nameOf(jon);
  await db.query(`update public.profiles set bio = 'Something rude' where id = $1`, [jon]);
  await call(ivy, 'report_player', j, 'name', '');
  await call(ivy, 'report_player', j, 'text', ' Look at the text ');
  await call(cat, 'report_player', j, 'other', null);
  assert.equal(await call(ivy, 'open_reports'), null);
  // Sorted here, because both can come in at the same moment.
  const reports = (await call(ann, 'open_reports')).sort((x, y) => (x.reason < y.reason ? 1 : -1));
  assert.deepEqual(reports.map((r) => [r.username, r.by, r.reason, r.note, r.reportedBio, r.bot]),
    [[j, await nameOf(ivy), 'text', 'Look at the text', 'Something rude', false], [j, await nameOf(cat), 'other', '', 'Something rude', false]]);
  await assert.rejects(call(ivy, 'settle_report', reports[0].id, true), /Only the owner/);
  await call(ann, 'settle_report', reports[0].id, true);
  assert.deepEqual(await call(ann, 'open_reports'), []);
  const { username, bio } = (await call(jon, 'my_player')).profile;
  assert.match(username, /^player_[0-9a-f]{10}$/);
  assert.equal(bio, '');
  await call(ivy, 'report_player', username, 'behaviour', '');
  await call(ann, 'settle_report', (await call(ann, 'open_reports'))[0].id, false);
  assert.equal(await nameOf(jon), username);

  await assert.rejects(call(ivy, 'report_player', username, 'nonsense', ''), /check constraint/);
  await assert.rejects(call(ivy, 'report_player', username, 'other', 'x'.repeat(501)), /check constraint/);
  await assert.rejects(call(ivy, 'report_player', await nameOf(ivy), 'other', ''), /your own name/);
  await assert.rejects((async () => {
    for (let n = 0; n < 11; n++) {
      await call(ivy, 'report_player', username, 'other', '');
      await db.query('update private.reports set settled_at = now()');
    }
  })(), /many reports today/);
  await assert.rejects(call(null, 'report_player', username, 'other', ''), /permission denied/);
  await assert.rejects(as(jon, 'select * from private.reports'), /permission denied/);
});

await test('a Google account starts with the first name, and never with the email address', async () => {
  const signUp = async (n, meta) => {
    const id = `00000000-0000-4000-8000-0000000009${n}`;
    await db.query('insert into auth.users values ($1, $2, $3)', [id, 'secret.address@gmail.com', meta]);
    return nameOf(id);
  };
  assert.equal(await signUp(10, { full_name: 'Quirijn de Vries', name: 'Quirijn de Vries' }), 'Quirijn');
  assert.match(await signUp(11, { name: 'QUIRIJN Jansen' }), /^QUIRIJN_\d{3,4}$/);
  assert.equal(await signUp(12, { given_name: 'Zoé-Søren', full_name: 'Someone Else' }), 'ZoeSoren');
  assert.match(await signUp(13, { name: 'Bo Li' }), /^Bo_\d{3,4}$/);
  assert.equal(await signUp(14, { name: 'Wolfeschlegelsteinhausen X' }), 'Wolfeschlegelst');
  for (const [n, meta] of [[15, { name: 'Алексей' }], [16, { name: ' ' }], [17, {}], [18, null]]) {
    assert.match(await signUp(n, meta), /^player_[0-9a-f]{10}$/);
  }
});

await test('starting games is rate limited', async () => {
  await assert.rejects((async () => { for (let i = 0; i < 61; i++) await call(bob, 'start_game', 'world', null); })(), /Too many games/);
});

await test('deleting an account removes everything', async () => {
  await call(bob, 'delete_account');
  const { rows: [left] } = await db.query(`select
    (select count(*)::int from public.profiles where id = $1) p,
    (select count(*)::int from private.games where user_id = $1) g,
    (select count(*)::int from public.player_achievements where user_id = $1) a,
    (select count(*)::int from private.pixel_cities where user_id = $1) c`, [bob]);
  assert.deepEqual(left, { p: 0, g: 0, a: 0, c: 0 });
  assert.equal((await call(ann, 'my_player')).profile.username.length, 17);
});

console.log(`\n${checks} checks passed`);
await vite.close();
await db.close();
