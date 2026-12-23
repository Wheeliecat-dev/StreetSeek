-- Satellite view: the same places as the street modes, seen from above. For solo games and duels.

alter table private.games drop constraint games_mode_check, add constraint games_mode_check check (mode in (
  'world', 'europe', 'country', 'no-move', 'nmpz', 'streak', 'streak-europe', 'streak-continent', 'streak-distance',
  'video', 'satellite'));
alter table private.duels drop constraint duels_mode_check, add constraint duels_mode_check check (mode in (
  'world', 'europe', 'no-move', 'nmpz', 'video', 'satellite'));

-- Small changes to a long function. Each must match exactly once.
do $migration$
declare
  change record;
  before text;
begin
  for change in select * from (values
    ('p_mode in (''world'', ''europe'', ''no-move'', ''nmpz'', ''video'')',
      'p_mode in (''world'', ''europe'', ''no-move'', ''nmpz'', ''video'', ''satellite'')'),
    ('''country'', ''no-move'', ''nmpz'', ''video'')', '''country'', ''no-move'', ''nmpz'', ''video'', ''satellite'')')
  ) c(old, new) loop
    before := pg_get_functiondef('public.leaderboard(text,text,text,text,text)'::regprocedure);
    if length(before) - length(replace(before, change.old, '')) <> length(change.old) then
      raise exception 'public.leaderboard has changed';
    end if;
    execute replace(before, change.old, change.new);
  end loop;
end $migration$;
