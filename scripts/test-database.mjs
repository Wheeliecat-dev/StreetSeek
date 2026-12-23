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
  assert((await call(ann, 'my_player')).games.length > 0);
});

console.log(`\n${checks} checks passed`);
await vite.close();
await db.close();
