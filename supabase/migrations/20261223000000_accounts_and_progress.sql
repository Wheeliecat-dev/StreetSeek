-- Accounts, server-side games, statistics and badges.
--
-- Clients never read or write game tables directly. They call the functions in
-- the public schema, which run with the owner's rights and check auth.uid().
-- Everything internal lives in the private schema, which the API does not expose.

create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------- reference data

create table public.countries (
  code text primary key,
  name text not null,
  continent text not null,
  region text not null
);

create table private.country_rings (
  code text not null references public.countries on delete cascade,
  part int not null,
  hole boolean not null,
  ring polygon not null
);
create index country_rings_code on private.country_rings (code);

create table private.locations (
  id text primary key,
  country text not null references public.countries,
  latitude double precision not null,
  longitude double precision not null,
  place text,
  heading int not null,
  difficulty text not null
);
create index locations_country on private.locations (country);

create table public.achievement_definitions (
  id text primary key,
  name text not null,
  description text not null,
  category text not null,
  icon text not null,
  metric text not null,
  tiers jsonb not null,
  secret boolean not null default false
);

-- ---------------------------------------------------------------- player data

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  bio text not null default '' check (length(bio) <= 280),
  country text references public.countries,
  avatar_color text not null default '#ffc145' check (avatar_color ~ '^#[0-9a-f]{6}$'),
  banner_color text not null default '#553a9c' check (banner_color ~ '^#[0-9a-f]{6}$'),
  favourite_mode text,
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  showcase text[] not null default '{}' check (cardinality(showcase) <= 5),
  xp int not null default 0,
  created_at timestamptz not null default now()
);
create unique index profiles_username on public.profiles (lower(username));

create table private.games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  mode text not null check (mode in ('world', 'europe', 'country', 'no-move', 'nmpz',
    'streak', 'streak-europe', 'streak-continent', 'streak-distance')),
  country text references public.countries,
  started_at timestamptz not null default now(),
  finished boolean not null default false,
  -- Played as a guest and transferred, so never verified by the server.
  imported boolean not null default false,
  replacements int not null default 0
);
create index games_user on private.games (user_id, started_at);

create table private.rounds (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references private.games on delete cascade,
  n int not null,
  location_id text references private.locations on delete set null,
  country text not null references public.countries,
  issued_at timestamptz not null default clock_timestamp(),
  ready_at timestamptz,
  submitted_at timestamptz,
  guess_latitude double precision,
  guess_longitude double precision,
  guess_country text references public.countries,
  km double precision,
  score int,
  correct boolean not null default false,
  ms int,
  unique (game_id, n)
);

create table public.player_achievements (
  user_id uuid not null references public.profiles on delete cascade,
  achievement_id text not null references public.achievement_definitions on delete cascade,
  tier int not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id, tier)
);

-- ---------------------------------------------------------------- access

alter table public.countries enable row level security;
alter table public.achievement_definitions enable row level security;
alter table public.profiles enable row level security;
alter table public.player_achievements enable row level security;

revoke all on public.countries, public.achievement_definitions, public.profiles, public.player_achievements
  from anon, authenticated;
grant select on public.profiles, public.player_achievements to authenticated;
-- Level, XP and creation date are not in this list, so players cannot set them.
grant update (username, bio, country, avatar_color, banner_color, favourite_mode, visibility, showcase)
  on public.profiles to authenticated;

create policy "Players read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Players edit their own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "Players read their own badges" on public.player_achievements
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- profiles

create function private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username)
  values (new.id, 'player_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  return new;
end $$;
create trigger create_profile after insert on auth.users
  for each row execute function private.create_profile();

create function private.check_showcase() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(distinct s) from unnest(new.showcase) s) <> cardinality(new.showcase)
    or exists (
      select 1 from unnest(new.showcase) s
      where not exists (
        select 1 from public.player_achievements a where a.user_id = new.id and a.achievement_id = s))
  then
    raise exception 'You can only show badges you have earned';
  end if;
  return new;
end $$;
create trigger check_showcase before update of showcase on public.profiles
  for each row execute function private.check_showcase();

-- ---------------------------------------------------------------- game rules

create function private.require_user() returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '28000';
  end if;
  return auth.uid();
end $$;

