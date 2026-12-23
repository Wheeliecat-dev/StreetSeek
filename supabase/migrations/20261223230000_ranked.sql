-- Ranked duels: worldwide, walking allowed, no clock until one player locks in.
--
-- Someone who waits 15 seconds without another player gets a bot. Bots are
-- ordinary private profiles, so every screen treats them like players. Nothing
-- in the public functions tells them apart.

-- Bots have a profile but no login, so a trigger takes over from the foreign key.
alter table public.profiles drop constraint profiles_id_fkey;
create function private.delete_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.profiles where id = old.id;
  return old;
end $$;
create trigger delete_profile after delete on auth.users
  for each row execute function private.delete_profile();

create table private.bots (
  id uuid primary key references public.profiles on delete cascade,
  rating int not null
);
create table private.rankings (
  user_id uuid primary key references public.profiles on delete cascade,
  rating int not null default 0 check (rating >= 0)
);
create table private.ranked_queue (
  user_id uuid primary key references public.profiles on delete cascade,
  joined_at timestamptz not null default clock_timestamp(),
  seen_at timestamptz not null default clock_timestamp()
);

alter table private.duels
  alter column seconds drop not null,
  add column ranked boolean not null default false,
  add column host_rating int,
  add column guest_rating int,
  add column host_change int,
  add column guest_change int,
  add constraint duels_clock check (ranked = (seconds is null));

/** What a bot will do on a street. Times are in seconds. */
create table private.bot_plans (
  duel uuid not null,
  n int not null,
  location_id text not null,
  loads float8 not null,
  thinks float8 not null,
  reads float8 not null,
  latitude float8 not null,
  longitude float8 not null,
  primary key (duel, n),
  foreign key (duel, n) references private.duel_rounds on delete cascade
);

-- ---------------------------------------------------------------- bots

/**
 * Where a bot of this rating marks the map. This is the only place that decides
 * how well bots play, so statistics of real players can replace it later.
 */
create function private.bot_guess(p_place text, p_rating int, out latitude float8, out longitude float8)
language plpgsql volatile set search_path = '' as $$
declare
  skill float8 := least(1, p_rating / 1250.0);
  roll float8 := random();
  place private.locations;
  other private.locations;
  part float8 := 1;
  home text;
begin
  select * into strict place from private.locations where id = p_place;
  select continent into home from public.countries where code = place.country;
  if roll < 0.06 + 0.81 * skill then
    select * into other from private.locations l
    where l.country = place.country and l.id <> place.id and l.video_by is null order by random() limit 1;
    part := power(random(), 0.5 + 1.5 * skill);
  elsif roll < 0.35 + 0.63 * skill then
    select l.* into other from private.locations l join public.countries c on c.code = l.country
    where c.continent = home and l.country <> place.country and l.video_by is null
    order by private.distance_km(l.latitude, l.longitude, place.latitude, place.longitude) * (0.3 + random()) limit 1;
  end if;
  if other.id is null then
    select * into other from private.locations l
    where l.country <> place.country and l.video_by is null order by random() limit 1;
    part := 1;
  end if;
  latitude := greatest(-85, least(85,
    place.latitude + (other.latitude - place.latitude) * part + (random() + random() - 1) * 0.4));
  -- The short way around the globe.
  longitude := place.longitude + (random() + random() - 1) * 0.4
    + part * (other.longitude - place.longitude - 360 * round((other.longitude - place.longitude) / 360));
  longitude := longitude - 360 * round(longitude / 360);
end $$;

/** Lets the bot in this duel, if there is one, do whatever is due. */
create function private.move_bot(d private.duels) returns void
language plpgsql volatile set search_path = '' as $$
declare
  bot int := (select rating from private.bots where id = d.guest);
  moment timestamptz := clock_timestamp();
  r private.duel_rounds;
  plan private.bot_plans;
