-- Pixel Cities in friend duels, and which clues somebody found in a city.
--
-- A round is a question, like those of the mini-games: it has a country and no place
-- of private.locations, and it counts for no statistics, badges or XP. The server draws
-- the city and judges the guess with the rules of src/pixel/score.mjs. The two lists
-- of cities come from the seed.

/** Every city on the map of Pixel Cities. A guess is one of these. Mirrors src/pixel/cities.json. */
create table private.map_cities (
  latitude float8 not null,
  longitude float8 not null,
  name text not null,
  country text not null,
  primary key (latitude, longitude)
);
/** The cities you can walk through, each with the place of its city on the map. */
create table private.pixel_places (
  id text primary key,
  latitude float8 not null,
  longitude float8 not null,
  foreign key (latitude, longitude) references private.map_cities
);

alter table private.duels drop constraint duels_mode_check, add constraint duels_mode_check check (mode in (
  'world', 'europe', 'no-move', 'nmpz', 'video', 'satellite', 'outlines', 'flags',
  'capitals', 'whoami', 'warmer', 'neighbours', 'route', 'pixel'));
/** The pixel city of a round. Its country is in the column for questions. */
alter table private.duel_rounds add column city text;

alter function private.quiz_pool(text) rename to country_quiz_pool;
/** The countries a mini-game can ask for, or null for modes with streets. */
create function private.quiz_pool(p_mode text) returns text[]
language sql stable set search_path = '' as $$
  select case p_mode when 'pixel' then array(
      select distinct m.country from private.pixel_places p join private.map_cities m using (latitude, longitude) order by 1)
    else private.country_quiz_pool(p_mode) end
$$;

/** A city that did not come up in this series yet, and if possible from a country that did not either. */
create function private.pick_pixel_city(d private.duels) returns table (country text, city text)
language sql volatile set search_path = '' as $$
  with used as (
    select r.country, r.city from private.duel_rounds r join private.duels x on x.id = r.duel where x.series = d.series and r.city is not null)
  select m.country, p.id from private.pixel_places p join private.map_cities m using (latitude, longitude)
  where p.id not in (select u.city from used u)
  order by m.country in (select u.country from used u), random() limit 1
$$;

/** Points for a wrong city: for its country, and for being close. Mirrors judge() in src/pixel/score.mjs. */
create function private.pixel_score(p_guess private.map_cities, p_answer private.map_cities) returns int
language sql stable set search_path = '' as $$
  select case
    when p_guess is null then 0
    when (p_guess.latitude, p_guess.longitude) = (p_answer.latitude, p_answer.longitude) then 5000
    else case
        when p_guess.country = p_answer.country then 2000
        when exists (select 1 from private.borders b where b.a = p_guess.country and b.b = p_answer.country and not b.overseas)
          -- Neighbours with a bridge or tunnel instead of a border on land.
          or array[least(p_guess.country, p_answer.country), greatest(p_guess.country, p_answer.country)]
            in (array['DK', 'SE'], array['FR', 'GB'], array['BH', 'SA'], array['MY', 'SG']) then 1000
        else 0 end
      + round(2000 * exp(-private.distance_km(p_guess.latitude, p_guess.longitude, p_answer.latitude, p_answer.longitude) / 1000))::int end
$$;

/** What one player did with a question that is over, or null. */
create or replace function private.quiz_result(d private.duels, r private.duel_rounds, p_side text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'guess', case when g.latitude is not null then jsonb_build_object('lat', g.latitude, 'lng', g.longitude, 'country', g.country) end,
    -- In Pixel Cities the name of the city, and otherwise of the country.
    'named', case when r.city is not null then m.name when g.latitude is null then g.country end, 'list', g.countries,
    'km', private.distance_km(g.latitude, g.longitude, coalesce(p.latitude, c.latitude), coalesce(p.longitude, c.longitude)),
    'score', coalesce(g.score, 0), 'correct', coalesce(g.correct, false), 'ms', coalesce(g.ms, d.seconds * 1000))
  from (select 1) x
    left join private.duel_guesses g on g.duel = d.id and g.n = r.n and g.side = p_side
    left join private.capitals c on c.country = r.country
    left join private.pixel_places p on p.id = r.city
    left join private.map_cities m on m.latitude = g.latitude and m.longitude = g.longitude
  where r.country is not null and r.resolved_at is not null
$$;

/** The clues found in this city, by id and in order. */
alter table private.pixel_cities add column seen text[] not null default '{}';

/** Clue ids from the browser: short words, a hundred at most. */
create function private.clue_ids(p_list jsonb) returns text[]
language sql immutable set search_path = '' as $$
  select array(select distinct x collate "C" from jsonb_array_elements_text(case when jsonb_typeof(p_list) = 'array' then p_list else '[]' end) x
    where x ~ '^[a-z0-9-]{1,20}$' order by 1 limit 100)
$$;
create function private.both_seen(a text[], b text[]) returns text[]
language sql immutable set search_path = '' as $$
  select array(select distinct x collate "C" from unnest(a || b) x order by 1 limit 100)
$$;

/** The best detective bonus of a game. */
alter table private.pixel_progress add column bonus int not null default 0;

