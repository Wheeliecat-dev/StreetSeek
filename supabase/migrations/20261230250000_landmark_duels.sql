-- Landmarks as a mini-game in duels.
--
-- A round shows a wireframe model. Its name, its city and its country are each worth points.
-- As with the names of countries, the browser reads what somebody typed, because it knows the
-- typos and the names in other languages. It sends which of the three were right.

/** Mirrors src/landmarks/models.mjs. The country is the first one that counts there. */
create table private.landmarks (
  id text primary key,
  name text not null,
  country text not null,
  /** Outside a city, such as a mountain, there are two answers instead of three. */
  in_city boolean not null
);
insert into private.landmarks (id, name, country, in_city) values
  ('eiffel', 'Eiffel Tower', 'FR', true), ('taj', 'Taj Mahal', 'IN', true),
  ('opera', 'Sydney Opera House', 'AU', true), ('christ', 'Christ the Redeemer', 'BR', true),
  ('matterhorn', 'Matterhorn', 'CH', false), ('basil', 'Saint Basil’s Cathedral', 'RU', true),
  ('motherland', 'The Motherland Calls', 'RU', true), ('ukraine', 'Mother Ukraine', 'UA', true),
  ('culture', 'Palace of Culture and Science', 'PL', true), ('stmary', 'Saint Mary’s Basilica', 'PL', true),
  ('kinderdijk', 'Kinderdijk windmills', 'NL', false), ('erasmus', 'Erasmus Bridge', 'NL', true),
  ('cubes', 'Cube Houses', 'NL', true), ('bigben', 'Big Ben', 'GB', true),
  ('towerbridge', 'Tower Bridge', 'GB', true), ('eye', 'London Eye', 'GB', true),
  ('stonehenge', 'Stonehenge', 'GB', false), ('liberty', 'Statue of Liberty', 'US', true),
  ('empire', 'Empire State Building', 'US', true), ('goldengate', 'Golden Gate Bridge', 'US', true),
  ('needle', 'Space Needle', 'US', true), ('gateway', 'Gateway Arch', 'US', true),
  ('capitol', 'United States Capitol', 'US', true), ('cn', 'CN Tower', 'CA', true),
  ('castillo', 'Chichén Itzá', 'MX', false), ('moai', 'Moai', 'CL', false),
  ('giza', 'Pyramids of Giza', 'EG', true), ('khalifa', 'Burj Khalifa', 'AE', true),
  ('alarab', 'Burj Al Arab', 'AE', true), ('petronas', 'Petronas Towers', 'MY', true),
  ('marina', 'Marina Bay Sands', 'SG', true), ('taipei', 'Taipei 101', 'TW', true),
  ('tokyo', 'Tokyo Tower', 'JP', true), ('torii', 'Itsukushima Shrine', 'JP', false),
  ('heaven', 'Temple of Heaven', 'CN', true), ('pearl', 'Oriental Pearl Tower', 'CN', true),
  ('wall', 'Great Wall of China', 'CN', false), ('lotus', 'Lotus Temple', 'IN', true),
  ('angkor', 'Angkor Wat', 'KH', true), ('colosseum', 'Colosseum', 'IT', true),
  ('pisa', 'Leaning Tower of Pisa', 'IT', true), ('parthenon', 'Parthenon', 'GR', true),
  ('brandenburg', 'Brandenburg Gate', 'DE', true), ('neuschwanstein', 'Neuschwanstein Castle', 'DE', false),
  ('arc', 'Arc de Triomphe', 'FR', true), ('louvre', 'Louvre Pyramid', 'FR', true),
  ('montsaintmichel', 'Mont-Saint-Michel', 'FR', false), ('atomium', 'Atomium', 'BE', true),
  ('sagrada', 'Sagrada Família', 'ES', true), ('hagia', 'Hagia Sophia', 'TR', true),
  ('harbour', 'Sydney Harbour Bridge', 'AU', true), ('brasilia', 'Cathedral of Brasília', 'BR', true),
  ('hallgrim', 'Hallgrímskirkja', 'IS', true), ('azadi', 'Azadi Tower', 'IR', true),
  ('petra', 'Petra', 'JO', false);

alter table private.duels drop constraint duels_mode_check, add constraint duels_mode_check check (mode in (
  'world', 'europe', 'no-move', 'nmpz', 'video', 'satellite', 'outlines', 'flags',
  'capitals', 'whoami', 'warmer', 'neighbours', 'route', 'pixel', 'landmarks'));
comment on column private.duel_rounds.city is 'The pixel city of a round, or the landmark.';
/** What somebody knew about a landmark: name, city, country. */
alter table private.duel_guesses add column found text[];