begin
  if bot is null then return; end if;
  select * into r from private.duel_rounds x where x.duel = d.id order by x.n desc limit 1;
  if r.location_id is null then return; end if;
  select * into plan from private.bot_plans p where p.duel = d.id and p.n = r.n;
  if plan.location_id is distinct from r.location_id then
    delete from private.bot_plans p where p.duel = d.id and p.n = r.n;
    insert into private.bot_plans
    select d.id, r.n, r.location_id, 1 + random() * 3, 45 * exp(random() + random() + random() - 1.5),
      2 + random() * 7, g.latitude, g.longitude
    from private.bot_guess(r.location_id, bot) g returning * into plan;
  end if;
  if r.resolved_at is not null then
    update private.duel_rounds set continued = array_append(continued, 'guest')
    where duel = d.id and n = r.n and not 'guest' = any (continued)
      and moment >= r.resolved_at + plan.reads * interval '1 second';
  elsif r.starts_at is null then
    update private.duel_rounds set loaded = array_append(loaded, 'guest')
    where duel = d.id and n = r.n and not 'guest' = any (loaded)
      and moment >= r.issued_at + plan.loads * interval '1 second';
  elsif moment >= r.starts_at + plan.thinks * interval '1 second' then
    insert into private.duel_guesses (duel, n, side, latitude, longitude, submitted_at)
    values (d.id, r.n, 'guest', plan.latitude, plan.longitude, r.starts_at + plan.thinks * interval '1 second')
    on conflict do nothing;
  end if;
end $$;

-- ---------------------------------------------------------------- rules

/** When a street ends. Ranked has no end until somebody locks in. */
create function private.round_deadline(d private.duels, r private.duel_rounds) returns timestamptz
language sql stable set search_path = '' as $$
  select case when d.ranked then
    (select min(g.submitted_at) + interval '15 seconds' from private.duel_guesses g where g.duel = r.duel and g.n = r.n)
    else r.starts_at + d.seconds * interval '1 second' end
$$;

create function private.rating_of(p_user uuid) returns int
language sql stable set search_path = '' as $$
  select coalesce((select rating from private.rankings where user_id = p_user),
    (select rating from private.bots where id = p_user), 0)
$$;

/** Elo with steps of at most 50. Nobody drops below zero. */
create or replace function private.finish_duel(d private.duels, p_ended text, p_winner text) returns void
language plpgsql volatile set search_path = '' as $$
declare
  change int;
begin
  if d.ranked and p_winner is not null then
    change := round(50 * (case p_winner when 'host' then 1 when 'guest' then 0 else 0.5 end
      - 1 / (1 + power(10::float8, (d.guest_rating - d.host_rating) / 400.0))));
    if p_winner = 'host' then change := greatest(change, 5);
    elsif p_winner = 'guest' then change := least(change, -5); end if;
    d.host_change := greatest(change, -d.host_rating);
    d.guest_change := greatest(-change, -d.guest_rating);
    insert into private.rankings as k (user_id, rating)
    select s.id, s.rating from (values (d.host, d.host_rating + d.host_change), (d.guest, d.guest_rating + d.guest_change)) s(id, rating)
    where s.id is not null and not exists (select 1 from private.bots b where b.id = s.id)
    on conflict (user_id) do update set rating = excluded.rating;
  end if;
  update private.duels set finished_at = clock_timestamp(), ended = p_ended, winner = p_winner,
    host_change = d.host_change, guest_change = d.guest_change where id = d.id;
end $$;

-- Small changes to long functions. Each must match exactly once.
do $migration$
declare
  change record;
  before text;
