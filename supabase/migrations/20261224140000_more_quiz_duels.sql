-- Five more mini-games in duels: capitals, who am I, warmer or colder, neighbours, and border route.
--
-- They follow the quiz duels: a question is a country, and nothing counts for statistics,
-- badges or XP. Three of them take a list of countries as the answer instead of one name,
-- and capitals take a pin on the map.

alter table private.duels drop constraint duels_mode_check, add constraint duels_mode_check check (mode in (
  'world', 'europe', 'no-move', 'nmpz', 'video', 'satellite', 'outlines', 'flags',
  'capitals', 'whoami', 'warmer', 'neighbours', 'route'));
/** Where a border route ends. It starts in the country of the round. */
alter table private.duel_rounds add column country_to text;
/** The countries somebody named, in order. Only in the games that take more than one. */
alter table private.duel_guesses add column countries text[];

/** Mirrors src/lib/capitals.ts. */
create table private.capitals (
  country text primary key,
  city text not null,
  latitude float8 not null,
  longitude float8 not null
);
insert into private.capitals (country, city, latitude, longitude) values
  ('AD', 'Andorra la Vella', 42.51, 1.52), ('AE', 'Abu Dhabi', 24.45, 54.40), ('AF', 'Kabul', 34.53, 69.17),
  ('AG', 'St. John''s', 17.12, -61.84), ('AL', 'Tirana', 41.33, 19.82), ('AM', 'Yerevan', 40.18, 44.51),
  ('AO', 'Luanda', -8.81, 13.23), ('AR', 'Buenos Aires', -34.60, -58.38), ('AT', 'Vienna', 48.21, 16.37),
  ('AU', 'Canberra', -35.29, 149.13), ('AZ', 'Baku', 40.37, 49.84), ('BA', 'Sarajevo', 43.86, 18.41),
  ('BB', 'Bridgetown', 13.10, -59.62), ('BD', 'Dhaka', 23.73, 90.39), ('BE', 'Brussels', 50.85, 4.35),
  ('BF', 'Ouagadougou', 12.37, -1.53), ('BG', 'Sofia', 42.70, 23.32), ('BH', 'Manama', 26.22, 50.58),
  ('BI', 'Gitega', -3.43, 29.93), ('BJ', 'Porto-Novo', 6.48, 2.62), ('BN', 'Bandar Seri Begawan', 4.92, 114.92),
  ('BO', 'Sucre', -19.05, -65.26), ('BR', 'Brasília', -15.79, -47.88), ('BS', 'Nassau', 25.08, -77.34),
  ('BT', 'Thimphu', 27.47, 89.63), ('BW', 'Gaborone', -24.66, 25.91), ('BY', 'Minsk', 53.90, 27.56),
  ('BZ', 'Belmopan', 17.25, -88.77), ('CA', 'Ottawa', 45.42, -75.69), ('CD', 'Kinshasa', -4.32, 15.31),
  ('CF', 'Bangui', 4.37, 18.56), ('CG', 'Brazzaville', -4.27, 15.27), ('CH', 'Bern', 46.95, 7.45),
  ('CI', 'Yamoussoukro', 6.82, -5.27), ('CL', 'Santiago', -33.44, -70.65), ('CM', 'Yaoundé', 3.86, 11.52),
  ('CN', 'Beijing', 39.90, 116.41), ('CO', 'Bogotá', 4.61, -74.08), ('CR', 'San José', 9.93, -84.08),
  ('CU', 'Havana', 23.14, -82.36), ('CV', 'Praia', 14.92, -23.51), ('CY', 'Nicosia', 35.17, 33.37),
  ('CZ', 'Prague', 50.09, 14.42), ('DE', 'Berlin', 52.52, 13.38), ('DJ', 'Djibouti', 11.60, 43.15),
  ('DK', 'Copenhagen', 55.68, 12.57), ('DM', 'Roseau', 15.30, -61.38), ('DO', 'Santo Domingo', 18.46, -69.94),
  ('DZ', 'Algiers', 36.78, 3.06), ('EC', 'Quito', -0.22, -78.51), ('EE', 'Tallinn', 59.44, 24.75),
  ('EG', 'Cairo', 30.04, 31.24), ('ER', 'Asmara', 15.33, 38.92), ('ES', 'Madrid', 40.42, -3.70),
  ('ET', 'Addis Ababa', 9.04, 38.75), ('FI', 'Helsinki', 60.17, 24.94), ('FJ', 'Suva', -18.13, 178.44),
  ('FM', 'Palikir', 6.92, 158.19), ('FR', 'Paris', 48.86, 2.35), ('GA', 'Libreville', 0.41, 9.44),
  ('GB', 'London', 51.51, -0.13), ('GD', 'St. George''s', 12.05, -61.75), ('GE', 'Tbilisi', 41.72, 44.79),
  ('GH', 'Accra', 5.56, -0.20), ('GM', 'Banjul', 13.45, -16.58), ('GN', 'Conakry', 9.51, -13.71),
  ('GR', 'Athens', 37.98, 23.73), ('GT', 'Guatemala City', 14.64, -90.51), ('GW', 'Bissau', 11.86, -15.58),
  ('GY', 'Georgetown', 6.81, -58.15), ('HN', 'Tegucigalpa', 14.11, -87.20), ('HR', 'Zagreb', 45.81, 15.98),
  ('HT', 'Port-au-Prince', 18.55, -72.34), ('HU', 'Budapest', 47.50, 19.04), ('ID', 'Jakarta', -6.18, 106.83),
  ('IE', 'Dublin', 53.35, -6.26), ('IN', 'New Delhi', 28.61, 77.21), ('IQ', 'Baghdad', 33.32, 44.37),
  ('IR', 'Tehran', 35.69, 51.39), ('IS', 'Reykjavík', 64.15, -21.93), ('IT', 'Rome', 41.89, 12.48),
  ('JM', 'Kingston', 17.97, -76.79), ('JO', 'Amman', 31.93, 35.93), ('JP', 'Tokyo', 35.69, 139.69),
  ('KE', 'Nairobi', -1.29, 36.82), ('KG', 'Bishkek', 42.87, 74.57), ('KH', 'Phnom Penh', 11.57, 104.92),
  ('KI', 'South Tarawa', 1.33, 172.97), ('KM', 'Moroni', -11.70, 43.25), ('KN', 'Basseterre', 17.30, -62.73),
  ('KP', 'Pyongyang', 39.02, 125.75), ('KR', 'Seoul', 37.56, 126.99), ('KW', 'Kuwait City', 29.38, 47.98),
  ('KZ', 'Astana', 51.13, 71.43), ('LA', 'Vientiane', 17.98, 102.63), ('LB', 'Beirut', 33.89, 35.51),
  ('LC', 'Castries', 14.01, -60.99), ('LI', 'Vaduz', 47.14, 9.52),
  ('LK', 'Sri Jayawardenepura Kotte', 6.90, 79.92), ('LR', 'Monrovia', 6.31, -10.80),
  ('LS', 'Maseru', -29.31, 27.48), ('LT', 'Vilnius', 54.69, 25.28), ('LU', 'Luxembourg', 49.61, 6.13),
  ('LV', 'Riga', 56.95, 24.11), ('LY', 'Tripoli', 32.89, 13.19), ('MA', 'Rabat', 34.02, -6.84),
  ('MC', 'Monaco', 43.73, 7.42), ('MD', 'Chișinău', 47.02, 28.84), ('ME', 'Podgorica', 42.44, 19.26),
  ('MG', 'Antananarivo', -18.91, 47.52), ('MH', 'Majuro', 7.09, 171.38), ('MK', 'Skopje', 42.00, 21.43),
  ('ML', 'Bamako', 12.65, -7.99), ('MM', 'Naypyidaw', 19.75, 96.11), ('MN', 'Ulaanbaatar', 47.92, 106.91),
  ('MR', 'Nouakchott', 18.09, -15.98), ('MT', 'Valletta', 35.90, 14.51), ('MU', 'Port Louis', -20.16, 57.50),
  ('MV', 'Malé', 4.17, 73.51), ('MW', 'Lilongwe', -13.99, 33.77), ('MX', 'Mexico City', 19.35, -99.14),
  ('MY', 'Kuala Lumpur', 3.15, 101.70), ('MZ', 'Maputo', -25.97, 32.57), ('NA', 'Windhoek', -22.57, 17.08),
  ('NE', 'Niamey', 13.52, 2.12), ('NG', 'Abuja', 9.06, 7.49), ('NI', 'Managua', 12.15, -86.27),
  ('NL', 'Amsterdam', 52.37, 4.88), ('NO', 'Oslo', 59.91, 10.74), ('NP', 'Kathmandu', 27.71, 85.32),
  ('NR', 'Yaren', -0.55, 166.92), ('NZ', 'Wellington', -41.29, 174.78), ('OM', 'Muscat', 23.61, 58.59),
  ('PA', 'Panama City', 8.97, -79.53), ('PE', 'Lima', -12.06, -77.04), ('PG', 'Port Moresby', -9.48, 147.15),
  ('PH', 'Manila', 14.60, 120.98), ('PK', 'Islamabad', 33.70, 73.04), ('PL', 'Warsaw', 52.23, 21.01),
  ('PT', 'Lisbon', 38.71, -9.14), ('PW', 'Ngerulmud', 7.50, 134.62), ('PY', 'Asunción', -25.28, -57.63),
  ('QA', 'Doha', 25.29, 51.53), ('RO', 'Bucharest', 44.41, 26.10), ('RS', 'Belgrade', 44.82, 20.46),
  ('RU', 'Moscow', 55.75, 37.62), ('RW', 'Kigali', -1.95, 30.11), ('SA', 'Riyadh', 24.64, 46.72),
  ('SB', 'Honiara', -9.43, 159.95), ('SC', 'Victoria', -4.62, 55.45), ('SD', 'Khartoum', 15.60, 32.53),
  ('SE', 'Stockholm', 59.33, 18.07), ('SG', 'Singapore', 1.30, 103.80), ('SI', 'Ljubljana', 46.05, 14.51),
  ('SK', 'Bratislava', 48.15, 17.11), ('SL', 'Freetown', 8.49, -13.24), ('SM', 'San Marino', 43.93, 12.45),
  ('SN', 'Dakar', 14.67, -17.43), ('SO', 'Mogadishu', 2.04, 45.34), ('SR', 'Paramaribo', 5.87, -55.17),
  ('SS', 'Juba', 4.85, 31.58), ('ST', 'São Tomé', 0.34, 6.73), ('SV', 'San Salvador', 13.70, -89.19),
  ('SY', 'Damascus', 33.51, 36.29), ('SZ', 'Mbabane', -26.32, 31.13), ('TD', 'N''Djamena', 12.11, 15.05),
  ('TG', 'Lomé', 6.13, 1.22), ('TH', 'Bangkok', 13.75, 100.52), ('TJ', 'Dushanbe', 38.57, 68.79),
  ('TL', 'Dili', -8.55, 125.58), ('TM', 'Ashgabat', 37.95, 58.38), ('TN', 'Tunis', 36.80, 10.18),
  ('TO', 'Nuku’alofa', -21.13, -175.20), ('TR', 'Ankara', 39.94, 32.84), ('TT', 'Port of Spain', 10.67, -61.52),
  ('TV', 'Funafuti', -8.50, 179.12), ('TW', 'Taipei', 25.04, 121.56), ('TZ', 'Dodoma', -6.18, 35.75),
  ('UA', 'Kyiv', 50.45, 30.52), ('UG', 'Kampala', 0.31, 32.58), ('US', 'Washington, D.C.', 38.90, -77.04),
  ('UY', 'Montevideo', -34.91, -56.19), ('UZ', 'Tashkent', 41.31, 69.28), ('VA', 'Vatican City', 41.90, 12.45),
  ('VC', 'Kingstown', 13.16, -61.23), ('VE', 'Caracas', 10.51, -66.91), ('VN', 'Hanoi', 21.02, 105.84),
  ('VU', 'Port Vila', -17.73, 168.32), ('WS', 'Apia', -13.83, -171.83), ('XK', 'Pristina', 42.67, 21.17),
  ('YE', 'Sanaa', 15.35, 44.20), ('ZA', 'Pretoria', -25.75, 28.19), ('ZM', 'Lusaka', -15.42, 28.28),
  ('ZW', 'Harare', -17.83, 31.05);

