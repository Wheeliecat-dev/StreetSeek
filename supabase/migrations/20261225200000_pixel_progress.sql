-- Progress and badges of Pixel Cities in accounts.
--
-- The game runs in the browser, so nobody can verify these results. They give
-- no XP and count for no leaderboard. The browser sends what was added since
-- the last time, and the same rules as `merge` in src/lib/pixelProgress.ts put
-- it together with what the account already had, from any device.

create table private.pixel_progress (
  user_id uuid primary key references public.profiles on delete cascade,
  games int not null default 0,
  best int not null default 0,
  run int not null default 0,
  best_run int not null default 0,
  blind int not null default 0,
  near int not null default 0,
  -- The browser repeats a batch when it did not hear back. It must not count twice.
  last_batch uuid
);

create table private.pixel_cities (
  user_id uuid not null references private.pixel_progress on delete cascade,
  city text not null,
  guessed boolean not null,
  clues int not null,
  clues_of int not null,
  last_seen bigint not null,
  primary key (user_id, city)
);

create function private.pixel_state(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'games', coalesce(p.games, 0), 'best', coalesce(p.best, 0),
    'run', coalesce(p.run, 0), 'bestRun', coalesce(p.best_run, 0),
    'blind', coalesce(p.blind, 0), 'near', coalesce(p.near, 0),
    'cities', (select coalesce(jsonb_object_agg(c.city, jsonb_build_object(
        'right', c.guessed, 'clues', c.clues, 'of', c.clues_of, 'last', c.last_seen)), '{}')
      from private.pixel_cities c where c.user_id = p_user),
    'badges', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', a.achievement_id, 'tier', a.tier, 'at', a.unlocked_at) order by a.unlocked_at, a.achievement_id, a.tier), '[]')
      from public.player_achievements a join public.achievement_definitions d on d.id = a.achievement_id
      where a.user_id = p_user and d.category = 'cities'))
  from (select 1) one left join private.pixel_progress p on p.user_id = p_user
$$;

/** A number from the browser, kept between 0 and a limit. */
create function private.within(p_value text, p_top bigint) returns bigint
language sql immutable set search_path = '' as $$
  select least(p_top, greatest(0, trunc(p_value::numeric)))::bigint
$$;

create function public.save_pixel(p_batch uuid, p_progress jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  now_ms bigint := extract(epoch from now()) * 1000;
  streak int := private.within(p_progress ->> 'run', 100000);
begin
  if p_batch is null or jsonb_typeof(p_progress) is distinct from 'object' or length(p_progress::text) > 200000 then
    raise exception 'Invalid progress';
  end if;
  insert into private.pixel_progress (user_id) values (player) on conflict do nothing;
  perform 1 from private.pixel_progress where user_id = player for update;
  if (select last_batch = p_batch from private.pixel_progress where user_id = player) then
    return private.pixel_state(player);
  end if;

  insert into private.pixel_cities as c (user_id, city, guessed, clues, clues_of, last_seen)
  select player, v.key, coalesce((v.value ->> 'right')::boolean, false),
    private.within(v.value ->> 'clues', 100), private.within(v.value ->> 'of', 100),
    private.within(v.value ->> 'last', now_ms)
  from jsonb_each(coalesce(p_progress -> 'cities', '{}')) v where v.key ~ '^[a-z]{2,20}$'
  on conflict (user_id, city) do update set
    guessed = c.guessed or excluded.guessed,
    clues = greatest(c.clues, excluded.clues),
    clues_of = case when excluded.last_seen >= c.last_seen then excluded.clues_of else c.clues_of end,
    last_seen = greatest(c.last_seen, excluded.last_seen);
  if (select count(*) from private.pixel_cities where user_id = player) > 1000 then
    raise exception 'Too many cities';
  end if;

  -- A run goes on from the last one, unless the player missed a city in between.
  update private.pixel_progress p set
    games = least(1000000, p.games + private.within(p_progress ->> 'games', 100000)),
    best = greatest(p.best, private.within(p_progress ->> 'best', 25000)),
    best_run = least(100000, greatest(p.best_run, private.within(p_progress ->> 'bestRun', 100000),
      p.run + private.within(p_progress ->> 'lead', 100000))),
    run = case when coalesce((p_progress ->> 'missed')::boolean, true) then streak else least(100000, p.run + streak) end,
    blind = least(1000000, p.blind + private.within(p_progress ->> 'blind', 100000)),
    near = least(1000000, p.near + private.within(p_progress ->> 'near', 100000)),
    last_batch = p_batch
  where p.user_id = player;

  insert into public.player_achievements (user_id, achievement_id, tier, unlocked_at)
  select distinct on (d.id, (b ->> 'tier')::int) player, d.id, (b ->> 'tier')::int, least(now(), (b ->> 'at')::timestamptz)
  from jsonb_array_elements(coalesce(p_progress -> 'badges', '[]')) b
    join public.achievement_definitions d on d.id = b ->> 'id'
  where d.category = 'cities' and (b ->> 'tier')::int between 1 and jsonb_array_length(d.tiers)
  on conflict do nothing;
  return private.pixel_state(player);
end $$;

/** As before, now with the progress in Pixel Cities. */
create or replace function public.my_player() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'games', private.history(p.id),
    'unlocks', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', achievement_id, 'tier', tier, 'at', unlocked_at) order by unlocked_at), '[]')
      from public.player_achievements where user_id = p.id),
    'pixel', private.pixel_state(p.id),
    'xp', p.xp,
    'profile', to_jsonb(p) - 'id' - 'xp')
  from public.profiles p where p.id = private.require_user()
$$;

/** Same rules as src/lib/xp.ts. Badges of Pixel Cities give nothing. */
create or replace function private.player_xp(p_user uuid) returns int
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
      where a.user_id = p_user and d.category <> 'cities'), 0))::int
$$;

revoke all on private.pixel_progress, private.pixel_cities from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.save_pixel(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.save_pixel(uuid, jsonb) to authenticated;
