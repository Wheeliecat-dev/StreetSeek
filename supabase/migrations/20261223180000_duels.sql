-- Private duels: two players, the same five streets, one clock.
--
-- Clients ask for the state about once a second. Every request moves the duel
-- on when it is due, so there is no background job and no client decides when
-- a street starts, ends or what it scores. All rows stay in the private
-- schema: a player only ever sees what private.duel_view() shows.

create table private.duels (
  id uuid primary key default gen_random_uuid(),
  -- Rematches have no code: only the same two players can enter.
  code text unique,
  series uuid not null default gen_random_uuid(),
  match int not null default 1,
  best_of int not null check (best_of in (1, 3)),
  mode text not null check (mode in ('world', 'europe', 'no-move', 'nmpz')),
  seconds int not null check (seconds in (30, 60, 90, 120, 180, 300)),
  host uuid references public.profiles on delete set null,
  guest uuid references public.profiles on delete set null,
  host_game uuid references private.games on delete set null,
  guest_game uuid references private.games on delete set null,
  host_seen timestamptz not null default clock_timestamp(),
  guest_seen timestamptz not null default clock_timestamp(),
  replacements int not null default 0,
  created_at timestamptz not null default clock_timestamp(),
  started_at timestamptz,
  finished_at timestamptz,
  ended text check (ended in ('played', 'forfeit', 'abandoned')),
  winner text check (winner in ('host', 'guest', 'draw')),
  next uuid references private.duels on delete set null
);
create index duels_host on private.duels (host, created_at);
create index duels_guest on private.duels (guest, created_at);
create index duels_series on private.duels (series);

create table private.duel_rounds (
  duel uuid not null references private.duels on delete cascade,
  n int not null,
  location_id text references private.locations on delete set null,
  issued_at timestamptz not null default clock_timestamp(),
  starts_at timestamptz,
  resolved_at timestamptz,
  -- Which sides have the panorama on screen, and which are done with the result.
  loaded text[] not null default '{}',
  continued text[] not null default '{}',
  primary key (duel, n)
);

/** Guesses wait here, and only become part of a player's history once the street is over for both. */
create table private.duel_guesses (
  duel uuid not null,
  n int not null,
  side text not null check (side in ('host', 'guest')),
  latitude float8 not null check (latitude between -90 and 90),
  longitude float8 not null check (longitude between -180 and 180),
  submitted_at timestamptz not null default clock_timestamp(),
  primary key (duel, n, side),
  foreign key (duel, n) references private.duel_rounds on delete cascade
);

alter table private.games add column duel uuid references private.duels on delete set null;
create index games_duel on private.games (duel);

-- Leaderboards stay about solo games. Two friends can agree on anything in a private room.
do $migration$
declare
  before constant text := pg_get_functiondef('private.leaderboard_scores(text,text,timestamptz,text,int)'::regprocedure);
  after constant text := replace(before, 'where not g.imported and', 'where not g.imported and g.duel is null and');
begin
  if after = before then raise exception 'leaderboard_scores has changed'; end if;
  execute after;
end $migration$;

-- ---------------------------------------------------------------- internals

/** Locks and returns a duel the caller takes part in. */
create function private.own_duel(p_duel uuid) returns private.duels
language plpgsql volatile set search_path = '' as $$
declare
  player uuid := private.require_user();
  own private.duels;
begin
  select * into own from private.duels d where d.id = p_duel and player in (d.host, d.guest) for update;
  if own.id is null then raise exception 'Duel not found'; end if;
  return own;
end $$;

create function private.side_of(d private.duels) returns text
language sql stable set search_path = '' as $$ select case when d.host = auth.uid() then 'host' else 'guest' end $$;

create function private.series_wins(p_series uuid, p_user uuid) returns int
language sql stable set search_path = '' as $$
  select count(*)::int from private.duels d
  where d.series = p_series and (d.winner = 'host' and d.host = p_user or d.winner = 'guest' and d.guest = p_user)
$$;

/** Best of three ends at two wins, after three matches, or when somebody walks out. */
create function private.series_over(d private.duels) returns boolean
language sql stable set search_path = '' as $$
  select d.ended is not null and (d.best_of = 1 or d.ended <> 'played' or d.match >= 3
    or 2 in (private.series_wins(d.series, d.host), private.series_wins(d.series, d.guest)))
$$;