/** Who borders whom, in both directions. Overseas means that they only meet at a faraway part. Mirrors src/lib/borders.ts. */
create table private.borders (
  a text not null,
  b text not null,
  overseas boolean not null,
  primary key (a, b)
);
insert into private.borders (a, b, overseas)
select p.a, p.b, x.overseas
from (values
  ('AD ES FR|AE OM SA|AF CN IR PK TJ TM UZ|AL GR ME MK XK|AM AZ GE IR TR|AO CD CG NA ZM|AR BO BR CL PY UY|' ||
    'AT CH CZ DE HU IT LI SI SK|AZ GE IR RU TR|BA HR ME RS|BD IN MM|BE DE FR LU NL|BF BJ CI GH ML NE TG|' ||
    'BG GR MK RO RS TR|BI CD RW TZ|BJ NE NG TG|BN MY|BO BR CL PE PY|BR CO GY PE PY SR UY VE|BT CN IN|' ||
    'BW NA ZA ZM ZW|BY LT LV PL RU UA|BZ GT MX|CA US|CD CF CG RW SS TZ UG ZM|CF CG CM SD SS TD|CG CM GA|' ||
    'CH DE FR IT LI|CI GH GN LR ML|CL PE|CM GA GQ NG TD|CN IN KG KP KZ LA MM MN NP PK RU TJ VN|CO EC PA PE VE|' ||
    'CR NI PA|CZ DE PL SK|DE DK FR LU NL PL|DJ ER ET SO|DO HT|DZ EH LY MA ML MR NE TN|EC PE|EE LV RU|' ||
    'EG IL LY PS SD|EH MA MR|ER ET SD|ES FR PT|ET KE SD SO SS|FI NO RU SE|FR IT LU MC|GA GQ|GB IE|GE RU TR|GH TG|' ||
    'GM SN|GN GW LR ML SL SN|GR MK TR|GT HN MX SV|GW SN|GY SR VE|HN NI SV|HR HU ME RS SI|HU RO RS SI SK UA|' ||
    'ID MY PG TL|IL JO LB PS SY|IN MM NP PK|IQ IR JO KW SA SY TR|IR PK TM TR|IT SI SM VA|JO PS SA SY|' ||
    'KE SO SS TZ UG|KG KZ TJ UZ|KH LA TH VN|KP KR RU|KW SA|KZ RU TM UZ|LA MM TH VN|LB SY|LR SL|LS ZA|LT LV PL RU|' ||
    'LV RU|LY NE SD TD TN|MD RO UA|ME RS XK|MK RS XK|ML MR NE SN|MM TH|MN RU|MR SN|MW MZ TZ ZM|MX US|MY TH|' ||
    'MZ SZ TZ ZA ZM ZW|NA ZA ZM|NE NG TD|NG TD|NO RU SE|OM SA YE|PL RU SK UA|QA SA|RO RS UA|RS XK|RU UA|RW TZ UG|' ||
    'SA YE|SD SS TD|SK UA|SS UG|SY TR|SZ ZA|TJ UZ|TM UZ|TZ UG ZM|ZA ZW|ZM ZW', false),
  ('BR FR|ES MA|FR SR', true)) x(list, overseas),
  lateral unnest(string_to_array(x.list, '|')) line,
  lateral unnest((string_to_array(line, ' '))[2:]) other,
  lateral (values (split_part(line, ' ', 1), other), (other, split_part(line, ' ', 1))) p(a, b);

