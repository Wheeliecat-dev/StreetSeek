-- Rooms for up to five players.
--
-- The host opens a room, friends gather in it, and the match starts when the room
-- is full or when the host says so. Ranked matches and rematches of two people are
-- rooms for two, so they start as soon as the second player is in.
--
-- The first two players keep their columns in private.duels, as in every earlier
-- match. private.seats() shows them and the others as rows, and all rules use that.

alter table private.duels
  -- How many players the room takes.
  add column size int not null default 2 check (size between 2 and 5),
  -- Sides that walked out or were away for too long.
  add column gone text[] not null default '{}',
  -- Who shares the first place when the winner is 'draw'. Null in matches from before: both.
  add column tied text[],
  drop constraint duels_winner_check,
  add constraint duels_winner_check check (winner in ('host', 'guest', 'third', 'fourth', 'fifth', 'draw'));
alter table private.duel_guesses drop constraint duel_guesses_side_check, add constraint duel_guesses_side_check
  check (side in ('host', 'guest', 'third', 'fourth', 'fifth'));

/** Players who are in a room that has not started. The host is not listed. */
create table private.duel_lobby (
  duel uuid not null references private.duels on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  joined_at timestamptz not null default clock_timestamp(),
  seen timestamptz not null default clock_timestamp(),
  primary key (duel, user_id)
);
create index duel_lobby_user on private.duel_lobby (user_id);

/** The third to fifth player of a match. */
create table private.duel_seats (
  duel uuid not null references private.duels on delete cascade,
  side text not null check (side in ('third', 'fourth', 'fifth')),
  user_id uuid references public.profiles on delete set null,
  game uuid references private.games on delete set null,
  seen timestamptz not null default clock_timestamp(),
  primary key (duel, side)
);
create index duel_seats_user on private.duel_seats (user_id);

-- ---------------------------------------------------------------- who plays

/** Everybody in a match. A player without an account any more has no user_id. */
create function private.seats(d private.duels)
returns table (place int, side text, user_id uuid, game uuid, seen timestamptz, present boolean)
language sql stable set search_path = '' as $$
  select s.place, s.side, s.user_id, s.game, s.seen, s.side <> all (d.gone)
  from (
    select 1, 'host', d.host, d.host_game, d.host_seen
    union all select 2, 'guest', d.guest, d.guest_game, d.guest_seen
    union all select array_position(array['third', 'fourth', 'fifth'], x.side) + 2, x.side, x.user_id, x.game, x.seen
      from private.duel_seats x where x.duel = d.id) s(place, side, user_id, game, seen)
  where d.started_at is not null
$$;

/** Every match and room a player is in, or was in. */
create function private.duels_of(p_user uuid) returns setof uuid
language sql stable set search_path = '' as $$
  select id from private.duels where host = p_user
  union select id from private.duels where guest = p_user
  union select duel from private.duel_seats where user_id = p_user
  union select duel from private.duel_lobby where user_id = p_user
$$;

/** Locks and returns a duel the caller takes part in. */
create or replace function private.own_duel(p_duel uuid) returns private.duels
language plpgsql volatile set search_path = '' as $$
declare
  player uuid := private.require_user();
  own private.duels;
begin
  select * into own from private.duels d where d.id = p_duel for update;
  if own.id is null or not (coalesce(player in (own.host, own.guest), false)
    or exists (select 1 from private.duel_seats s where s.duel = p_duel and s.user_id = player)
    or exists (select 1 from private.duel_lobby l where l.duel = p_duel and l.user_id = player))
  then
    raise exception 'Duel not found';
  end if;
  return own;
end $$;

/** The caller's side, or null in a room that has not started, for everybody but the host. */
create or replace function private.side_of(d private.duels) returns text
language sql stable set search_path = '' as $$
  select case when d.host = auth.uid() then 'host' when d.guest = auth.uid() then 'guest'
    else (select s.side from private.duel_seats s where s.duel = d.id and s.user_id = auth.uid()) end
$$;

/** How a match ended for one side, or null when nobody won. */
create function private.outcome(d private.duels, p_side text) returns text
language sql stable set search_path = '' as $$
  select case when d.winner = p_side then 'won'
    when d.winner = 'draw' and (d.tied is null or p_side = any (d.tied)) then 'draw'
    when d.winner is not null then 'lost' end