create function private.duel_total(p_game uuid) returns int
language sql stable set search_path = '' as $$
  select coalesce(sum(r.score), 0)::int from private.rounds r where r.game_id = p_game
$$;

/** Two players are in, so the match starts. */
create function private.begin_duel(p_duel uuid, p_guest uuid) returns void
language plpgsql volatile set search_path = '' as $$
declare
  own private.duels;
  host_row uuid;
  guest_row uuid;
begin
  select * into strict own from private.duels where id = p_duel;
  insert into private.games (user_id, mode, duel) values (own.host, own.mode, own.id) returning id into host_row;
  insert into private.games (user_id, mode, duel) values (p_guest, own.mode, own.id) returning id into guest_row;
  update private.duels set guest = p_guest, host_game = host_row, guest_game = guest_row,
    started_at = clock_timestamp(), host_seen = clock_timestamp(), guest_seen = clock_timestamp()
  where id = own.id;
end $$;

/** Adds the next street. Both histories are avoided where possible, as in solo games. */
create function private.issue_duel_round(d private.duels, p_n int) returns void
language plpgsql volatile set search_path = '' as $$
declare
  game private.games;
  place private.locations;
begin
  select * into game from private.games
  where id = case when d.host_game is null or p_n % 2 = 0 then coalesce(d.guest_game, d.host_game) else d.host_game end;
  place := private.pick_location(game);
  insert into private.duel_rounds (duel, n, location_id) values (d.id, p_n, place.id);
end $$;

create function private.finish_duel(d private.duels, p_ended text, p_winner text) returns void
language sql volatile set search_path = '' as $$
  update private.duels set finished_at = clock_timestamp(), ended = p_ended, winner = p_winner where id = d.id
$$;

/** Judges both guesses at once and writes them to the players' own histories. */
create function private.resolve_duel_round(d private.duels, r private.duel_rounds) returns void
language plpgsql volatile set search_path = '' as $$
declare
  totals int[2];
begin
  insert into private.rounds (game_id, n, location_id, country, issued_at, ready_at, submitted_at,
    guess_latitude, guess_longitude, guess_country, km, score, correct, ms)
  select s.game, r.n, l.id, l.country, r.starts_at, r.starts_at, coalesce(g.submitted_at, r.starts_at + d.seconds * interval '1 second'),
    g.latitude, g.longitude, c.guessed, k.km, coalesce(round(5000 * exp(-k.km / 2000)), 0),
    c.guessed is not distinct from l.country,
    coalesce(greatest(0, least(d.seconds, extract(epoch from g.submitted_at - r.starts_at))), d.seconds)::float8 * 1000
  from (values ('host', d.host_game), ('guest', d.guest_game)) s(side, game)
    join private.locations l on l.id = r.location_id
    left join private.duel_guesses g on g.duel = d.id and g.n = r.n and g.side = s.side,
    lateral (select private.country_at(g.latitude, g.longitude) as guessed) c,
    lateral (select private.distance_km(g.latitude, g.longitude, l.latitude, l.longitude) as km) k
  where s.game is not null;
  update private.duel_rounds set resolved_at = clock_timestamp() where duel = d.id and n = r.n;

  if r.n >= 5 then
    totals := array[private.duel_total(d.host_game), private.duel_total(d.guest_game)];
    perform private.finish_duel(d, 'played', case
      when totals[1] > totals[2] then 'host' when totals[1] < totals[2] then 'guest' else 'draw' end);
    update private.games set finished = true where id in (d.host_game, d.guest_game);
  end if;
  perform private.award(g.user_id) from private.games g where g.id in (d.host_game, d.guest_game) order by g.user_id;
end $$;

/**
 * Notes that the caller is here and takes at most one step that is due.
 * Someone who is gone for 90 seconds loses the match.
 */
create function private.advance_duel(d private.duels, p_side text) returns void
language plpgsql volatile set search_path = '' as $$
declare
  moment timestamptz := clock_timestamp();
  gone constant interval := '90 seconds';
  my_seen timestamptz := case p_side when 'host' then d.host_seen else d.guest_seen end;
  other_seen timestamptz := case p_side when 'host' then d.guest_seen else d.host_seen end;
  r private.duel_rounds;