/** The countries a mini-game can ask for, or null for other modes. A route has a start here, and gets its end when it is drawn. */
alter function private.quiz_pool(text) rename to name_quiz_pool;
create function private.quiz_pool(p_mode text) returns text[]
language sql stable set search_path = '' as $$
  select case p_mode
    when 'whoami' then private.name_quiz_pool('flags')
    when 'warmer' then private.name_quiz_pool('flags')
    when 'capitals' then (select array_agg(c.country) from private.capitals c)
    when 'route' then (
      select array_agg(s) from unnest(private.name_quiz_pool('flags')) s
      where exists (select 1 from private.borders b where b.a = s and not b.overseas))
    when 'neighbours' then (
      select array_agg(s) from unnest(private.name_quiz_pool('flags')) s
      where (select count(*) from private.borders b where b.a = s and not b.overseas) >= 2)
    else private.name_quiz_pool(p_mode) end
$$;

/** How many borders away every country is, up to a number of steps. */
create function private.border_steps(p_from text, p_most int, p_overseas boolean) returns table (code text, steps int)
language sql stable set search_path = '' as $$
  with recursive walk(code, steps) as (
    select p_from, 0
    union
    select b.b, w.steps + 1 from walk w join private.borders b on b.a = w.code
    where w.steps < p_most and (p_overseas or not b.overseas))
  select w.code, min(w.steps) from walk w group by w.code