create or replace function private.quiz_pool(p_mode text) returns text[]
language sql stable set search_path = '' as $$
  select case p_mode
    when 'pixel' then array(
      select distinct m.country from private.pixel_places p join private.map_cities m using (latitude, longitude) order by 1)
    when 'landmarks' then array(select distinct l.country from private.landmarks l order by 1)
    else private.country_quiz_pool(p_mode) end
$$;

/** A landmark that did not come up in this series yet, and if possible from a country that did not either. */
create function private.pick_landmark(d private.duels) returns table (country text, city text)
language sql volatile set search_path = '' as $$
  with used as (
    select r.country, r.city from private.duel_rounds r join private.duels x on x.id = r.duel where x.series = d.series and r.city is not null)
  select l.country, l.id from private.landmarks l
  where l.id not in (select u.city from used u)
  order by l.country in (select u.country from used u), random() limit 1
$$;

/** Points for what was found, at most 5,000. Mirrors landmarkScore() in src/lib/landmarks.ts. */
create function private.landmark_score(p_found text[], p_in_city boolean) returns int
language sql immutable set search_path = '' as $$
  select case when 'name' = any (p_found) then case when p_in_city then 2500 else 3000 end else 0 end
    + case when 'city' = any (p_found) and p_in_city then 1500 else 0 end
    + case when 'country' = any (p_found) then case when p_in_city then 1000 else 2000 end else 0 end
$$;

-- Small changes to long functions. Each must match exactly once.
do $migration$
declare
  change record;
  before text;
begin
  for change in select * from (values
    ('private.issue_duel_round(private.duels,integer)', 'if d.mode = ''pixel'' then',
      'if d.mode = ''landmarks'' then
    insert into private.duel_rounds (duel, n, country, city) select d.id, p_n, c.country, c.city from private.pick_landmark(d) c;
    return;
  end if;
  if d.mode = ''pixel'' then'),
    ('public.duel_replace(uuid,integer,text)', 'if own.mode = ''pixel'' then',
      'if own.mode = ''landmarks'' then
      update private.duel_rounds set (country, city) = (select c.country, c.city from private.pick_landmark(own) c),
        loaded = ''{}'', issued_at = clock_timestamp()
      where duel_rounds.duel = p_duel and n = p_n;
      update private.duels set replacements = replacements + 1 where id = p_duel;
      return private.duel_reply(p_duel);
    end if;
    if own.mode = ''pixel'' then'),
    -- The time counts as with the names of countries: at the end half of the points are left.
    ('private.resolve_quiz_round(private.duels,private.duel_rounds)', 'if d.mode = ''pixel'' then',
      'if d.mode = ''landmarks'' then
      g.country := null;
      select private.landmark_score(g.found, l.in_city) into g.score from private.landmarks l where l.id = r.city;
      g.correct := g.score = 5000;
      g.score := round(g.score * (0.5 + 0.5 * quick));
    elsif d.mode = ''pixel'' then'),
    ('private.quiz_result(private.duels,private.duel_rounds,text)', '''list'', g.countries,', '''list'', g.countries, ''found'', g.found,'),
    ('private.duel_view(uuid,text)', 'left join private.pixel_places p on p.id = r.city',
      'left join private.landmarks k on k.id = r.city and (d.row).mode = ''landmarks''
        left join private.pixel_places p on p.id = r.city and (d.row).mode = ''pixel'''),
    ('private.duel_view(uuid,text)', 'coalesce(l.place, c.city, m.name)', 'coalesce(l.place, c.city, m.name, k.name)')
  ) c(fn, old, new) loop
    before := replace(pg_get_functiondef(change.fn::regprocedure), chr(13), '');
    change.old := replace(change.old, chr(13), '');
    if length(before) - length(replace(before, change.old, '')) <> length(change.old) then
      raise exception '% has changed: %', change.fn, change.old;
    end if;
    execute replace(before, change.old, change.new);
  end loop;
end $migration$;

/** What a player knew about the landmark, once per round: any of name, city and country. */
create function public.duel_landmark(p_duel uuid, p_n int, p_found text[]) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
  r private.duel_rounds;
begin
  select * into r from private.duel_rounds x where x.duel = p_duel and x.n = p_n;
  if own.mode = 'landmarks' and own.finished_at is null and r.resolved_at is null
    and clock_timestamp() >= r.starts_at and clock_timestamp() <= private.round_deadline(own, r) + interval '2 seconds'
  then
    insert into private.duel_guesses (duel, n, side, found)
    values (p_duel, p_n, private.side_of(own), array(select a from unnest(array['name', 'city', 'country']) a where a = any (p_found)))
    on conflict do nothing;
  end if;
  return private.duel_reply(p_duel);
end $$;

revoke all on private.landmarks from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.duel_landmark(uuid, int, text[]) from public, anon, authenticated;
grant execute on function public.duel_landmark(uuid, int, text[]) to authenticated;
