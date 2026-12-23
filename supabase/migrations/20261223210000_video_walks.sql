-- Video walks: a mode with its own places, for solo games and duels.
--
-- The places are walking videos. Their id is scrambled (src/lib/scramble.ts)
-- and says which video to play. Run the seed after this migration.

/** Who made the video. Empty for streets, so it also tells the two kinds apart. */
alter table private.locations add column video_by text;

alter table private.games drop constraint games_mode_check, add constraint games_mode_check check (mode in (
  'world', 'europe', 'country', 'no-move', 'nmpz', 'streak', 'streak-europe', 'streak-continent', 'streak-distance', 'video'));
alter table private.duels drop constraint duels_mode_check, add constraint duels_mode_check check (mode in (
  'world', 'europe', 'no-move', 'nmpz', 'video'));

/** Same bounds as inEurope in src/lib/gameEngine.ts. */
create or replace function private.playable(p_mode text, p_country text) returns setof private.locations
language sql stable set search_path = '' as $$
  select l.* from private.locations l join public.countries c on c.code = l.country
  where (l.video_by is not null) = (p_mode = 'video') and case
    when p_mode = 'country' then l.country = p_country
    when p_mode in ('europe', 'streak-europe') then c.continent = 'Europe'
      and l.latitude > 34 and l.longitude > -32 and l.longitude < 60
    else true end
$$;

-- Small changes to long functions. Each must match exactly once.
do $migration$
declare
  change record;
  before text;
begin
  for change in select * from (values
    -- Badge goals are about the countries that have streets.
    ('private.player_metrics(uuid)', 'from private.locations group by country',
      'from private.locations where video_by is null group by country'),
    ('private.award(uuid)', 'where l.country = c.code)', 'where l.country = c.code and l.video_by is null)'),
    ('public.submit_guess(uuid,float8,float8)', '''difficulty'', place.difficulty)',
      '''difficulty'', place.difficulty, ''videoBy'', place.video_by)'),
    ('private.duel_view(uuid,text)', '''difficulty'', l.difficulty)',
      '''difficulty'', l.difficulty, ''videoBy'', l.video_by)'),
    ('public.leaderboard(text,text,text,text,text)', 'p_mode in (''world'', ''europe'', ''no-move'', ''nmpz'')',
      'p_mode in (''world'', ''europe'', ''no-move'', ''nmpz'', ''video'')'),
    ('public.leaderboard(text,text,text,text,text)', '''country'', ''no-move'', ''nmpz'')',
      '''country'', ''no-move'', ''nmpz'', ''video'')')
  ) c(fn, old, new) loop
    before := pg_get_functiondef(change.fn::regprocedure);
    if length(before) - length(replace(before, change.old, '')) <> length(change.old) then
      raise exception '% has changed', change.fn;
    end if;
    execute replace(before, change.old, change.new);
  end loop;
end $migration$;

revoke execute on all functions in schema private from public, anon, authenticated;