$$;

/** Whether the named countries link the start to the finish. */
create function private.is_linked(p_from text, p_to text, p_named text[]) returns boolean
language sql stable set search_path = '' as $$
  with recursive reached(code) as (
    select p_from
    union
    select b.b from reached r join private.borders b on b.a = r.code
    where b.b = p_to or b.b = any (p_named))
  select exists (select 1 from reached where code = p_to)
$$;

/** What the next round asks: a country that did not come up in this series yet, and for a route also where it ends. */
create function private.pick_question(d private.duels, p_n int) returns table (country text, country_to text)
language plpgsql volatile set search_path = '' as $$
declare
  pool constant text[] := private.quiz_pool('route');
  -- How many countries lie between the two, per round.
  between_them constant int := (array[2, 2, 3, 3, 4])[p_n];
  used text[];
begin
  if d.mode <> 'route' then
    return query select private.pick_quiz_country(d), null::text;
    return;
  end if;
  select coalesce(array_agg(c), '{}') into used
  from private.duel_rounds r join private.duels x on x.id = r.duel, lateral (values (r.country), (r.country_to)) v(c)
  where x.series = d.series and c is not null;
  for country in select s from unnest(pool) s where s <> all (used) order by random() loop
    -- Overseas parts never offer a shortcut.
    select s.code into country_to from private.border_steps(country, between_them + 1, false) s
    where s.steps = between_them + 1 and s.code = any (pool) and s.code <> all (used)
      and not exists (select 1 from private.border_steps(country, between_them, true) o where o.code = s.code)
    order by random() limit 1;
    if country_to is not null then
      return next;
      return;
    end if;
  end loop;
