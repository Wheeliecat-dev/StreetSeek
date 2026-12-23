-- Mini-games in duels: name the country from its outline or its flag.
--
-- A question is a country, not a place, and the answer is a name. Like the solo
-- quizzes these duels stay out of statistics, badges and XP, so they have no
-- private.games: the results are kept with the guesses.

alter table private.duels drop constraint duels_mode_check, add constraint duels_mode_check check (mode in (
  'world', 'europe', 'no-move', 'nmpz', 'video', 'satellite', 'outlines', 'flags'));
/** The country to name. Only in quizzes, which have no location_id. */
alter table private.duel_rounds add column country text;
alter table private.duel_guesses
  alter column latitude drop not null,
  alter column longitude drop not null,
  /** Only in quizzes. Without a country the player skipped the question. */
  add column country text,
  add column score int,
  add column correct boolean,
  add column ms float8;

/** The countries a quiz can ask for, or null for other modes. Mirrors outlineCountries() and states() in src/lib. */
create function private.quiz_pool(p_mode text) returns text[]
language sql immutable set search_path = '' as $$
  select string_to_array(trim(case p_mode
    when 'outlines' then
      'AE AF AL AM AO AR AT AU AZ BA BD BE BF BG BI BJ BO BR BT BW BY CA CD CF CG CH CI CL CM CN CO CR CU CY CZ DE DK ' ||
      'DO DZ EC EE EG EH ER ES ET FI FJ FR GA GB GE GH GL GM GN GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JO JP ' ||
      'KE KG KH KP KR KZ LA LK LR LT LV LY MA MD ME MG MK ML MM MN MR MW MX MY MZ NA NE NG NI NL NO NP NZ OM PA PE PG ' ||
      'PH PK PL PT PY RO RS RU RW SA SD SE SI SK SL SN SO SR SS SV SY TD TG TH TJ TM TN TR TZ UA UG US UY UZ VE VN XK ' ||
      'YE ZA ZM ZW'
    when 'flags' then
      'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN ' ||
      'CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT ' ||
      'HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME ' ||
      'MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS ' ||
      'RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY ' ||
      'UZ VA VC VE VN VU WS XK YE ZA ZM ZW'
  end), ' ')
$$;

/** Countries with the same flag both count, as in sameFlag() in src/lib/quizzes.ts. */
create function private.quiz_correct(p_mode text, p_guess text, p_answer text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p_guess = p_answer or p_mode = 'flags' and (
    array[p_guess, p_answer] <@ array['ID', 'MC'] or array[p_guess, p_answer] <@ array['RO', 'TD']), false)
$$;

/** A country that did not come up in this series yet. */
create function private.pick_quiz_country(d private.duels) returns text
language sql volatile set search_path = '' as $$
  select c from unnest(private.quiz_pool(d.mode)) c
  where c not in (select r.country from private.duel_rounds r join private.duels x on x.id = r.duel
    where x.series = d.series and r.country is not null)
  order by random() limit 1
$$;

create function private.side_total(d private.duels, p_side text) returns int
language sql stable set search_path = '' as $$
  select case when private.quiz_pool(d.mode) is null
    then private.duel_total(case p_side when 'host' then d.host_game else d.guest_game end)
    else (select coalesce(sum(g.score), 0)::int from private.duel_guesses g where g.duel = d.id and g.side = p_side) end
$$;