begin
  if d.finished_at is not null then return; end if;
  if d.started_at is not null and other_seen < moment - gone then
    if my_seen < moment - gone then
      perform private.finish_duel(d, 'abandoned', null);
    else
      perform private.finish_duel(d, 'forfeit', p_side);
    end if;
    return;
  end if;
  if my_seen < moment - interval '3 seconds' then
    update private.duels set
      host_seen = case p_side when 'host' then moment else host_seen end,
      guest_seen = case p_side when 'guest' then moment else guest_seen end
    where id = d.id;
  end if;
  if d.started_at is null then return; end if;

  select * into r from private.duel_rounds x where x.duel = d.id order by x.n desc limit 1;
  if r.n is null then
    perform private.issue_duel_round(d, 1);
  elsif r.resolved_at is not null then
    if cardinality(r.continued) = 2 or r.resolved_at < moment - interval '20 seconds' then
      perform private.issue_duel_round(d, r.n + 1);
    end if;
  elsif r.starts_at is null then
    -- Both see the street before the clock starts, unless one takes too long to load it.
    if cardinality(r.loaded) = 2 or r.issued_at < moment - interval '25 seconds' then
      update private.duel_rounds set starts_at = moment + interval '3 seconds' where duel = d.id and n = r.n;
    end if;
  -- Two seconds of grace for a guess that is still on its way.
  elsif moment > r.starts_at + (d.seconds + 2) * interval '1 second'
    or (select count(*) from private.duel_guesses g where g.duel = d.id and g.n = r.n) = 2 then
    perform private.resolve_duel_round(d, r);
  end if;
end $$;

create function private.duel_player(p_user uuid, p_game uuid, p_series uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('username', p.username, 'avatarColor', p.avatar_color, 'xp', p.xp,
    'total', private.duel_total(p_game), 'wins', private.series_wins(p_series, p.id))
  from public.profiles p where p.id = p_user
$$;

create function private.epoch_ms(t timestamptz) returns float8
language sql immutable set search_path = '' as $$ select floor(extract(epoch from t) * 1000)::float8 $$;

/** Everything one player may know right now. Streets still being played show no location and no guess of the other. */
create function private.duel_view(p_duel uuid, p_side text) returns jsonb
language sql stable set search_path = '' as $$
  with
    d as (select * from private.duels where id = p_duel),
    seat as (
      select d.*, case p_side when 'host' then host else guest end as my_id,
        case p_side when 'host' then guest else host end as other_id,
        case p_side when 'host' then host_game else guest_game end as my_game,
        case p_side when 'host' then guest_game else host_game end as other_game,
        case p_side when 'host' then guest_seen else host_seen end as other_seen,
        case p_side when 'host' then 'guest' else 'host' end as other_side
      from d),
    result as (
      select r.game_id, r.n, jsonb_build_object(
        'guess', case when r.guess_latitude is not null then
          jsonb_build_object('lat', r.guess_latitude, 'lng', r.guess_longitude, 'country', r.guess_country) end,
        'km', r.km, 'score', r.score, 'correct', r.correct, 'ms', r.ms) as value
      from private.rounds r where r.game_id in (select my_game from seat union all select other_game from seat))
  select jsonb_build_object(
    'id', s.id, 'code', s.code, 'mode', s.mode, 'seconds', s.seconds, 'bestOf', s.best_of, 'match', s.match,
    'now', private.epoch_ms(clock_timestamp()),
    'status', case when s.finished_at is not null then 'finished' when s.started_at is not null then 'playing' else 'waiting' end,
    'ended', s.ended,
    'result', case when s.winner = 'draw' then 'draw' when s.winner = p_side then 'won' when s.winner is not null then 'lost' end,
    'seriesOver', private.series_over(d),
    'me', private.duel_player(s.my_id, s.my_game, s.series),
    'opponent', private.duel_player(s.other_id, s.other_game, s.series),
    'opponentAway', s.finished_at is null and s.started_at is not null and s.other_seen < clock_timestamp() - interval '12 seconds',
    'rounds', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'n', r.n, 'locationId', r.location_id, 'heading', l.heading,
        'startsAt', private.epoch_ms(r.starts_at),
        'endsAt', private.epoch_ms(r.starts_at + s.seconds * interval '1 second'),
        'guessed', exists (select 1 from private.duel_guesses g where g.duel = r.duel and g.n = r.n and g.side = p_side),
        'opponentGuessed', exists (select 1 from private.duel_guesses g where g.duel = r.duel and g.n = r.n and g.side = s.other_side),
        'continued', p_side = any (r.continued),
        'opponentContinued', s.other_side = any (r.continued),
        'nextAt', private.epoch_ms(r.resolved_at + interval '20 seconds'),
        'location', case when r.resolved_at is not null then jsonb_build_object(
          'id', l.id, 'country', l.country, 'place', l.place, 'latitude', l.latitude, 'longitude', l.longitude,
          'heading', l.heading, 'difficulty', l.difficulty) end,
        'mine', (select x.value from result x where x.game_id = s.my_game and x.n = r.n),
        'theirs', (select x.value from result x where x.game_id = s.other_game and x.n = r.n)
      ) order by r.n), '[]')
      from private.duel_rounds r left join private.locations l on l.id = r.location_id where r.duel = s.id),
    'next', (
      select jsonb_build_object('id', x.id, 'joined', coalesce(s.my_id in (x.host, x.guest), false)) from private.duels x where x.id = s.next))
  from seat s, d