end $$;

/** What one player did with a question that is over, or null. */
create or replace function private.quiz_result(d private.duels, r private.duel_rounds, p_side text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'guess', case when g.latitude is not null then jsonb_build_object('lat', g.latitude, 'lng', g.longitude, 'country', g.country) end,
    'named', case when g.latitude is null then g.country end, 'list', g.countries,
    'km', private.distance_km(g.latitude, g.longitude, c.latitude, c.longitude),
    'score', coalesce(g.score, 0), 'correct', coalesce(g.correct, false), 'ms', coalesce(g.ms, d.seconds * 1000))
  from (select 1) x
    left join private.duel_guesses g on g.duel = d.id and g.n = r.n and g.side = p_side
    left join private.capitals c on c.country = r.country
  where r.country is not null and r.resolved_at is not null
$$;

/**
 * Judges both answers.
 *
 * - A name, and the hidden country of warmer or colder: 5,000 points at once, going down to 2,500 when time is up.
 * - A capital: by distance, as on a street.
 * - Neighbours: up to 4,000 points for the share that was named, and up to 1,000 for all of them in little time.
 * - A route: 4,500 points for the shortest, 500 less for every extra country, and up to 500 for little time.
 */
create or replace function private.resolve_quiz_round(d private.duels, r private.duel_rounds) returns void
language plpgsql volatile set search_path = '' as $$
declare
  g private.duel_guesses;
  /** From 1 at the start to 0 when time is up. */
  quick float8;
  named int;
  needed int;
  totals int[2];