$$;

create or replace function private.series_wins(p_series uuid, p_user uuid) returns int
language sql stable set search_path = '' as $$
  select count(*)::int from private.duels d, private.seats(d) s
  where d.series = p_series and s.side = d.winner and s.user_id = p_user
$$;

create or replace function private.series_over(d private.duels) returns boolean
language sql stable set search_path = '' as $$
  select d.ended is not null and (d.best_of = 1 or d.ended <> 'played' or d.match >= 3
    or exists (select 1 from private.seats(d) s where private.series_wins(d.series, s.user_id) >= 2))
$$;

create or replace function private.side_total(d private.duels, p_side text) returns int
language sql stable set search_path = '' as $$
  select case when private.quiz_pool(d.mode) is null
    then private.duel_total((select s.game from private.seats(d) s where s.side = p_side))
    else (select coalesce(sum(g.score), 0)::int from private.duel_guesses g where g.duel = d.id and g.side = p_side) end
$$;

-- ---------------------------------------------------------------- playing

/** Everybody in the room takes a seat, in the order they came, and the match starts. */
create function private.start_room(p_duel uuid) returns void
language plpgsql volatile set search_path = '' as $$
declare
  own private.duels;
  players uuid[];
  created uuid;
begin
  select array_agg(l.user_id order by l.joined_at) into players from private.duel_lobby l where l.duel = p_duel;
  perform private.begin_duel(p_duel, players[1]);
  select * into strict own from private.duels where id = p_duel;
  for i in 2..cardinality(players) loop
    created := null;
    if private.quiz_pool(own.mode) is null then
      insert into private.games (user_id, mode, duel) values (players[i], own.mode, own.id) returning id into created;
    end if;
    insert into private.duel_seats (duel, side, user_id, game)
    values (p_duel, (array['third', 'fourth', 'fifth'])[i - 1], players[i], created);
  end loop;
  delete from private.duel_lobby where duel = p_duel;
end $$;

/** Puts a player in a room, which starts the match when it is full. */
create function private.enter_room(p_duel uuid, p_player uuid) returns void
language plpgsql volatile set search_path = '' as $$
begin
  -- Somebody who closed the page does not keep a place.
  delete from private.duel_lobby where user_id = p_player and duel <> p_duel
    or duel = p_duel and seen < now() - interval '90 seconds';
  insert into private.duel_lobby (duel, user_id) values (p_duel, p_player) on conflict do nothing;
  if (select count(*) + 1 >= d.size from private.duel_lobby l, private.duels d where l.duel = p_duel and d.id = p_duel group by d.size) then
    perform private.start_room(p_duel);
  end if;
end $$;

/** The game whose player's history the next street avoids. The players take turns. */
create function private.drawing_game(d private.duels, p_n int) returns private.games
language sql stable set search_path = '' as $$
  with playing as (
    select s.game, row_number() over (order by s.place) - 1 as i, count(*) over () as players
    from private.seats(d) s where s.present and s.game is not null)
  select g from playing p join private.games g on g.id = p.game where p.i = (p_n - 1) % p.players
$$;

/** The most points win. Somebody who left cannot win any more. */
create function private.decide_duel(d private.duels) returns void
language plpgsql volatile set search_path = '' as $$
declare
  best text[];
begin
  select array_agg(x.side) into best from (
    select s.side, rank() over (order by private.side_total(d, s.side) desc) as place
    from private.seats(d) s where s.present) x
  where x.place = 1;
  if cardinality(best) > 1 then update private.duels set tied = best where id = d.id; end if;
  perform private.finish_duel(d, 'played', case when cardinality(best) = 1 then best[1] else 'draw' end);
end $$;

