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
const { xpOf } = await vite.ssrLoadModule('/src/lib/xp.ts');

const { locations } = JSON.parse(readFileSync('public/data/locations.json', 'utf8'));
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
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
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

await test('browser and database both find every place in its own country', async () => {
  const { rows } = await db.query(`select id, country, private.country_at(latitude, longitude) as found
    from private.locations where private.country_at(latitude, longitude) is distinct from country`);
  assert.deepEqual(rows, []);
  const wrong = data.locations.filter((l) =>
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
    const { country } = pick(locations);
    const guessCountry = random() < 0.1 ? null : random() < 0.7 ? country : pick(codes);
    const pinned = !streak || streak === 'distance';
    const km = pinned ? (random() < 0.05 ? null : random() ** (2 + 8 * skill) * 9000) : null;
    return {
      country, guessCountry, km, ms: Math.floor(random() ** 2 * 60000),
      score: pinned ? (km === null ? 0 : Math.round(5000 * Math.exp(-km / 2000))) : null,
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

await test('starting games is rate limited', async () => {
  await assert.rejects((async () => { for (let i = 0; i < 61; i++) await call(bob, 'start_game', 'world', null); })(), /Too many games/);
});

await test('deleting an account removes everything', async () => {
  await call(bob, 'delete_account');
  const { rows: [left] } = await db.query(`select
    (select count(*)::int from public.profiles where id = $1) p,
    (select count(*)::int from private.games where user_id = $1) g,
    (select count(*)::int from public.player_achievements where user_id = $1) a`, [bob]);
  assert.deepEqual(left, { p: 0, g: 0, a: 0 });
  assert.equal((await call(ann, 'my_player')).profile.username.length, 17);
});

console.log(`\n${checks} checks passed`);
await vite.close();
await db.close();
