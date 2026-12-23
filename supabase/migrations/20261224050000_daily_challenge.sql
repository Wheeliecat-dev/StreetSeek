-- Daily challenge: the same five video walks for everybody, once a day, with its own ranking.
--
-- A daily game is an ordinary video game with a date. Days start at midnight UTC,
-- like the periods of the leaderboards.

/** Places 1 to 5 are the challenge. The others stand in when a video does not play. */
create table private.daily_places (
  day date not null,
  n int not null,
  location_id text not null references private.locations on delete cascade,
  primary key (day, n)
);

alter table private.games add column daily date;
/** One attempt per player per day. Also finds the games of a day. */
create unique index games_daily on private.games (daily, user_id) where daily is not null;

create function private.today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'UTC')::date $$;

/** Draws the places of today when nobody has asked for them yet. Eight different countries, preferably not seen lately. */
create function private.draw_daily() returns void
language plpgsql volatile set search_path = '' as $$
begin
  if exists (select 1 from private.daily_places where day = private.today()) then return; end if;
  perform pg_advisory_xact_lock(hashtextextended('daily_places', 0));
  insert into private.daily_places (day, n, location_id)
  select private.today(), row_number() over (), c.id
  from (
    select * from (
    select distinct on (p.country) p.id, p.country, p.recent
    from (
      select l.id, l.country, exists (
        select 1 from private.daily_places d where d.location_id = l.id and d.day > private.today() - 60) as recent
      from private.playable('video', null) l) p
    order by p.country, p.recent, random()) one
    order by one.recent, random() limit 8) c
  on conflict do nothing;
end $$;

/** The next place of a daily game, or a stand-in when its open street has to be replaced. */
create function private.pick_daily(p_game private.games) returns private.locations
language sql volatile set search_path = '' as $$
  select l.* from private.daily_places d join private.locations l on l.id = d.location_id
  where d.day = p_game.daily
    and d.n >= case
      when exists (select 1 from private.rounds r where r.game_id = p_game.id and r.submitted_at is null)
        then 6 + p_game.replacements
      else 1 + (select count(*) from private.rounds r where r.game_id = p_game.id) end
    and not exists (select 1 from private.rounds r where r.game_id = p_game.id and r.location_id = d.location_id)
  order by d.n limit 1
$$;

-- Small changes to long functions. Each must match exactly once.
do $migration$
declare
  change record;
  before text;
begin
  for change in select * from (values
    ('private.pick_location(private.games)', 'select p.country into chosen_country',
      'if p_game.daily is not null then return private.pick_daily(p_game); end if; select p.country into chosen_country'),
    -- Somebody who has played can tell the answers, so these scores stay in their own ranking.
    ('private.leaderboard_scores(text,text,timestamptz,text,int)', 'where not g.imported and g.duel is null and',
      'where not g.imported and g.duel is null and (g.daily is null or p_board in (''games'', ''days'')) and')
  ) c(fn, old, new) loop
    before := pg_get_functiondef(change.fn::regprocedure);
    if length(before) - length(replace(before, change.old, '')) <> length(change.old) then
      raise exception '% has changed', change.fn;
    end if;
    execute replace(before, change.old, change.new);
  end loop;
end $migration$;

/** Starts today's game, or continues it where the player left off. */
create function public.start_daily() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  game private.games;
  open private.rounds;
  issued jsonb;
begin
  perform 1 from public.profiles where id = player for update;
  perform private.draw_daily();
  select * into game from private.games where user_id = player and daily = private.today();
  if game.finished then raise exception 'You have already played today. Come back tomorrow.'; end if;
  if game.id is null then
    insert into private.games (user_id, mode, daily) values (player, 'video', private.today()) returning * into game;
  end if;

  select * into open from private.rounds where game_id = game.id and submitted_at is null;
  if open.id is null then
    issued := private.issue_round(game, 1 + (select count(*)::int from private.rounds where game_id = game.id));
  else
    issued := jsonb_build_object('id', open.id, 'locationId', open.location_id, 'heading', 0);
  end if;
  if issued ->> 'locationId' is null then raise exception 'There are no videos for today'; end if;

  return jsonb_build_object('gameId', game.id, 'startedAt', game.started_at, 'day', game.daily, 'round', issued,
    'done', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id, 'latitude', r.guess_latitude, 'longitude', r.guess_longitude,
        'guessCountry', r.guess_country, 'km', r.km, 'score', r.score, 'correct', r.correct,
        'countryCorrect', r.guess_country is not distinct from r.country, 'ms', r.ms,
        'location', jsonb_build_object('id', l.id, 'country', l.country, 'place', l.place,
          'latitude', l.latitude, 'longitude', l.longitude, 'heading', l.heading,
          'difficulty', l.difficulty, 'videoBy', l.video_by)) order by r.n), '[]')
      from private.rounds r join private.locations l on l.id = r.location_id
      where r.game_id = game.id and r.submitted_at is not null));
end $$;

/**
 * Today's ranking and the caller's own game. Guests play in the browser, so
 * they get the places too, and are not ranked.
 */
create function public.daily_challenge() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare result jsonb;
begin
  perform private.draw_daily();
  with score as (
    select g.user_id, g.finished, sum(r.score)::int as value, count(r.submitted_at)::int as streets
    from private.games g left join private.rounds r on r.game_id = g.id
    where g.daily = private.today() group by g.id),
  ranked as (
    select p.id, rank() over (order by s.value desc) as rank, p.username, p.country, p.avatar_color, p.xp, s.value
    from score s join public.profiles p on p.id = s.user_id
    where s.finished and p.visibility = 'public'),
  listed as (
    select r.id, r.rank, r.username, jsonb_build_object('rank', r.rank, 'username', r.username, 'country', r.country,
      'avatarColor', r.avatar_color, 'xp', r.xp, 'value', r.value) as entry
    from ranked r)
  select jsonb_build_object(
    'day', private.today(),
    'places', case when auth.uid() is null then (
      select jsonb_agg(d.location_id order by d.n) from private.daily_places d where d.day = private.today() and d.n <= 5) end,
    'mine', (select jsonb_build_object('finished', s.finished, 'score', coalesce(s.value, 0), 'streets', s.streets)
      from score s where s.user_id = auth.uid()),
    'board', jsonb_build_object(
      'entries', (select coalesce(jsonb_agg(t.entry order by t.rank, lower(t.username)), '[]')
        from (select * from listed l order by l.rank, lower(l.username) limit 100) t),
      'me', (select l.entry from listed l where l.id = auth.uid()),
      'total', (select count(*) from listed),
      'minimum', 1)) into result;
  return result;
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.start_daily(), public.daily_challenge() from public, anon, authenticated;
grant execute on function public.start_daily() to authenticated;
grant execute on function public.daily_challenge() to anon, authenticated;