/** Judges all guesses at once and writes them to the players' own histories. */
create or replace function private.resolve_duel_round(d private.duels, r private.duel_rounds) returns void
language plpgsql volatile set search_path = '' as $$
begin
  insert into private.rounds (game_id, n, location_id, country, issued_at, ready_at, submitted_at,
    guess_latitude, guess_longitude, guess_country, km, score, correct, ms)
  select s.game, r.n, l.id, l.country, r.starts_at, r.starts_at, coalesce(g.submitted_at, private.round_deadline(d, r)),
    g.latitude, g.longitude, c.guessed, k.km, coalesce(round(5000 * exp(-k.km / 2000)), 0),
    c.guessed is not distinct from l.country,
    coalesce(greatest(0, least(d.seconds, extract(epoch from g.submitted_at - r.starts_at))), extract(epoch from private.round_deadline(d, r) - r.starts_at))::float8 * 1000
  from private.seats(d) s
    join private.locations l on l.id = r.location_id
    left join private.duel_guesses g on g.duel = d.id and g.n = r.n and g.side = s.side,
    lateral (select private.country_at(g.latitude, g.longitude) as guessed) c,
    lateral (select private.distance_km(g.latitude, g.longitude, l.latitude, l.longitude) as km) k
  where s.game is not null and s.present;
  update private.duel_rounds set resolved_at = clock_timestamp() where duel = d.id and n = r.n;

  if r.n >= 5 then
    perform private.decide_duel(d);
    update private.games set finished = true where id in (select s.game from private.seats(d) s where s.present);
  end if;
  perform private.award(s.user_id) from private.seats(d) s
  where s.game is not null and s.user_id is not null and s.present
    and not exists (select 1 from private.bots b where b.id = s.user_id) order by s.user_id;
end $$;

/** Takes sides out of a match. The last one who stays wins. Returns the duel as it is now. */
create function private.walk_out(d private.duels, p_sides text[]) returns private.duels
language plpgsql volatile set search_path = '' as $$
declare
  staying text[];
begin
  update private.duels set gone = gone || p_sides where id = d.id returning * into d;
  staying := array(select s.side from private.seats(d) s where s.present);
  if cardinality(staying) < 2 then
    perform private.finish_duel(d, case when cardinality(staying) = 1 then 'forfeit' else 'abandoned' end, staying[1]);
    select * into d from private.duels where id = d.id;
  end if;
  return d;
end $$;

/**
 * Notes that the caller is here and takes at most one step that is due.
 * Someone who is gone for 90 seconds is out of the match.
 */
create or replace function private.advance_duel(d private.duels, p_side text) returns void
language plpgsql volatile set search_path = '' as $$
declare
  moment timestamptz := clock_timestamp();
  away constant interval := '90 seconds';
  my_seen timestamptz;
  late text[];
  playing text[];
  r private.duel_rounds;
begin
  if d.finished_at is not null or p_side = any (d.gone) then return; end if;
  if d.started_at is null then
    if p_side = 'host' then update private.duels set host_seen = moment where id = d.id and host_seen < moment - interval '3 seconds';
    else update private.duel_lobby set seen = moment where duel = d.id and user_id = auth.uid() and seen < moment - interval '3 seconds'; end if;
    return;
  end if;

  select s.seen into my_seen from private.seats(d) s where s.side = p_side;
  playing := array(select s.side from private.seats(d) s where s.present);
  late := array(select s.side from private.seats(d) s where s.present and s.seen < moment - away);
  if p_side = any (late) then
    -- A bot is always there, so it wins from a player who was away. If everybody was away, nobody wins.
    if d.guest_seen = 'infinity' or late @> playing then
      perform private.walk_out(d, late);
      return;
    end if;
  elsif cardinality(late) > 0 then
    d := private.walk_out(d, late);
    if d.finished_at is not null then return; end if;
    playing := array(select s.side from private.seats(d) s where s.present);
  end if;
  if my_seen < moment - interval '3 seconds' then
    update private.duels set
      host_seen = case p_side when 'host' then moment else host_seen end,
      guest_seen = case p_side when 'guest' then moment else guest_seen end
    where id = d.id and p_side in ('host', 'guest');
    update private.duel_seats set seen = moment where duel = d.id and side = p_side;
  end if;
  perform private.move_bot(d);

  select * into r from private.duel_rounds x where x.duel = d.id order by x.n desc limit 1;
  if r.n is null then
    perform private.issue_duel_round(d, 1);
  elsif r.resolved_at is not null then
    if r.continued @> playing or r.resolved_at < moment - interval '20 seconds' then
      perform private.issue_duel_round(d, r.n + 1);
    end if;
  elsif r.starts_at is null then
    -- Everybody sees the street before the clock starts, unless somebody takes too long to load it.
    if r.loaded @> playing or r.issued_at < moment - interval '25 seconds' then
      update private.duel_rounds set starts_at = moment + interval '3 seconds' where duel = d.id and n = r.n;
    end if;
  -- Two seconds of grace for a guess that is still on its way.
  elsif moment > private.round_deadline(d, r) + interval '2 seconds'
    or array(select g.side from private.duel_guesses g where g.duel = d.id and g.n = r.n) @> playing then
    if r.country is not null then perform private.resolve_quiz_round(d, r);
    else perform private.resolve_duel_round(d, r); end if;
  end if;