$$;

/** Ends every call: moves the duel on and shows the result. */
create function private.duel_reply(p_duel uuid) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
begin
  perform private.advance_duel(own, private.side_of(own));
  return private.duel_view(p_duel, private.side_of(own));
end $$;

-- ---------------------------------------------------------------- API

/** Opens a room and returns its id. Any earlier room the player left open is closed. */
create function public.create_duel(p_mode text, p_seconds int default 90, p_best_of int default 1) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  room text;
  created uuid;
begin
  perform 1 from public.profiles where id = player for update;
  if (select count(*) from private.duels where host = player and created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Too many duels in a short time. Wait a few minutes.';
  end if;
  delete from private.duels where started_at is null and (host = player or created_at < now() - interval '1 day');
  loop
    -- gen_random_uuid is a secure source, random() is not.
    select string_agg(substr(alphabet, 1 + get_byte(uuid_send(gen_random_uuid()), 0) % length(alphabet), 1), '')
      into room from generate_series(1, 6);
    insert into private.duels (code, mode, seconds, best_of, host) values (room, p_mode, p_seconds, p_best_of, player)
    on conflict (code) do nothing returning id into created;
    exit when created is not null;
  end loop;
  return created;
end $$;

/** Enters a room by its code, or returns to it. */
create function public.join_duel(p_code text) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  own private.duels;
begin
  select * into own from private.duels
  where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) for update;
  if player in (own.host, own.guest) then return own.id; end if;
  if own.id is null or own.finished_at is not null then raise exception 'There is no open room with this code'; end if;
  if own.started_at is not null then raise exception 'This room is full'; end if;
  if own.host_seen < now() - interval '90 seconds' then raise exception 'The other player has left this room'; end if;
  perform private.begin_duel(own.id, player);
  return own.id;
end $$;

create function public.duel_state(p_duel uuid) returns jsonb
language sql volatile security definer set search_path = '' as $$ select private.duel_reply(p_duel) $$;