begin
  for change in select * from (values
    ('private.resolve_duel_round(private.duels,private.duel_rounds)',
      'r.starts_at + d.seconds * interval ''1 second''', 'private.round_deadline(d, r)'),
    ('private.resolve_duel_round(private.duels,private.duel_rounds)',
      'r.starts_at))), d.seconds)::float8', 'r.starts_at))), extract(epoch from private.round_deadline(d, r) - r.starts_at))::float8'),
    -- A bot keeps the level it was given.
    ('private.resolve_duel_round(private.duels,private.duel_rounds)', 'where g.id in (d.host_game, d.guest_game) order by',
      'where g.id in (d.host_game, d.guest_game) and not exists (select 1 from private.bots b where b.id = g.user_id) order by'),
    ('private.advance_duel(private.duels,text)', 'moment > r.starts_at + (d.seconds + 2) * interval ''1 second''',
      'moment > private.round_deadline(d, r) + interval ''2 seconds'''),
    ('private.advance_duel(private.duels,text)', 'if d.started_at is null then return; end if;',
      'if d.started_at is null then return; end if;
  perform private.move_bot(d);'),
    -- A bot is always there, so only the player can have been away.
    ('private.advance_duel(private.duels,text)', 'if d.finished_at is not null then return; end if;',
      'if d.finished_at is not null then return; end if;
  if other_seen = ''infinity'' and my_seen < moment - gone then
    perform private.finish_duel(d, ''forfeit'', case p_side when ''host'' then ''guest'' else ''host'' end);
    return;
  end if;'),
    ('public.duel_guess(uuid,integer,double precision,double precision)', 'select * into r from',
      'perform private.move_bot(own);
  select * into r from'),
    ('public.duel_guess(uuid,integer,double precision,double precision)',
      'clock_timestamp() <= r.starts_at + (own.seconds + 2) * interval ''1 second''',
      'coalesce(clock_timestamp() <= private.round_deadline(own, r) + interval ''2 seconds'', true)'),
    -- The bot has the same 15 seconds as anybody else.
    ('public.duel_guess(uuid,integer,double precision,double precision)', 'p_latitude, p_longitude) on conflict do nothing;',
      'p_latitude, p_longitude) on conflict do nothing;
    update private.bot_plans p set thinks = least(p.thinks,
      extract(epoch from clock_timestamp() - r.starts_at) + 2 + random() * 11) where p.duel = p_duel and p.n = p_n;'),
    ('public.duel_again(uuid)', 'if own.host is null or',
      'if own.ranked then raise exception ''Ranked matches have no rematch''; end if;
  if own.host is null or'),
    ('public.my_duels()', 'where d.started_at is not null)', 'where d.started_at is not null and not d.ranked)'),
    ('private.duel_view(uuid,text)', 's.seconds, ''bestOf''', 's.seconds, ''ranked'', s.ranked, ''bestOf'''),
    ('private.duel_view(uuid,text)', 'r.starts_at + s.seconds * interval ''1 second''', 'private.round_deadline(d, r)'),
    ('private.duel_view(uuid,text)', 'private.duel_player(s.my_id, s.my_game, s.series)',
      'private.duel_player(s.my_id, s.my_game, s.series) || jsonb_build_object(
      ''rating'', case p_side when ''host'' then s.host_rating else s.guest_rating end,
      ''ratingChange'', case p_side when ''host'' then s.host_change else s.guest_change end)'),
    ('private.duel_view(uuid,text)', 'private.duel_player(s.other_id, s.other_game, s.series)',
      'private.duel_player(s.other_id, s.other_game, s.series) || jsonb_build_object(
      ''rating'', case p_side when ''host'' then s.guest_rating else s.host_rating end)')
  ) c(fn, old, new) loop
    before := pg_get_functiondef(change.fn::regprocedure);
    if length(before) - length(replace(before, change.old, '')) <> length(change.old) then
      raise exception '% has changed: %', change.fn, change.old;
    end if;
    execute replace(before, change.old, change.new);
  end loop;
end $migration$;

-- ---------------------------------------------------------------- matchmaking

/** The caller's ranked match in progress. One they walked out on is settled first. */
create function private.running_ranked() returns uuid
language plpgsql volatile set search_path = '' as $$
declare
  player uuid := private.require_user();
  d private.duels;
begin
  for d in select * from private.duels x
    where player in (x.host, x.guest) and x.ranked and x.finished_at is null for update
  loop
    perform private.advance_duel(d, private.side_of(d));
  end loop;
  return (select x.id from private.duels x
    where player in (x.host, x.guest) and x.ranked and x.finished_at is null limit 1);
end $$;

/** Asked once a second while searching. Gives the match as soon as there is one. */
create function public.find_ranked() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  moment timestamptz;
  found_duel uuid;
  rival uuid;
  me private.ranked_queue;
  mine int;
begin
  -- One search at a time, so nobody is matched twice.
  perform pg_advisory_xact_lock(hashtextextended('ranked', 0));
  moment := clock_timestamp();
  found_duel := private.running_ranked();
  if found_duel is not null then return jsonb_build_object('duel', found_duel); end if;

  insert into private.ranked_queue as q (user_id) values (player)
  on conflict (user_id) do update set seen_at = moment,
    joined_at = case when q.seen_at < moment - interval '5 seconds' then moment else q.joined_at end
  returning * into me;
  mine := private.rating_of(player);

  select q.user_id into rival from private.ranked_queue q
  where q.user_id <> player and q.seen_at > moment - interval '5 seconds'
  order by abs(private.rating_of(q.user_id) - mine), q.joined_at limit 1;
  if rival is null and me.joined_at <= moment - interval '15 seconds' then
    select b.id into rival from private.bots b
    where not exists (select 1 from private.duels d
        where d.guest = b.id and d.finished_at is null and d.created_at > moment - interval '1 hour')
      and b.id not in (select d.guest from private.duels d
        where d.host = player and d.ranked and d.guest is not null order by d.created_at desc limit 15)
    order by abs(b.rating - mine) + random() * 120 limit 1;
  end if;
  if rival is null then
    return jsonb_build_object('duel', null, 'waited', floor(extract(epoch from moment - me.joined_at)));
  end if;

  insert into private.duels (best_of, mode, ranked, host, host_rating, guest_rating)
  values (1, 'world', true, player, mine, private.rating_of(rival)) returning id into found_duel;
  perform private.begin_duel(found_duel, rival);
  update private.duels set guest_seen = 'infinity'
  where id = found_duel and exists (select 1 from private.bots where id = rival);
  delete from private.ranked_queue where user_id in (player, rival);
  return jsonb_build_object('duel', found_duel);
end $$;

/** Stops searching. Returns the match if one was found just before. */
create function public.stop_ranked() returns uuid
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('ranked', 0));
  delete from private.ranked_queue where user_id = private.require_user();
  return private.running_ranked();
end $$;

/** The player's rating, record and last ranked matches. */
create function public.my_ranked() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  running uuid := private.running_ranked();
begin
  return (
    with done as (
      select d.id, d.started_at, d.ended, case when d.host = player then d.host_change else d.guest_change end as change,
        case when d.winner = 'draw' then 'draw' when (d.winner = 'host') = (d.host is not distinct from player) then 'won' else 'lost' end as result,
        case when d.host = player then d.guest else d.host end as other
      from private.duels d where player in (d.host, d.guest) and d.ranked and d.winner is not null)
    select jsonb_build_object('rating', private.rating_of(player), 'active', running,
      'won', count(*) filter (where result = 'won'), 'lost', count(*) filter (where result = 'lost'),
      'drawn', count(*) filter (where result = 'draw'),
      'recent', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'at', t.started_at, 'result', t.result,
          'ended', t.ended, 'change', t.change, 'opponent', p.username) order by t.started_at desc), '[]')
        from (select * from done order by started_at desc limit 10) t left join public.profiles p on p.id = t.other))
    from done);