end $$;

-- ---------------------------------------------------------------- what players see

/** What one side did on a street or question that is over, or null. */
create function private.side_result(d private.duels, r private.duel_rounds, p_side text, p_game uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce((
    select jsonb_build_object(
      'guess', case when x.guess_latitude is not null then
        jsonb_build_object('lat', x.guess_latitude, 'lng', x.guess_longitude, 'country', x.guess_country) end,
      'km', x.km, 'score', x.score, 'correct', x.correct, 'ms', x.ms)
    from private.rounds x where x.game_id = p_game and x.n = r.n), private.quiz_result(d, r, p_side))
$$;

/** Everybody in the match or the room, as the players see them. */
create function private.duel_people(d private.duels)
returns table (place int, side text, user_id uuid, game uuid, shown jsonb)
language sql stable set search_path = '' as $$
  with people as (
    select s.place, s.side, s.user_id, s.game, s.seen, s.present from private.seats(d) s
    union all
    select 1, 'host', d.host, null, d.host_seen, true where d.started_at is null
    union all
    select 1 + row_number() over (order by l.joined_at)::int, null, l.user_id, null, l.seen, true
    from private.duel_lobby l where l.duel = d.id and l.seen > now() - interval '90 seconds')
  select p.place, p.side, p.user_id, p.game,
    -- Null for a deleted account.
    private.duel_player(p.user_id, p.game, d.series) || jsonb_build_object(
      'total', private.side_total(d, p.side),
      'character', (select f.character from public.profiles f where f.id = p.user_id),
      'rating', case p.side when 'host' then d.host_rating when 'guest' then d.guest_rating end,
      'left', not p.present,
      'away', p.present and d.finished_at is null and d.started_at is not null and p.seen < clock_timestamp() - interval '12 seconds')
  from people p
$$;

/** Whether a player can go on to the next match or a rematch. After a match that was played out, only those who stayed can. */
create function private.can_go_on(d private.duels, p_user uuid) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(d.finished_at is not null and not d.ranked and count(*) >= 2 and bool_or(s.user_id = p_user), false)
  from private.seats(d) s where s.user_id is not null and (s.present or d.ended <> 'played')
$$;

/**
 * Everything one player may know right now. Streets still being played show no location and no guess of the others.
 * `rivals` in a round has the same order as `others`. For somebody who left, the match is over.
 *
 * `opponent`, `opponentAway`, `opponentGuessed`, `opponentContinued` and `theirs` are about the first of the
 * others. Only pages opened before there were rooms for five use them.
 */
create or replace function private.duel_view(p_duel uuid, p_side text) returns jsonb
language sql stable set search_path = '' as $$
  with
    d as (select x as row from private.duels x where x.id = p_duel),
    people as materialized (select p.* from d, private.duel_people(d.row) p),
    me as (select * from people where user_id = auth.uid()),
    others as materialized (select * from people where user_id is distinct from auth.uid()),
    rounds as (
      select r.n, jsonb_build_object(
        'n', r.n, 'locationId', coalesce(r.country, r.location_id), 'heading', l.heading, 'to', r.country_to,
        'startsAt', private.epoch_ms(r.starts_at),
        'endsAt', private.epoch_ms(private.round_deadline(d.row, r)),
        'guessed', exists (select 1 from private.duel_guesses g where g.duel = r.duel and g.n = r.n and g.side = p_side),
        'continued', p_side = any (r.continued),
        'nextAt', private.epoch_ms(r.resolved_at + interval '20 seconds'),
        'location', case when r.resolved_at is not null then jsonb_build_object(
          'id', l.id, 'country', coalesce(r.country, l.country), 'place', coalesce(l.place, c.city),
          'latitude', coalesce(l.latitude, c.latitude), 'longitude', coalesce(l.longitude, c.longitude),
          'heading', l.heading, 'difficulty', l.difficulty, 'videoBy', l.video_by) end,
        'mine', (select private.side_result(d.row, r, p_side, me.game) from me)) as shown,
        (select coalesce(jsonb_agg(jsonb_build_object(
          'guessed', exists (select 1 from private.duel_guesses g where g.duel = r.duel and g.n = r.n and g.side = o.side),
          'continued', o.side = any (r.continued),
          'result', private.side_result(d.row, r, o.side, o.game)) order by o.place), '[]') from others o) as rivals
      from d join private.duel_rounds r on r.duel = p_duel
        left join private.locations l on l.id = r.location_id
        left join private.capitals c on c.country = r.country and (d.row).mode = 'capitals'),
    state as (select d.row, coalesce(p_side = any ((d.row).gone), false) as walked from d)
  select jsonb_build_object(
    'id', (s.row).id, 'code', (s.row).code, 'mode', (s.row).mode, 'seconds', (s.row).seconds, 'ranked', (s.row).ranked,
    'bestOf', (s.row).best_of, 'match', (s.row).match, 'size', (s.row).size, 'hosting', p_side is not distinct from 'host',
    'now', private.epoch_ms(clock_timestamp()),
    'status', case when (s.row).finished_at is not null or s.walked then 'finished'
      when (s.row).started_at is not null then 'playing' else 'waiting' end,
    'ended', case when s.walked and (s.row).ended is distinct from 'abandoned' then 'forfeit' else (s.row).ended end,
    'result', case when s.walked and (s.row).ended is null then 'lost' else private.outcome(s.row, p_side) end,
    'seriesOver', private.series_over(s.row),
    'canGoOn', private.can_go_on(s.row, auth.uid()),
    'me', (select me.shown || jsonb_build_object('ratingChange',
      case p_side when 'host' then (s.row).host_change when 'guest' then (s.row).guest_change end) from me),
    'others', (select coalesce(jsonb_agg(o.shown order by o.place), '[]') from others o),
    'opponent', (select o.shown from others o order by o.place limit 1),
    'opponentAway', coalesce((select (o.shown ->> 'away')::boolean from others o order by o.place limit 1), false),
    'rounds', (
      select coalesce(jsonb_agg(r.shown || jsonb_build_object('rivals', r.rivals,
        'opponentGuessed', coalesce(r.rivals -> 0 -> 'guessed', 'false'),
        'opponentContinued', coalesce(r.rivals -> 0 -> 'continued', 'false'),
        'theirs', r.rivals -> 0 -> 'result') order by r.n), '[]') from rounds r),
    'next', (
      select jsonb_build_object('id', x.id, 'by', (select f.username from public.profiles f where f.id = x.host),
        'joined', x.id in (select private.duels_of(auth.uid())), 'started', x.started_at is not null)
      from private.duels x where x.id = (s.row).next))
  from state s
$$;

/** Ends every call: moves the duel on and shows the result. */
create or replace function private.duel_reply(p_duel uuid) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
begin
  -- A room closes with its host.
  if own.started_at is null and own.host is distinct from auth.uid()
    and (own.host is null or own.host_seen < now() - interval '90 seconds') then
    raise exception 'Duel not found';
  end if;
  perform private.advance_duel(own, private.side_of(own));
  return private.duel_view(p_duel, private.side_of(own));
end $$;

-- ---------------------------------------------------------------- small changes

-- Each must match exactly once.
do $migration$
declare
  change record;
  before text;
begin
  for change in select * from (values
    ('private.issue_duel_round(private.duels,integer)', 'select * into game from private.games
  where id = case when d.host_game is null or p_n % 2 = 0 then coalesce(d.guest_game, d.host_game) else d.host_game end;',
      'game := private.drawing_game(d, p_n);'),
    ('public.duel_replace(uuid,integer,text)', 'select * into game from private.games where id = coalesce(own.host_game, own.guest_game);',
      'game := private.drawing_game(own, p_n);'),
    ('public.duel_replace(uuid,integer,text)', 'if own.finished_at is null and own.replacements < 6',
      'if own.finished_at is null and not private.side_of(own) = any (own.gone) and own.replacements < 6'),
    ('private.resolve_quiz_round(private.duels,private.duel_rounds)', 'totals := array[private.side_total(d, ''host''), private.side_total(d, ''guest'')];
    perform private.finish_duel(d, ''played'', case
      when totals[1] > totals[2] then ''host'' when totals[1] < totals[2] then ''guest'' else ''draw'' end);',
      'perform private.decide_duel(d);'),
    ('private.resolve_quiz_round(private.duels,private.duel_rounds)', '
  totals int[2];', ''),
    -- Only the host waits for answers, and friends only see invitations of the host.
    ('public.invite_friend(uuid,text)', 'if own.started_at is not null or own.code is null then',
      'if own.started_at is not null or own.code is null or own.host is distinct from auth.uid() then'),
    -- Matches of more than two count between two friends when one of them won.
    ('public.my_friends()', 'count(*) filter (where (d.winner = ''host'') = (d.host = player)) as won',
      'count(*) filter (where d.winner = mine.side) as won'),
    ('public.my_friends()', 'count(*) filter (where (d.winner = ''host'') <> (d.host = player)) as lost',
      'count(*) filter (where d.winner = theirs.side) as lost'),
    ('public.my_friends()', 'from private.duels d
        where d.winner in (''host'', ''guest'')
          and (d.host = player and d.guest = p.id or d.host = p.id and d.guest = player)) record',
      'from private.duels d, private.seats(d) mine, private.seats(d) theirs
        where d.id in (select private.duels_of(player) intersect select private.duels_of(p.id))
          and d.winner is not null and mine.user_id = player and theirs.user_id = p.id) record')
  ) c(fn, old, new) loop
    before := replace(pg_get_functiondef(change.fn::regprocedure), chr(13), '');
    change.old := replace(change.old, chr(13), '');
    if length(before) - length(replace(before, change.old, '')) <> length(change.old) then
      raise exception '% has changed: %', change.fn, change.old;
    end if;
    execute replace(before, change.old, change.new);
  end loop;
end $migration$;

-- ---------------------------------------------------------------- API

/** Opens a room for up to p_size players and returns its id. Any earlier room the player left open is closed. */
drop function public.create_duel(text, int, int);
create function public.create_duel(p_mode text, p_seconds int default 90, p_best_of int default 1, p_size int default 2) returns uuid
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
  delete from private.duel_lobby where user_id = player;
  loop
    -- gen_random_uuid is a secure source, random() is not.
    select string_agg(substr(alphabet, 1 + get_byte(uuid_send(gen_random_uuid()), 0) % length(alphabet), 1), '')
      into room from generate_series(1, 6);
    insert into private.duels (code, mode, seconds, best_of, host, size) values (room, p_mode, p_seconds, p_best_of, player, p_size)
    on conflict (code) do nothing returning id into created;
    exit when created is not null;
  end loop;
  return created;
end $$;

/** Enters a room by its code, or returns to it. */
create or replace function public.join_duel(p_code text) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  own private.duels;
begin
  select * into own from private.duels
  where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) for update;
  if own.id in (select private.duels_of(player)) then return own.id; end if;
  if own.id is null or own.finished_at is not null then raise exception 'There is no open room with this code'; end if;
  if own.started_at is not null then
    raise exception '%', case when own.size = 2 then 'This room is full' else 'This duel has already started' end;
  end if;
  if own.host_seen < now() - interval '90 seconds' then raise exception 'The host has left this room'; end if;
  perform private.enter_room(own.id, player);
  return own.id;