/** What one player did with a question that is over, or null. */
create function private.quiz_result(d private.duels, r private.duel_rounds, p_side text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('guess', null, 'named', g.country, 'km', null,
    'score', coalesce(g.score, 0), 'correct', coalesce(g.correct, false), 'ms', coalesce(g.ms, d.seconds * 1000))
  from (select 1) x left join private.duel_guesses g on g.duel = d.id and g.n = r.n and g.side = p_side
  where r.country is not null and r.resolved_at is not null
$$;

/** A right answer is worth 5,000 points at once, going down to 2,500 when time is up. */
create function private.resolve_quiz_round(d private.duels, r private.duel_rounds) returns void
language plpgsql volatile set search_path = '' as $$
declare
  totals int[2];
begin
  update private.duel_guesses g set correct = c.correct, ms = t.ms,
    score = case when c.correct then round(5000 - 2500 * t.ms / (d.seconds * 1000)) else 0 end
  from private.duel_guesses o,
    lateral (select private.quiz_correct(d.mode, o.country, r.country) as correct) c,
    lateral (select 1000 * greatest(0, least(d.seconds, extract(epoch from o.submitted_at - r.starts_at)))::float8 as ms) t
  where o.duel = d.id and o.n = r.n and g.duel = o.duel and g.n = o.n and g.side = o.side;
  update private.duel_rounds set resolved_at = clock_timestamp() where duel = d.id and n = r.n;
  if r.n >= 5 then
    totals := array[private.side_total(d, 'host'), private.side_total(d, 'guest')];
    perform private.finish_duel(d, 'played', case
      when totals[1] > totals[2] then 'host' when totals[1] < totals[2] then 'guest' else 'draw' end);
  end if;
end $$;

-- Small changes to long functions. Each must match exactly once.
do $migration$
declare
  change record;
  before text;
begin
  for change in select * from (values
    ('private.begin_duel(uuid,uuid)', 'insert into private.games (user_id, mode, duel) values (own.host',
      'if private.quiz_pool(own.mode) is not null then
    update private.duels set guest = p_guest,
      started_at = clock_timestamp(), host_seen = clock_timestamp(), guest_seen = clock_timestamp()
    where id = own.id;
    return;
  end if;
  insert into private.games (user_id, mode, duel) values (own.host'),
    ('private.issue_duel_round(private.duels,integer)', 'select * into game from',
      'if private.quiz_pool(d.mode) is not null then
    insert into private.duel_rounds (duel, n, country) values (d.id, p_n, private.pick_quiz_country(d));
    return;
  end if;
  select * into game from'),
    ('private.advance_duel(private.duels,text)', 'perform private.resolve_duel_round(d, r);',
      'if r.country is not null then perform private.resolve_quiz_round(d, r);
    else perform private.resolve_duel_round(d, r); end if;'),
    ('public.duel_loaded(uuid,integer,text)', 'and location_id = p_location', 'and coalesce(country, location_id) = p_location'),
    ('public.duel_replace(uuid,integer,text)', 'r.location_id = p_location', 'coalesce(r.country, r.location_id) = p_location'),
    ('public.duel_replace(uuid,integer,text)', 'select * into game from',
      'if private.quiz_pool(own.mode) is not null then
      update private.duel_rounds set country = private.pick_quiz_country(own), loaded = ''{}'', issued_at = clock_timestamp()
      where duel_rounds.duel = p_duel and n = p_n;
      update private.duels set replacements = replacements + 1 where id = p_duel;
      return private.duel_reply(p_duel);
    end if;
    select * into game from'),
    -- A pin does not answer a quiz.
    ('public.duel_guess(uuid,integer,double precision,double precision)', 'if own.finished_at is null and',
      'if own.finished_at is null and r.country is null and'),
    ('private.duel_view(uuid,text)', '''locationId'', r.location_id', '''locationId'', coalesce(r.country, r.location_id)'),
    ('private.duel_view(uuid,text)', '''country'', l.country', '''country'', coalesce(r.country, l.country)'),
    ('private.duel_view(uuid,text)', '(select x.value from result x where x.game_id = s.my_game and x.n = r.n)',
      'coalesce((select x.value from result x where x.game_id = s.my_game and x.n = r.n), private.quiz_result(d, r, p_side))'),
    ('private.duel_view(uuid,text)', '(select x.value from result x where x.game_id = s.other_game and x.n = r.n)',
      'coalesce((select x.value from result x where x.game_id = s.other_game and x.n = r.n), private.quiz_result(d, r, s.other_side))'),
    ('private.duel_view(uuid,text)', 'private.duel_player(s.my_id, s.my_game, s.series) ||',
      'private.duel_player(s.my_id, s.my_game, s.series) || jsonb_build_object(''total'', private.side_total(d, p_side)) ||'),
    ('private.duel_view(uuid,text)', 'private.duel_player(s.other_id, s.other_game, s.series) ||',
      'private.duel_player(s.other_id, s.other_game, s.series) || jsonb_build_object(''total'', private.side_total(d, s.other_side)) ||'),
    ('public.my_duels()', 'select d.*, case when', 'select d.*, d as whole, case when'),
    ('public.my_duels()', 'private.duel_total(case t.side when ''host'' then t.host_game else t.guest_game end)',
      'private.side_total(t.whole, t.side)'),
    ('public.my_duels()', 'private.duel_total(case t.side when ''host'' then t.guest_game else t.host_game end)',
      'private.side_total(t.whole, case t.side when ''host'' then ''guest'' else ''host'' end)')
  ) c(fn, old, new) loop
    before := pg_get_functiondef(change.fn::regprocedure);
    if length(before) - length(replace(before, change.old, '')) <> length(change.old) then
      raise exception '% has changed: %', change.fn, change.old;
    end if;
    execute replace(before, change.old, change.new);
  end loop;
end $migration$;

/** One answer per question, as a country code. Null skips the question. */
create function public.duel_name(p_duel uuid, p_n int, p_country text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
  r private.duel_rounds;
begin
  if p_country is not null and not exists (select 1 from public.countries c where c.code = p_country) then
    raise exception 'Unknown country';
  end if;
  select * into r from private.duel_rounds x where x.duel = p_duel and x.n = p_n;
  if own.finished_at is null and r.country is not null and r.resolved_at is null and clock_timestamp() >= r.starts_at
    and clock_timestamp() <= private.round_deadline(own, r) + interval '2 seconds'
  then
    insert into private.duel_guesses (duel, n, side, country)
    values (p_duel, p_n, private.side_of(own), p_country) on conflict do nothing;
  end if;
  return private.duel_reply(p_duel);
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.duel_name(uuid, int, text) from public, anon, authenticated;
grant execute on function public.duel_name(uuid, int, text) to authenticated;
