-- Games in one continent, for every continent instead of only Europe. Duels keep Europe.

alter table private.games drop constraint games_mode_check, add constraint games_mode_check check (mode in (
  'world', 'europe', 'africa', 'asia', 'north-america', 'oceania', 'south-america', 'country', 'no-move', 'nmpz',
  'streak', 'streak-europe', 'streak-continent', 'streak-distance', 'video', 'satellite'));

/** The continent a mode is limited to, or null. Mirrors MODES in src/lib/gameEngine.ts. */
create function private.continent_of(p_mode text) returns text
language sql immutable set search_path = '' as $$
  select case p_mode
    when 'europe' then 'Europe' when 'streak-europe' then 'Europe' when 'africa' then 'Africa' when 'asia' then 'Asia'
    when 'north-america' then 'North America' when 'oceania' then 'Oceania' when 'south-america' then 'South America' end
$$;

create or replace function private.playable(p_mode text, p_country text) returns setof private.locations
language sql stable set search_path = '' as $$
  select l.* from private.locations l join public.countries c on c.code = l.country
  where (l.video_by is not null) = (p_mode = 'video') and case
    when p_mode = 'country' then l.country = p_country
    when private.continent_of(p_mode) is not null then c.continent = private.continent_of(p_mode)
      and (c.continent <> 'Europe' or l.latitude > 34 and l.longitude > -32 and l.longitude < 60)
    else true end
$$;

/** Points for a street, or 0 without a guess. Mirrors pointsFor() in src/lib/scoring.ts. */
create or replace function private.points(p_mode text, p_country text, p_km float8) returns int
language sql stable set search_path = '' as $$
  select coalesce((select case
      when s.scale is null then round(5000 * exp(-p_km / 2000))
      when p_km <= 0.2 then 5000
      else round(4000 * exp(-p_km / s.scale) + 1000 * exp(-p_km / least(25, s.scale))) end
    from (select case p_mode
      when 'country' then coalesce((select c.scale_km from public.countries c where c.code = p_country), 500)
      when 'europe' then 500 when 'south-america' then 700 when 'north-america' then 800
      when 'africa' then 900 when 'asia' then 1000 when 'oceania' then 1000 end::float8 as scale) s), 0)::int
$$;

-- Small changes to a long function. Each must match exactly once.
do $migration$
declare
  change record;
  before text;
begin
  for change in select * from (values
    ('p_mode in (''world'', ''europe'', ''no-move''',
      'p_mode in (''world'', ''europe'', ''africa'', ''asia'', ''north-america'', ''oceania'', ''south-america'', ''no-move'''),
    ('p_mode in ('''', ''world'', ''europe'', ''country''',
      'p_mode in ('''', ''world'', ''europe'', ''africa'', ''asia'', ''north-america'', ''oceania'', ''south-america'', ''country''')
  ) c(old, new) loop
    before := pg_get_functiondef('public.leaderboard(text,text,text,text,text)'::regprocedure);
    if length(before) - length(replace(before, change.old, '')) <> length(change.old) then
      raise exception 'public.leaderboard has changed: %', change.old;
    end if;
    execute replace(before, change.old, change.new);
  end loop;
end $migration$;

revoke execute on all functions in schema private from public, anon, authenticated;