create function private.distance_km(lat1 float8, lng1 float8, lat2 float8, lng2 float8) returns float8
language sql immutable strict set search_path = '' as $$
  select 12742 * asin(least(1, sqrt(
    sin(radians(lat2 - lat1) / 2) ^ 2
    + cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lng2 - lng1) / 2) ^ 2)))
$$;

/** Same rule as countryAt in src/lib/geo.ts: inside a border, or else the nearest one within 0.1 degree. */
create function private.country_at(lat float8, lng float8) returns text
language sql stable strict set search_path = '' as $$
  select coalesce(
    (select r.code from private.country_rings r
     where r.ring operator(pg_catalog.@>) point(lng, lat)
     group by r.code, r.part
     having not bool_or(r.hole)
     order by r.code limit 1),
    (select r.code from private.country_rings r
     where r.ring operator(pg_catalog.<->) point(lng, lat) <= 0.1
     order by r.ring operator(pg_catalog.<->) point(lng, lat), r.code limit 1))
$$;

create function private.is_streak(mode text) returns boolean
language sql immutable set search_path = '' as $$ select mode like 'streak%' $$;

/** Same bounds as inEurope in src/lib/gameEngine.ts. */
create function private.playable(p_mode text, p_country text) returns setof private.locations
language sql stable set search_path = '' as $$
  select l.* from private.locations l join public.countries c on c.code = l.country
  where case
    when p_mode = 'country' then l.country = p_country
    when p_mode in ('europe', 'streak-europe') then c.continent = 'Europe'
      and l.latitude > 34 and l.longitude > -32 and l.longitude < 60
    else true end
$$;

/** Chooses a country first, then a place, and avoids what the player saw recently. */
create function private.pick_location(p_game private.games) returns private.locations
language plpgsql volatile set search_path = '' as $$
declare
  chosen private.locations;
  chosen_country text;
begin
  select p.country into chosen_country
  from private.playable(p_game.mode, p_game.country) p
  where not exists (select 1 from private.rounds r where r.game_id = p_game.id and r.location_id = p.id)
  group by p.country
  order by exists (select 1 from private.rounds r where r.game_id = p_game.id and r.country = p.country),
    -ln(1 - random()) / sqrt(count(*))
  limit 1;

  select p.* into chosen
  from private.playable(p_game.mode, p_game.country) p
  where p.country = chosen_country
    and not exists (select 1 from private.rounds r where r.game_id = p_game.id and r.location_id = p.id)
  order by exists (
    select 1 from private.rounds r join private.games g on g.id = r.game_id
    where g.user_id = p_game.user_id and r.location_id = p.id and r.issued_at > now() - interval '30 days'), random()
  limit 1;
  return chosen;
end $$;

/** Adds a round and returns only what the client may know before guessing. */
create function private.issue_round(p_game private.games, p_n int) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  place private.locations := private.pick_location(p_game);
  round_id uuid;
begin
  if place.id is null then return null; end if;
  insert into private.rounds (game_id, n, location_id, country)
  values (p_game.id, p_n, place.id, place.country) returning id into round_id;
  return jsonb_build_object('id', round_id, 'locationId', place.id, 'heading', place.heading);
end $$;

/** Locks and returns the caller's game. */
create function private.own_game(p_game uuid) returns private.games
language plpgsql volatile set search_path = '' as $$
declare game private.games;
begin
  select * into game from private.games
  where id = p_game and user_id = private.require_user() for update;
  if game.id is null then raise exception 'Game not found'; end if;
  return game;
end $$;

-- ---------------------------------------------------------------- achievements