/** The panorama is on screen. The clock starts when both players say so. */
create function public.duel_loaded(p_duel uuid, p_n int, p_location text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare own private.duels := private.own_duel(p_duel);
begin
  update private.duel_rounds set loaded = array_append(loaded, private.side_of(own))
  where duel_rounds.duel = p_duel and n = p_n and location_id = p_location and starts_at is null
    and not private.side_of(own) = any (loaded);
  return private.duel_reply(p_duel);
end $$;

/** Swaps a street that does not load, for both players and only before the clock starts. */
create function public.duel_replace(p_duel uuid, p_n int, p_location text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
  game private.games;
  place private.locations;
begin
  if own.finished_at is null and own.replacements < 6 and exists (
    select 1 from private.duel_rounds r
    where r.duel = p_duel and r.n = p_n and r.location_id = p_location and r.starts_at is null)
  then
    select * into game from private.games where id = coalesce(own.host_game, own.guest_game);
    place := private.pick_location(game);
    if place.id is distinct from p_location then
      update private.duel_rounds set location_id = place.id, loaded = '{}', issued_at = clock_timestamp()
      where duel_rounds.duel = p_duel and n = p_n;
    end if;
    update private.duels set replacements = replacements + 1 where id = p_duel;
  end if;
  return private.duel_reply(p_duel);
end $$;

/** One guess per street, inside the time limit, never changed afterwards. */
create function public.duel_guess(p_duel uuid, p_n int, p_latitude float8, p_longitude float8) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
  r private.duel_rounds;
begin
  if p_latitude is null or p_longitude is null
    or p_latitude not between -90 and 90 or p_longitude not between -180 and 180 then
    raise exception 'Invalid guess';
  end if;
  select * into r from private.duel_rounds x where x.duel = p_duel and x.n = p_n;
  if own.finished_at is null and r.resolved_at is null and clock_timestamp() >= r.starts_at
    and clock_timestamp() <= r.starts_at + (own.seconds + 2) * interval '1 second'
  then
    insert into private.duel_guesses (duel, n, side, latitude, longitude)
    values (p_duel, p_n, private.side_of(own), p_latitude, p_longitude) on conflict do nothing;
  end if;
  return private.duel_reply(p_duel);
end $$;

/** Done looking at the result. The next street comes when both are, or after 20 seconds. */
create function public.duel_continue(p_duel uuid, p_n int) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare own private.duels := private.own_duel(p_duel);
begin
  update private.duel_rounds set continued = array_append(continued, private.side_of(own))
  where duel_rounds.duel = p_duel and n = p_n and resolved_at is not null
    and not private.side_of(own) = any (continued);
  return private.duel_reply(p_duel);
end $$;

/** Closes a room nobody joined, or gives up a match that is being played. */
create function public.leave_duel(p_duel uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare own private.duels := private.own_duel(p_duel);
begin
  if own.started_at is null then
    delete from private.duels where id = p_duel;
  elsif own.finished_at is null then
    perform private.finish_duel(own, 'forfeit', case private.side_of(own) when 'host' then 'guest' else 'host' end);
  end if;
end $$;

/** The next match of a best of three, or a rematch. The first to ask waits, the second starts it. */
create function public.duel_again(p_duel uuid) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
  following private.duels;
  over boolean := private.series_over(own);
  player uuid := auth.uid();
begin
  if own.finished_at is null then raise exception 'This match is not over yet'; end if;
  if own.host is null or own.guest is null then raise exception 'The other player is gone'; end if;
  select * into following from private.duels where id = own.next for update;
  if following.id is not null then
    if following.started_at is null and following.host <> player then
      if following.host_seen < now() - interval '90 seconds' then raise exception 'The other player has left'; end if;
      perform private.begin_duel(following.id, player);
    end if;
    return following.id;
  end if;
  insert into private.duels (series, match, best_of, mode, seconds, host)
  values (case when over then gen_random_uuid() else own.series end, case when over then 1 else own.match + 1 end,
    own.best_of, own.mode, own.seconds, player)
  returning * into following;
  update private.duels set next = following.id where id = p_duel;
  return following.id;
end $$;

/** The player's own record, last matches, and a match they can still return to. */
create function public.my_duels() returns jsonb
language sql stable security definer set search_path = '' as $$
  with mine as (
    select d.*, case when d.host = u.id then 'host' else 'guest' end as side
    from (select private.require_user() as id) u join private.duels d on u.id in (d.host, d.guest)
    where d.started_at is not null),
  done as (
    select m.*, case when winner = 'draw' then 'draw' when winner = side then 'won' else 'lost' end as result
    from mine m where m.winner is not null)
  select jsonb_build_object(
    'won', (select count(*) from done where result = 'won'),
    'lost', (select count(*) from done where result = 'lost'),
    'drawn', (select count(*) from done where result = 'draw'),
    'active', (
      select id from mine where finished_at is null
        and least(host_seen, guest_seen) > now() - interval '90 seconds' order by started_at desc limit 1),
    'recent', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'at', t.started_at, 'mode', t.mode, 'result', t.result, 'ended', t.ended,
        'opponent', (select username from public.profiles where id = case t.side when 'host' then t.guest else t.host end),
        'mine', private.duel_total(case t.side when 'host' then t.host_game else t.guest_game end),
        'theirs', private.duel_total(case t.side when 'host' then t.guest_game else t.host_game end)
      ) order by t.started_at desc), '[]')
      from (select * from done order by started_at desc limit 10) t))
$$;

revoke execute on all functions in schema private from public, anon, authenticated;
do $grants$
declare fn regprocedure;
begin
  for fn in select p.oid from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in ('create_duel', 'join_duel', 'duel_state',
      'duel_loaded', 'duel_replace', 'duel_guess', 'duel_continue', 'leave_duel', 'duel_again', 'my_duels')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end $grants$;