begin
  for g in select * from private.duel_guesses x where x.duel = d.id and x.n = r.n loop
    g.ms := 1000 * greatest(0, least(d.seconds, extract(epoch from g.submitted_at - r.starts_at)));
    quick := 1 - g.ms / (d.seconds * 1000);
    named := coalesce(cardinality(g.countries), 0);
    if d.mode = 'capitals' then
      g.country := private.country_at(g.latitude, g.longitude);
      g.correct := g.country = r.country;
      g.score := (select round(5000 * exp(-private.distance_km(g.latitude, g.longitude, c.latitude, c.longitude) / 2000))
        from private.capitals c where c.country = r.country);
    elsif d.mode = 'neighbours' then
      select count(*), count(*) filter (where b.b = any (g.countries)) into needed, named
      from private.borders b where b.a = r.country and not b.overseas;
      g.correct := named = needed;
      g.score := round(4000 * named::float8 / needed + case when g.correct then 1000 * quick else 0 end);
    elsif d.mode = 'route' then
      g.correct := private.is_linked(r.country, r.country_to, g.countries);
      needed := (select s.steps - 1 from private.border_steps(r.country, 6, true) s where s.code = r.country_to);
      g.score := case when g.correct then round(4500 - 500 * least(named - needed, 7) + 500 * quick) else 0 end;
    else
      if d.mode = 'warmer' then g.country := g.countries[named]; end if;
      g.correct := private.quiz_correct(d.mode, g.country, r.country);
      g.score := case when g.correct then round(2500 + 2500 * quick) else 0 end;
    end if;
    update private.duel_guesses x
    set country = g.country, correct = coalesce(g.correct, false), score = coalesce(g.score, 0), ms = g.ms
    where x.duel = g.duel and x.n = g.n and x.side = g.side;
  end loop;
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
    ('private.issue_duel_round(private.duels,integer)',
      'insert into private.duel_rounds (duel, n, country) values (d.id, p_n, private.pick_quiz_country(d));',
      'insert into private.duel_rounds (duel, n, country, country_to) select d.id, p_n, q.country, q.country_to from private.pick_question(d, p_n) q;'),
    ('public.duel_replace(uuid,integer,text)', 'set country = private.pick_quiz_country(own),',
      'set (country, country_to) = (select q.country, q.country_to from private.pick_question(own, p_n) q),'),
    -- A pin only answers a question about a capital.
    ('public.duel_guess(uuid,integer,double precision,double precision)', 'and r.country is null and',
      'and (r.country is null or own.mode = ''capitals'') and'),
    ('private.duel_view(uuid,text)', '''heading'', l.heading,
        ''startsAt''', '''heading'', l.heading, ''to'', r.country_to,
        ''startsAt'''),
    ('private.duel_view(uuid,text)', 'left join private.locations l on l.id = r.location_id where r.duel = s.id',
      'left join private.locations l on l.id = r.location_id
        left join private.capitals c on c.country = r.country and s.mode = ''capitals'' where r.duel = s.id'),
    ('private.duel_view(uuid,text)', '''place'', l.place, ''latitude'', l.latitude, ''longitude'', l.longitude',
      '''place'', coalesce(l.place, c.city), ''latitude'', coalesce(l.latitude, c.latitude), ''longitude'', coalesce(l.longitude, c.longitude)')
  ) c(fn, old, new) loop
    before := pg_get_functiondef(change.fn::regprocedure);
    if length(before) - length(replace(before, change.old, '')) <> length(change.old) then
      raise exception '% has changed: %', change.fn, change.old;
    end if;
    execute replace(before, change.old, change.new);
  end loop;
end $migration$;

/** The countries a player named, once per question. The last one is the answer in warmer or colder. */
create function public.duel_list(p_duel uuid, p_n int, p_countries text[]) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
  r private.duel_rounds;
  named text[];
begin
  select coalesce(array_agg(t.code order by t.first), '{}') into named
  from (select u.code, min(u.at) as first from unnest(p_countries) with ordinality u(code, at) group by u.code) t;
  if exists (select 1 from unnest(named) n where not exists (select 1 from public.countries c where c.code = n)) then
    raise exception 'Unknown country';
  end if;
  select * into r from private.duel_rounds x where x.duel = p_duel and x.n = p_n;
  if own.mode in ('warmer', 'neighbours', 'route') and own.finished_at is null and r.resolved_at is null
    and clock_timestamp() >= r.starts_at and clock_timestamp() <= private.round_deadline(own, r) + interval '2 seconds'
  then
    insert into private.duel_guesses (duel, n, side, countries)
    values (p_duel, p_n, private.side_of(own), named) on conflict do nothing;
  end if;
  return private.duel_reply(p_duel);
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.duel_list(uuid, int, text[]) from public, anon, authenticated;
grant execute on function public.duel_list(uuid, int, text[]) to authenticated;