end $$;

/** The host starts the match with whoever is there. */
create function public.start_duel(p_duel uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare own private.duels := private.own_duel(p_duel);
begin
  if own.host is distinct from auth.uid() then raise exception 'Only the host can start the duel'; end if;
  if own.started_at is null then
    delete from private.duel_lobby where duel = p_duel and seen < now() - interval '90 seconds';
    if not exists (select 1 from private.duel_lobby where duel = p_duel) then raise exception 'Nobody has joined yet'; end if;
    perform private.start_room(p_duel);
  end if;
  return private.duel_reply(p_duel);
end $$;

/** Closes a room, leaves somebody else's, or gives up a match that is being played. */
create or replace function public.leave_duel(p_duel uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare own private.duels := private.own_duel(p_duel);
begin
  if own.started_at is null then
    if own.host = auth.uid() then delete from private.duels where id = p_duel;
    else delete from private.duel_lobby where duel = p_duel and user_id = auth.uid(); end if;
  elsif own.finished_at is null and not private.side_of(own) = any (own.gone) then
    perform private.walk_out(own, array[private.side_of(own)]);
  end if;
end $$;

/** The next match of a best of three, or a rematch. The first to ask opens a room, which starts when all are in or the host says so. */
create or replace function public.duel_again(p_duel uuid) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
  following private.duels;
  over boolean := private.series_over(own);
  player uuid := auth.uid();
begin
  if own.finished_at is null then raise exception 'This match is not over yet'; end if;
  if own.ranked then raise exception 'Ranked matches have no rematch'; end if;
  if (select count(*) from private.seats(own) s where s.user_id is not null) < 2 then raise exception 'The other player is gone'; end if;
  if not private.can_go_on(own, player) then raise exception 'You left this match'; end if;
  select * into following from private.duels where id = own.next for update;
  if following.id in (select private.duels_of(player)) then return following.id; end if;
  if following.started_at is not null then raise exception 'The next match has started without you'; end if;
  if following.host_seen >= now() - interval '90 seconds' then
    perform private.enter_room(following.id, player);
    return following.id;
  end if;
  -- Whoever opened it is not coming back.
  delete from private.duels where id = following.id;
  delete from private.duel_lobby where user_id = player;
  insert into private.duels (series, match, best_of, mode, seconds, host, size)
  values (case when over then gen_random_uuid() else own.series end, case when over then 1 else own.match + 1 end,
    own.best_of, own.mode, own.seconds, player,
    (select count(*) from private.seats(own) s where s.user_id is not null and (s.present or own.ended <> 'played')))
  returning * into following;
  update private.duels set next = following.id where id = p_duel;
  return following.id;
end $$;

/** The player's own record, last matches, and a match they can still return to. In a group, `opponent` is the best of the others. */
create or replace function public.my_duels() returns jsonb
language sql stable security definer set search_path = '' as $$
  with mine as (
    select d as whole, d.*, s.side, s.present, s.seen, private.outcome(d, s.side) as result
    from (select private.require_user() as id) u, private.duels d, private.seats(d) s
    where d.id in (select private.duels_of(u.id)) and s.user_id = u.id and not d.ranked),
  done as (select * from mine where winner is not null)
  select jsonb_build_object(
    'won', (select count(*) from done where result = 'won'),
    'lost', (select count(*) from done where result = 'lost'),
    'drawn', (select count(*) from done where result = 'draw'),
    'active', (
      select m.id from mine m where m.finished_at is null and m.present and m.seen > now() - interval '90 seconds'
        and exists (select 1 from private.seats(m.whole) s
          where s.side <> m.side and s.present and s.seen > now() - interval '90 seconds')
      order by m.started_at desc limit 1),
    'recent', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'at', t.started_at, 'mode', t.mode, 'result', t.result, 'ended', t.ended,
        'opponent', rival.username, 'more', rival.others - 1,
        'mine', private.side_total(t.whole, t.side), 'theirs', rival.total
      ) order by t.started_at desc), '[]')
      from (select * from done order by started_at desc limit 10) t,
        lateral (
          select p.username, x.total, count(*) over () as others
          from private.seats(t.whole) s
            left join public.profiles p on p.id = s.user_id,
            lateral (select private.side_total(t.whole, s.side) as total) x
          where s.side <> t.side order by s.side = t.winner desc, s.present desc, x.total desc, s.place limit 1) rival))
$$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.create_duel(text, int, int, int), public.start_duel(uuid) from public, anon, authenticated;
grant execute on function public.create_duel(text, int, int, int), public.start_duel(uuid) to authenticated;
