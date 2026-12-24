-- What the screen before a ranked match shows: how both players look, and how
-- their last five ranked matches went.
--
-- Bots get a character, and a made-up past that their real matches replace one by one.

/** One letter per part. The numbers are the options per part in src/lib/character.ts. */
create function private.random_character() returns text
language sql volatile set search_path = '' as $$
  select string_agg(chr(97 + floor(random() * options)::int), '' order by place)
  from unnest(array[6, 8, 8, 6, 6, 8, 7, 4]) with ordinality as part(options, place)
$$;

update public.profiles p set character = private.random_character()
from private.bots b where b.id = p.id and p.character is null;

do $migration$
declare
  before constant text := pg_get_functiondef('private.add_bots(text[])'::regprocedure);
  after constant text := replace(before, 'set xp = 60 + b.rating * (1 + random() * 4)',
    'set xp = 60 + b.rating * (1 + random() * 4), character = private.random_character()');
begin
  if after = before then raise exception 'add_bots has changed'; end if;
  execute after;
end $migration$;

/** The last five ranked results of a player, newest first. */
create function private.recent_form(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  with played as (
    select row_number() over (order by d.started_at desc) as place,
      case when d.winner = 'draw' then 'draw' when (d.winner = 'host') = (d.host is not distinct from p_user) then 'won' else 'lost' end as result
    from private.duels d where p_user in (d.host, d.guest) and d.ranked and d.winner is not null
    order by d.started_at desc limit 5),
  made_up as (
    -- Taken from the id, so a bot has the same past every time. Stronger bots won a little more.
    select 5 + i as place, case when ('x' || substr(md5(b.id::text || i), 1, 7))::bit(28)::int % 100 < 42 + b.rating / 70
      then 'won' else 'lost' end as result
    from private.bots b, generate_series(1, 5) i where b.id = p_user)
  select coalesce(jsonb_agg(x.result order by x.place), '[]')
  from (select * from played union all select * from made_up order by place limit 5) x
$$;

/** Both sides of a ranked match. Asked once, when the match is found. */
create function public.duel_versus(p_duel uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
  mine constant boolean := private.side_of(own) = 'host';
begin
  if not own.ranked then raise exception 'This is not a ranked match'; end if;
  return (
    select jsonb_object_agg(s.side, jsonb_build_object('character', p.character, 'recent', private.recent_form(s.id)))
    from (values ('me', case when mine then own.host else own.guest end),
      ('opponent', case when mine then own.guest else own.host end)) s(side, id)
      left join public.profiles p on p.id = s.id);
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.duel_versus(uuid) from public, anon, authenticated;
grant execute on function public.duel_versus(uuid) to authenticated;