end $$;

-- ---------------------------------------------------------------- adding bots

/** Adds bots spread over all leagues. Names that are taken are skipped. */
create function private.add_bots(p_names text[]) returns int
language plpgsql volatile set search_path = '' as $$
declare
  added int;
begin
  with named as (
    select name, row_number() over (order by random()) - 1 as i from unnest(p_names) name),
  made as (
    insert into public.profiles (id, username, avatar_color, visibility, xp, created_at)
    select gen_random_uuid(), name, case when random() < 0.5 then '#ffc145' else
        (array['#8fe3cb', '#b99dff', '#ff9ec4', '#f5f1ff', '#553a9c', '#2f6f73', '#a1456b'])[1 + floor(random() * 7)::int] end,
      'private', round(1400.0 * i / greatest(1, cardinality(p_names) - 1)), now() - random() * interval '1 day'
    from named on conflict do nothing returning id, xp)
  insert into private.bots (id, rating) select id, xp from made;
  get diagnostics added = row_count;
  -- The level a player of this strength could have.
  update public.profiles p set xp = 60 + b.rating * (1 + random() * 4)
  from private.bots b where b.id = p.id and p.username = any (p_names);
  return added;
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.find_ranked(), public.stop_ranked(), public.my_ranked() from public, anon, authenticated;
grant execute on function public.find_ranked(), public.stop_ranked(), public.my_ranked() to authenticated;
