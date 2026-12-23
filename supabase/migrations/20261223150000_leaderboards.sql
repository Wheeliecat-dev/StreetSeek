-- Leaderboards.
--
-- Only games the server judged itself count, so transferred guest games are
-- left out, and only public profiles are listed. Calendar periods start at
-- midnight UTC and weeks on Monday, so boards reset without deleting anything.

create index games_ranked on private.games (mode, started_at) where not imported;

/**
 * One row per board and filter, recomputed at most once a minute. Privacy and
 * the player's country are applied when reading, so those take effect at once.
 */
create table private.leaderboards (
  board text not null,
  mode text not null,
  period text not null,
  streets text not null,
  computed_at timestamptz not null,
  scores jsonb not null,
  primary key (board, mode, period, streets)
);

create function private.leaderboard_scores(
  p_board text, p_mode text, p_since timestamptz, p_streets text, p_minimum int
) returns table (user_id uuid, value float8)
language sql stable set search_path = '' as $$
with
  game as (
    select g.id, g.user_id, g.mode, g.finished, g.started_at
    from private.games g
    where not g.imported and g.started_at >= p_since and (p_mode = '' or g.mode = p_mode)),
  -- A street that was opened and left for an hour counts as a miss. Otherwise
  -- quitting every hard street would raise an average.
  round as (
    select g.user_id, g.id as game_id, g.started_at, g.finished, r.n, r.km, r.correct, coalesce(r.score, 0) as score
    from game g join private.rounds r on r.game_id = g.id join public.countries c on c.code = r.country
    where (r.submitted_at is not null or r.issued_at < now() - interval '1 hour')
      and (p_streets = '' or c.continent = p_streets)),
  numbered as (
    select r.*, sum((r.score < 4900)::int) over (partition by r.user_id order by r.started_at, r.game_id, r.n) as island
    from round r where p_board = 'perfect-run'),
  days as (
    select distinct g.user_id, (g.started_at at time zone 'UTC')::date as day
    from game g where g.finished and p_board = 'days')
select t.user_id, max(t.total)::float8 from (
    select r.user_id, sum(r.score) as total from round r where r.finished group by r.user_id, r.game_id) t
  where p_board = 'best-game' group by t.user_id
union all
select r.user_id, avg(r.score)::float8 from round r
  where p_board = 'average' group by r.user_id having count(*) >= p_minimum
union all
-- No guess counts as the far side of the world.
select r.user_id, avg(coalesce(r.km, 20000)) from round r
  where p_board = 'distance' group by r.user_id having count(*) >= p_minimum
union all
select r.user_id, min(r.km) from round r
  where p_board = 'best-guess' and r.km is not null group by r.user_id
union all
-- Streaks can end within seconds, so only full games count here.
select g.user_id, count(*)::float8 from game g
  where p_board = 'games' and g.finished and not private.is_streak(g.mode) group by g.user_id
union all
select t.user_id, max(t.streak)::float8 from (
    select r.user_id, count(*) filter (where r.correct) as streak from round r group by r.user_id, r.game_id) t
  where p_board = 'streak' group by t.user_id having max(t.streak) > 0
union all
select t.user_id, max(t.run)::float8 from (
    select s.user_id, count(*) as run from numbered s where s.score >= 4900 group by s.user_id, s.island) t
  group by t.user_id
union all
select t.user_id, max(t.run)::float8 from (
    select d.user_id, count(*) as run from (
      select x.user_id, x.day - (row_number() over (partition by x.user_id order by x.day))::int as start from days x) d
    group by d.user_id, d.start) t
  group by t.user_id
$$;

/**
 * The best 100 players and the caller's own place.
 *
 * p_streets limits the streets that count to a continent. p_from limits the
 * players to a country code or a continent.
 */
create function public.leaderboard(
  p_board text, p_mode text default '', p_period text default 'all', p_streets text default '', p_from text default ''
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  continents constant text[] := '{Africa,Asia,Europe,North America,Oceania,South America}';
  since timestamptz := case p_period
    when 'all' then '-infinity'
    when 'day' then date_trunc('day', now(), 'UTC')
    when 'week' then date_trunc('week', now(), 'UTC')
    when 'month' then date_trunc('month', now(), 'UTC') end;
  minimum int := case when p_board in ('average', 'distance') then case p_period when 'day' then 10 else 25 end else 1 end;
  saved private.leaderboards;
  result jsonb;
begin
  if since is null or p_streets is null or p_from is null or not coalesce(case
      when p_board in ('best-game', 'average', 'distance', 'best-guess', 'perfect-run')
        then p_mode in ('world', 'europe', 'no-move', 'nmpz')
      when p_board = 'streak' then private.is_streak(p_mode) and p_mode in (
        'streak', 'streak-europe', 'streak-continent', 'streak-distance')
      when p_board = 'games' then p_mode in ('', 'world', 'europe', 'country', 'no-move', 'nmpz')
      when p_board = 'days' then p_mode = '' end, false)
    or (p_streets <> '' and not (p_streets = any (continents) and p_board in ('average', 'distance', 'best-guess')))
  then
    raise exception 'There is no such leaderboard';
  end if;

  select * into saved from private.leaderboards l
  where l.board = p_board and l.mode = p_mode and l.period = p_period and l.streets = p_streets;

  -- One caller refreshes a board. The others keep the previous version, unless it is from an earlier period.
  if saved.computed_at is null or saved.computed_at < since
    or (saved.computed_at < now() - interval '1 minute' and pg_try_advisory_xact_lock(
      hashtextextended(concat_ws('|', 'leaderboard', p_board, p_mode, p_period, p_streets), 0)))
  then
    select coalesce(jsonb_agg(jsonb_build_object('user_id', s.user_id, 'value', s.value)), '[]') into saved.scores
    from private.leaderboard_scores(p_board, p_mode, since, p_streets, minimum) s;
    saved.computed_at := now();
    insert into private.leaderboards values (p_board, p_mode, p_period, p_streets, saved.computed_at, saved.scores)
    on conflict (board, mode, period, streets)
      do update set computed_at = excluded.computed_at, scores = excluded.scores;
  end if;

  with ranked as (
    select p.id, p.username, p.country, p.avatar_color, p.xp, s.value,
      rank() over (order by case when p_board in ('distance', 'best-guess') then s.value else -s.value end) as rank
    from jsonb_to_recordset(saved.scores) s(user_id uuid, value float8)
      join public.profiles p on p.id = s.user_id
      left join public.countries c on c.code = p.country
    where p.visibility = 'public' and (p_from = '' or p.country = p_from or c.continent = p_from)),
  listed as (
    select r.id, r.rank, r.username, jsonb_build_object('rank', r.rank, 'username', r.username, 'country', r.country,
      'avatarColor', r.avatar_color, 'xp', r.xp, 'value', r.value) as entry
    from ranked r)
  select jsonb_build_object(
    'entries', (select coalesce(jsonb_agg(t.entry order by t.rank, lower(t.username)), '[]')
      from (select * from listed l order by l.rank, lower(l.username) limit 100) t),
    'me', (select l.entry from listed l where l.id = auth.uid()),
    'total', (select count(*) from listed),
    'minimum', minimum) into result;
  return result;
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.leaderboard(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.leaderboard(text, text, text, text, text) to anon, authenticated;
