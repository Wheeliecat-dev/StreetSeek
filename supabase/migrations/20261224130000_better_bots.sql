-- Bots that look at the street. A wrong guess now lands in a country that looks
-- alike: nobody marks Europe on a street full of Chinese signs. Every league
-- also plays better than before.

/** Which countries a player mixes up. Only countries with streets, most alike first. */
create table private.lookalikes (
  country text primary key,
  others text[] not null,
  -- How much the script or scenery gives the country away: 0 is nothing, 1 is everything.
  -- From 0.35 on, even a beginner never takes it for just any country.
  tell float8 not null default 0
);
insert into private.lookalikes (country, others, tell) values
('CN', '{TW}', 0.5),
('TW', '{CN,JP}', 0.35),
('JP', '{TW,CN}', 0.6),
('TH', '{MY}', 0.5),
('MY', '{TH,IN}', 0.35),
('IN', '{TH,MY}', 0.5),
('IL', '{CY,TR}', 0.6),
('TR', '{AZ,GR,CY}', 0.2),
('AZ', '{TR,RU}', 0.1),
('CY', '{GR,TR,IL}', 0.1),
('GR', '{CY}', 0.5),
('RU', '{UA,RS}', 0.4),
('UA', '{RU,RS}', 0.1),
('RS', '{ME,HR,RO,SI}', 0),
('ME', '{HR,RS,SI}', 0),
('HR', '{SI,ME,RS,IT}', 0),
('SI', '{HR,AT,SK,CZ}', 0),
('SK', '{CZ,PL,HU,SI}', 0),
('CZ', '{SK,PL,AT,HU}', 0),
('PL', '{CZ,SK,HU}', 0.15),
('HU', '{SK,RO,CZ,PL}', 0.1),
('RO', '{HU,RS,IT}', 0),
('IT', '{ES,HR,CH,FR}', 0.2),
('ES', '{PT,IT,AR}', 0.2),
('PT', '{ES,BR,IT}', 0.1),
('FR', '{BE,CH,LU,ES}', 0.2),
('BE', '{NL,FR,LU}', 0.1),
('NL', '{BE,DE,DK}', 0.3),
('LU', '{BE,DE,FR}', 0),
('DE', '{AT,CH,LU,NL}', 0.2),
('AT', '{DE,CH,SI,CZ}', 0),
('CH', '{AT,DE,FR,IT}', 0),
('DK', '{SE,NO,NL,DE}', 0),
('SE', '{NO,FI,DK}', 0),
('NO', '{SE,FI,FO,DK}', 0.1),
('FI', '{SE,NO}', 0.1),
('FO', '{NO,IE,GB}', 0.1),
('GB', '{IE}', 0.3),
('IE', '{GB}', 0),
('US', '{CA,AU}', 0.4),
('CA', '{US}', 0),
('AU', '{NZ,US}', 0.2),
('NZ', '{AU,GB,IE}', 0.1),
('AR', '{CL,EC,ES}', 0),
('CL', '{AR,EC}', 0),
('EC', '{CL,BR,AR}', 0),
('BR', '{EC,PT,AR}', 0.3),
('BJ', '{MG}', 0.2),
('MG', '{BJ,MU}', 0),
('MU', '{MG,NC,PF}', 0),
('NC', '{PF,MU,BL}', 0),
('PF', '{NC,MU,BL}', 0),
('BL', '{PF,NC,MU}', 0);

/**
 * Where a bot of this rating marks the map. This is the only place that decides
 * how well bots play, so statistics of real players can replace it later.
 */
create or replace function private.bot_guess(p_place text, p_rating int, out latitude float8, out longitude float8)
language plpgsql volatile set search_path = '' as $$
declare
  skill float8 := least(1, p_rating / 1250.0);
  knows float8 := 0.15 + 0.67 * skill;
  place private.locations;
  spot private.locations;
  alike private.lookalikes;
  mistaken text;
  blur float8;
begin
  select * into strict place from private.locations where id = p_place;
  select * into alike from private.lookalikes where country = place.country;
  knows := knows + (1 - knows) * coalesce(alike.tell, 0);

  if random() < knows then
    if random() < 0.06 + 0.3 * skill then
      -- A sign gave the town away.
      spot := place;
      blur := 0.3;
    else
      -- The right country. Better bots compare more places before they choose one.
      select * into spot from (
        select * from private.locations l
        where l.country = place.country and l.id <> place.id and l.video_by is null
        order by random() limit 1 + round((0.5 + random()) * (1 + 4 * skill))) l
      order by private.distance_km(l.latitude, l.longitude, place.latitude, place.longitude) limit 1;
      blur := 0.4;
    end if;
  else
    -- The first lookalikes are the likeliest.
    mistaken := alike.others[1 + floor(power(random(), 1.5) * cardinality(alike.others))::int];
    -- To a beginner much of Europe looks the same.
    if alike.tell < 0.35 and random() < 0.75 * (1 - skill) then
      select a.country into mistaken from private.lookalikes a join public.countries c on c.code = a.country
      where c.continent = 'Europe' and a.tell < 0.35 and a.country <> place.country
        and exists (select 1 from public.countries h where h.code = place.country and h.continent = 'Europe')
      order by random() limit 1;
      mistaken := coalesce(mistaken, alike.others[1]);
    end if;
    select * into spot from private.locations l
    where l.country = mistaken and l.video_by is null order by random() limit 1;
    if spot.id is null then
      -- A country that is not in the list: somewhere across the nearest border.
      select * into spot from private.locations l
      where l.country <> place.country and l.video_by is null
      order by private.distance_km(l.latitude, l.longitude, place.latitude, place.longitude) limit 1;
    end if;
    blur := 0.4;
  end if;
  if spot.id is null then
    spot := place;
    blur := 1;
  end if;

  -- Never the exact street, and not in the sea or across a border.
  for i in 1..6 loop
    latitude := greatest(-85, least(85, spot.latitude + (random() + random() - 1) * blur));
    longitude := spot.longitude + (random() + random() - 1) * blur;
    longitude := longitude - 360 * round(longitude / 360);
    exit when private.country_at(latitude, longitude) = spot.country;
    blur := blur / 2;
  end loop;
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