/** Same numbers as metricsOf in src/lib/achievements.ts. */
create function private.player_metrics(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
with
  game as (
    select g.id, g.mode, g.finished, g.started_at, private.is_streak(g.mode) as streak
    from private.games g where g.user_id = p_user),
  round as (
    select r.country, r.guess_country, r.km, r.score, r.correct, r.ms, g.mode, g.id as game_id,
      c.continent, gc.continent as guess_continent,
      row_number() over (order by g.started_at, g.id, r.n) as i
    from private.rounds r join game g on g.id = r.game_id
      join public.countries c on c.code = r.country
      left join public.countries gc on gc.code = r.guess_country
    where r.submitted_at is not null),
  places as (select country, count(*) as n from private.locations group by country),
  totals as (
    select g.id, g.started_at, g.finished and not g.streak as full_game, g.finished,
      coalesce(sum(r.score), 0) as score, count(*) filter (where r.correct) as streak,
      avg(r.ms) as ms, bool_and(r.km is not null) as all_guessed, g.mode
    from game g left join round r on r.game_id = g.id
    group by g.id, g.started_at, g.finished, g.streak, g.mode),
  rolling as (
    select sum(score) over w as total, count(*) over w as n
    from totals where full_game
    window w as (order by started_at, id rows between 19 preceding and current row)),
  scored as (
    select i, score, sum((score < 4900)::int) over (order by i) as island from round where score is not null),
  days as (
    select distinct (started_at at time zone 'UTC')::date as day from totals where finished),
  mastery as (
    select case when continent in ('North America', 'South America') then 'Americas' else continent end as area,
      count(*) >= 20 and avg(score) >= 4000 as mastered
    from round where score is not null group by 1),
  home as (select country from public.profiles where id = p_user),
  counts as (
    select
      count(*) as rounds,
      count(distinct country) as countries,
      count(distinct continent) as continents,
      count(distinct country) filter (where continent = 'Europe') as europe_countries,
      count(*) filter (where country in (select country from places where n <= 10)) as hidden_gem,
      count(*) filter (where km <= 1) as within_1000m,
      count(*) filter (where km <= 0.1) as within_100m,
      count(*) filter (where km <= 0.01) as within_10m,
      count(*) filter (where km > 0.1 and km < 0.15) as almost,
      count(*) filter (where score = 5000) as perfect_rounds,
      count(*) filter (where mode = 'nmpz' and score >= 4500) as frozen_4500,
      count(*) filter (where (km is not null or guess_country is not null) and ms <= 30000) as fast_30,
      count(*) filter (where (km is not null or guess_country is not null) and ms <= 2000) as panic,
      count(*) filter (where score >= 4000 and ms <= 15000) as quick_4000_15,
      count(*) filter (where score >= 4500 and ms <= 10000) as quick_4500_10,
      count(*) filter (where score >= 4000 and ms <= 5000) as quick_4000_5,
      count(*) filter (where score >= 4500 and ms <= 4999) as quick_4500_5,
      count(*) filter (where km > 5000) as lost,
      count(*) filter (where guess_country is not null and guess_continent <> continent) as wrong_continent,
      count(*) filter (where score = 5000 and country = (select country from home)) as home_perfect
    from round)
select to_jsonb(counts) || jsonb_build_object(
  'best_game', (select coalesce(max(score), 0) from totals where full_game),
  'rolling_20', (select coalesce(max(floor(total / 100.0)), 0) from rolling where n = 20),
  'speed_games', (select count(*) from totals where full_game and all_guessed and ms < 15000),
  'best_streak', (select coalesce(max(streak), 0) from totals where mode in ('streak', 'streak-europe')),
  'best_continent_streak', (select coalesce(max(streak), 0) from totals where mode = 'streak-continent'),
  'best_distance_streak', (select coalesce(max(streak), 0) from totals where mode = 'streak-distance'),
  'perfect_run', (select coalesce(max(n), 0) from (
    select count(*) as n from scored where score >= 4900 group by island) runs),
  'day_streak', (select coalesce(max(n), 0) from (
    select count(*) as n from (select day - (row_number() over (order by day))::int as start from days) d
    group by start) runs),
  'mastery_europe', (select count(*) from mastery where mastered and area = 'Europe'),
  'mastery_asia', (select count(*) from mastery where mastered and area = 'Asia'),
  'mastery_americas', (select count(*) from mastery where mastered and area = 'Americas'),
  'mastery_africa', (select count(*) from mastery where mastered and area = 'Africa'),
  'mastery_oceania', (select count(*) from mastery where mastered and area = 'Oceania'),
  'country_master', (select count(*) from (
    select 1 from round where score is not null group by country
    having count(*) >= 10 and avg(score) >= 4500) masters))
from counts
$$;

/** Same rules as src/lib/xp.ts. */
create function private.player_xp(p_user uuid) returns int
language sql stable set search_path = '' as $$
  select (
    coalesce((
      select sum(10 + case when r.score >= 4900 then 20 when r.score >= 4000 then 10 else 0 end)
        + 15 * count(distinct r.country)
      from private.rounds r join private.games g on g.id = r.game_id
      where g.user_id = p_user and r.submitted_at is not null), 0)
    + 25 * (select count(*) from private.games g
        where g.user_id = p_user and g.finished and not private.is_streak(g.mode))
    + coalesce((
      select sum(case d.tiers -> (a.tier - 1) ->> 'rarity'
        when 'common' then 20 when 'uncommon' then 50 when 'rare' then 100
        when 'epic' then 250 when 'legendary' then 500 end)
      from public.player_achievements a join public.achievement_definitions d on d.id = a.achievement_id
      where a.user_id = p_user), 0))::int
$$;

/** Stores newly earned tiers once, updates XP and returns the new ones. */
create function private.award(p_user uuid) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  metrics jsonb := private.player_metrics(p_user);
  earned jsonb;
begin
  with supported as (
    select count(*) as every, count(*) filter (where c.continent = 'Europe') as europe
    from public.countries c where exists (select 1 from private.locations l where l.country = c.code)),
  tier as (
    select d.id, t.n::int as n, case t.value ->> 'goal'
        when 'all' then (select every from supported)
        when 'allEurope' then (select europe from supported)
        else (t.value ->> 'goal')::numeric end as goal,
      (metrics ->> d.metric)::numeric as value
    from public.achievement_definitions d, jsonb_array_elements(d.tiers) with ordinality t(value, n)),
  added as (
    insert into public.player_achievements (user_id, achievement_id, tier)
    select p_user, id, n from tier where value >= goal
    on conflict do nothing returning achievement_id, tier, unlocked_at)
  select coalesce(jsonb_agg(jsonb_build_object('id', achievement_id, 'tier', tier, 'at', unlocked_at)
    order by achievement_id, tier), '[]') into earned from added;
  update public.profiles set xp = private.player_xp(p_user) where id = p_user;
  return earned;
end $$;

-- ---------------------------------------------------------------- playing

create function public.start_game(p_mode text, p_country text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  game private.games;
  first jsonb;
begin
  -- One start at a time per player, so parallel calls cannot slip past the limit.
  perform 1 from public.profiles where id = player for update;
  if (select count(*) from private.games
      where user_id = player and not imported and started_at > now() - interval '10 minutes') >= 60 then
    raise exception 'Too many games in a short time. Wait a few minutes.';
  end if;
  insert into private.games (user_id, mode, country)
  values (player, p_mode, case when p_mode = 'country' then p_country end) returning * into game;
  first := private.issue_round(game, 1);
  if first is null then raise exception 'There are no playable places for this mode'; end if;
  return jsonb_build_object('gameId', game.id, 'startedAt', game.started_at, 'round', first);
end $$;

/** Starts the guess clock once the panorama is visible. Only the first call counts. */
create function public.round_ready(p_round uuid) returns void
language sql volatile security definer set search_path = '' as $$
  update private.rounds r set ready_at = clock_timestamp()
  from private.games g
  where r.id = p_round and g.id = r.game_id and g.user_id = private.require_user()
    and r.ready_at is null and r.submitted_at is null
$$;

/** Judges a guess. Leave the coordinates out when time ran out. */
create function public.submit_guess(
  p_round uuid, p_latitude float8 default null, p_longitude float8 default null
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  game private.games;
  round private.rounds;
  place private.locations;
  guessed text;
  distance float8;
  points int;
  is_correct boolean;
  elapsed int;
  is_last boolean;
  unlocked jsonb;
begin
  game := private.own_game((select r.game_id from private.rounds r where r.id = p_round));
  select * into round from private.rounds where id = p_round;
  if round.submitted_at is not null then raise exception 'This street is already finished'; end if;
  if (p_latitude is null) <> (p_longitude is null)
    or p_latitude not between -90 and 90 or p_longitude not between -180 and 180 then
    raise exception 'Invalid guess';
  end if;
  select * into strict place from private.locations where id = round.location_id;

  guessed := private.country_at(p_latitude, p_longitude);
  if game.mode in ('streak', 'streak-europe') then
    is_correct := guessed is not distinct from place.country;
  elsif game.mode = 'streak-continent' then
    is_correct := exists (
      select 1 from public.countries a join public.countries b on a.continent = b.continent
      where a.code = guessed and b.code = place.country);
  else
    distance := private.distance_km(p_latitude, p_longitude, place.latitude, place.longitude);
    points := coalesce(round(5000 * exp(-distance / 2000)), 0);
    is_correct := case when game.mode = 'streak-distance' then coalesce(distance <= 500, false)
      else guessed is not distinct from place.country end;
  end if;

  -- Loading time is forgiven, but never more than 15 seconds of it.
  elapsed := extract(epoch from clock_timestamp()
    - least(coalesce(round.ready_at, 'infinity'), round.issued_at + interval '15 seconds')) * 1000;
  if elapsed < 0 then
    elapsed := extract(epoch from clock_timestamp() - round.issued_at) * 1000;
  end if;

  update private.rounds set submitted_at = clock_timestamp(), guess_latitude = p_latitude,
    guess_longitude = p_longitude, guess_country = guessed, km = distance, score = points,
    correct = is_correct, ms = least(elapsed, 86400000)
  where id = round.id;

  is_last := case when private.is_streak(game.mode) then not is_correct else round.n >= 5 end;
  if is_last then update private.games set finished = true where id = game.id; end if;
  unlocked := private.award(game.user_id);

  return jsonb_build_object(
    'location', jsonb_build_object('id', place.id, 'country', place.country, 'place', place.place,
      'latitude', place.latitude, 'longitude', place.longitude, 'heading', place.heading,
      'difficulty', place.difficulty),
    'guessCountry', guessed, 'km', distance, 'score', points, 'correct', is_correct,
    'countryCorrect', guessed is not distinct from place.country,
    'ms', least(elapsed, 86400000), 'unlocked', unlocked,
    'xp', (select xp from public.profiles where id = game.user_id));
end $$;

create function public.next_round(p_game uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  game private.games := private.own_game(p_game);
  last_round private.rounds;
begin
  select * into last_round from private.rounds where game_id = game.id order by n desc limit 1;
  if game.finished then raise exception 'This game is finished'; end if;
  if last_round.submitted_at is null then raise exception 'Finish this street first'; end if;
  return private.issue_round(game, last_round.n + 1);
end $$;

/** Swaps a street whose imagery does not load. Limited, so it cannot be used to fish for easy ones. */
create function public.replace_round(p_round uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  game private.games := private.own_game((select r.game_id from private.rounds r where r.id = p_round));
  place private.locations;
begin
  if game.replacements >= 6 then raise exception 'Too many streets were replaced in this game'; end if;
  if (select submitted_at is not null or ready_at is not null from private.rounds where id = p_round) then
    raise exception 'This street cannot be replaced';
  end if;
  update private.games set replacements = replacements + 1 where id = game.id;
  place := private.pick_location(game);
  if place.id is null then return null; end if;
  update private.rounds set location_id = place.id, country = place.country, issued_at = clock_timestamp()
  where id = p_round;
  return jsonb_build_object('id', p_round, 'locationId', place.id, 'heading', place.heading);
end $$;

-- ---------------------------------------------------------------- history and profiles

create function private.history(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(entry order by started_at, id), '[]') from (
    select g.started_at, g.id, jsonb_build_object(
      'id', g.id, 'mode', g.mode, 'country', g.country, 'at', g.started_at, 'finished', g.finished,
      'rounds', jsonb_agg(jsonb_build_object(
        'country', r.country, 'guessCountry', r.guess_country, 'km', r.km,
        'score', r.score, 'correct', r.correct, 'ms', r.ms) order by r.n)) as entry
    from private.games g join private.rounds r on r.game_id = g.id and r.submitted_at is not null
    where g.user_id = p_user group by g.id) games
$$;

/** Everything the signed-in player's own pages need. Unfinished streets are left out. */
create function public.my_player() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'games', private.history(p.id),
    'unlocks', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', achievement_id, 'tier', tier, 'at', unlocked_at) order by unlocked_at), '[]')
      from public.player_achievements where user_id = p.id),
    'xp', p.xp,
    'profile', to_jsonb(p) - 'id' - 'xp')
  from public.profiles p where p.id = private.require_user()
$$;

/** Public profile, or null when it does not exist or is private to someone else. */
create function public.get_profile(p_username text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with player as (
    select * from public.profiles
    where lower(username) = lower(p_username)
      and (visibility = 'public' or id = (select auth.uid()))),
  round as (
    select r.*, g.mode from private.rounds r join private.games g on g.id = r.game_id
    where g.user_id = (select id from player) and r.submitted_at is not null),
  area as (
    select country, avg(score) as average from round where score is not null
    group by country having count(*) >= 10)
  select jsonb_build_object(
    'profile', to_jsonb(player) - 'id' - 'xp',
    'xp', xp,
    'unlocks', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', achievement_id, 'tier', tier, 'at', unlocked_at) order by unlocked_at desc), '[]')
      from public.player_achievements where user_id = player.id),
    'stats', jsonb_build_object(
      'games', (select count(*) from private.games where user_id = player.id and finished),
      'rounds', (select count(*) from round),
      'averageRound', (select avg(score) from round),
      'bestGame', (select max(total) from (
        select sum(r.score) as total from round r join private.games g on g.id = r.game_id
        where g.finished and not private.is_streak(g.mode) group by g.id) t),
      'bestStreak', (select max(n) from (
        select count(*) filter (where correct) as n from round where private.is_streak(mode) group by game_id) t),
      'strongest', (select country from area where (select count(*) from area) > 1 order by average desc limit 1),
      'weakest', (select country from area where (select count(*) from area) > 1 order by average limit 1)))
  from player
$$;

/**
 * Transfers a guest's games. Scores are recomputed from the distance, a game id
 * can only be used once, and the games stay marked as imported because nobody
 * can verify them.
 */
create function public.import_games(p_games jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  entry jsonb;
  added int := 0;
begin
  if jsonb_typeof(p_games) <> 'array' or jsonb_array_length(p_games) > 5000 then
    raise exception 'Invalid history';
  end if;
  perform 1 from public.profiles where id = player for update;
  if (select count(*) from private.games where user_id = player and imported) + jsonb_array_length(p_games) > 10000 then
    raise exception 'Too many imported games';
  end if;
  for entry in select * from jsonb_array_elements(p_games) loop
    if jsonb_array_length(entry -> 'rounds') not between 1 and 500 then continue; end if;
    insert into private.games (id, user_id, mode, country, started_at, finished, imported)
    values ((entry ->> 'id')::uuid, player, entry ->> 'mode', entry ->> 'country',
      least((entry ->> 'at')::timestamptz, now()), (entry ->> 'finished')::boolean
        and (private.is_streak(entry ->> 'mode') or jsonb_array_length(entry -> 'rounds') = 5), true)
    on conflict (id) do nothing;
    if not found then continue; end if;
    added := added + 1;
    insert into private.rounds (game_id, n, country, submitted_at, guess_country, km, score, correct, ms)
    select (entry ->> 'id')::uuid, r.n, r.value ->> 'country', now(), r.value ->> 'guessCountry', k.km,
      case when entry ->> 'mode' in ('streak', 'streak-europe', 'streak-continent') then null
        else coalesce(round(5000 * exp(-k.km / 2000)), 0) end,
      case
        when entry ->> 'mode' = 'streak-distance' then coalesce(k.km <= 500, false)
        when entry ->> 'mode' = 'streak-continent' then coalesce(
          (select continent from public.countries where code = r.value ->> 'guessCountry')
          = (select continent from public.countries where code = r.value ->> 'country'), false)
        else r.value ->> 'guessCountry' is not distinct from r.value ->> 'country' end,
      greatest(0, least(86400000, (r.value ->> 'ms')::numeric))::int
    from jsonb_array_elements(entry -> 'rounds') with ordinality r(value, n),
      lateral (select case when entry ->> 'mode' in ('streak', 'streak-europe', 'streak-continent') then null
        when r.value ->> 'km' is null then null -- greatest() would turn null into 0
        else greatest(0, (r.value ->> 'km')::float8) end as km) k;
  end loop;
  return jsonb_build_object('added', added, 'unlocked', private.award(player));
end $$;

/** Removes the account and, through the foreign keys, everything that belongs to it. */
create function public.delete_account() returns void
language sql volatile security definer set search_path = '' as $$
  delete from auth.users where id = private.require_user()
$$;

-- Postgres lets everyone run new functions, so close them all and open the API ones.
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function
  public.start_game(text, text), public.round_ready(uuid), public.submit_guess(uuid, float8, float8),
  public.next_round(uuid), public.replace_round(uuid), public.my_player(), public.get_profile(text),
  public.import_games(jsonb), public.delete_account()
  from public, anon, authenticated;
grant execute on function
  public.start_game(text, text), public.round_ready(uuid), public.submit_guess(uuid, float8, float8),
  public.next_round(uuid), public.replace_round(uuid), public.my_player(),
  public.import_games(jsonb), public.delete_account()
  to authenticated;
grant execute on function public.get_profile(text) to anon, authenticated;