-- Small changes to long functions. Each must match exactly once.
do $migration$
declare
  change record;
  before text;
begin
  for change in select * from (values
    ('private.issue_duel_round(private.duels,integer)',
      'if private.quiz_pool(d.mode) is not null then',
      'if d.mode = ''pixel'' then
    insert into private.duel_rounds (duel, n, country, city) select d.id, p_n, c.country, c.city from private.pick_pixel_city(d) c;
    return;
  end if;
  if private.quiz_pool(d.mode) is not null then'),
    ('public.duel_replace(uuid,integer,text)', 'if private.quiz_pool(own.mode) is not null then',
      'if own.mode = ''pixel'' then
      update private.duel_rounds set (country, city) = (select c.country, c.city from private.pick_pixel_city(own) c),
        loaded = ''{}'', issued_at = clock_timestamp()
      where duel_rounds.duel = p_duel and n = p_n;
      update private.duels set replacements = replacements + 1 where id = p_duel;
      return private.duel_reply(p_duel);
    end if;
    if private.quiz_pool(own.mode) is not null then'),
    ('public.duel_replace(uuid,integer,text)', 'coalesce(r.country, r.location_id) = p_location', 'coalesce(r.city, r.country, r.location_id) = p_location'),
    ('public.duel_loaded(uuid,integer,text)', 'coalesce(country, location_id) = p_location', 'coalesce(city, country, location_id) = p_location'),
    ('public.duel_guess(uuid,integer,double precision,double precision)', 'own.mode = ''capitals''', 'own.mode in (''capitals'', ''pixel'')'),
    ('private.resolve_quiz_round(private.duels,private.duel_rounds)', 'if d.mode = ''capitals'' then',
      'if d.mode = ''pixel'' then
      -- The nearest city of the map, which is exactly there unless somebody made up a guess.
      select m.latitude, m.longitude, m.country, private.pixel_score(m, a) into g.latitude, g.longitude, g.country, g.score
      from private.map_cities m, private.pixel_places p join private.map_cities a using (latitude, longitude)
      where p.id = r.city and g.latitude is not null
      order by private.distance_km(g.latitude, g.longitude, m.latitude, m.longitude) limit 1;
      g.correct := g.score = 5000;
      update private.duel_guesses x set latitude = g.latitude, longitude = g.longitude
      where x.duel = g.duel and x.n = g.n and x.side = g.side;
    elsif d.mode = ''capitals'' then'),
    ('private.duel_view(uuid,text)', 'left join private.capitals c on c.country = r.country and (d.row).mode = ''capitals''',
      'left join private.capitals c on c.country = r.country and (d.row).mode = ''capitals''
        left join private.pixel_places p on p.id = r.city
        left join private.map_cities m on m.latitude = p.latitude and m.longitude = p.longitude'),
    ('private.duel_view(uuid,text)', '''locationId'', coalesce(r.country, r.location_id)', '''locationId'', coalesce(r.city, r.country, r.location_id)'),
    ('private.duel_view(uuid,text)', '''place'', coalesce(l.place, c.city)', '''place'', coalesce(l.place, c.city, m.name)'),
    ('private.duel_view(uuid,text)', 'coalesce(l.latitude, c.latitude)', 'coalesce(l.latitude, c.latitude, m.latitude)'),
    ('private.duel_view(uuid,text)', 'coalesce(l.longitude, c.longitude)', 'coalesce(l.longitude, c.longitude, m.longitude)'),
    -- Clues that were found in different visits add up. Browsers from before this send no list.
    ('private.pixel_state(uuid)', '''last'', c.last_seen', '''last'', c.last_seen, ''seen'', c.seen'),
    ('private.pixel_state(uuid)', '''best'', coalesce(p.best, 0),', '''best'', coalesce(p.best, 0), ''bonus'', coalesce(p.bonus, 0),'),
    ('public.save_pixel(uuid,jsonb)', 'best_run = least(', 'bonus = greatest(p.bonus, coalesce(private.within(p_progress ->> ''bonus'', 5000), 0)),
    best_run = least('),
    ('public.save_pixel(uuid,jsonb)', 'as c (user_id, city, guessed, clues, clues_of, last_seen)', 'as c (user_id, city, guessed, clues, clues_of, last_seen, seen)'),
    ('public.save_pixel(uuid,jsonb)', 'private.within(v.value ->> ''last'', now_ms)', 'private.within(v.value ->> ''last'', now_ms), private.clue_ids(v.value -> ''seen'')'),
    ('public.save_pixel(uuid,jsonb)', 'clues = greatest(c.clues, excluded.clues),',
      'clues = greatest(c.clues, excluded.clues, cardinality(private.both_seen(c.seen, excluded.seen))),
    seen = private.both_seen(c.seen, excluded.seen),')
  ) c(fn, old, new) loop
    before := replace(pg_get_functiondef(change.fn::regprocedure), chr(13), '');
    change.old := replace(change.old, chr(13), '');
    if length(before) - length(replace(before, change.old, '')) <> length(change.old) then
      raise exception '% has changed: %', change.fn, change.old;
    end if;
    execute replace(before, change.old, change.new);
  end loop;
end $migration$;

revoke all on private.map_cities, private.pixel_places from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
