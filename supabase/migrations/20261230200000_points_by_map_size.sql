-- In Europe and One country everybody is close by the world's standards, so scores were
-- nearly equal. There the points now drop faster: the smaller the map, the faster.

/** How fast the points drop in One country. scripts/build-seed.mjs keeps this up to date. */
alter table public.countries add column scale_km int not null default 500 check (scale_km > 0);
update public.countries c set scale_km = v.scale from (values
  ('AF',277), ('AL',61), ('DZ',474), ('AS',10), ('AD',10), ('AO',337), ('AI',10), ('AQ',500), ('AG',10), ('AR',500),
  ('AM',63), ('AW',10), ('AU',500), ('AT',107), ('AZ',102), ('BS',24), ('BH',10), ('BD',132), ('BB',10), ('BY',138),
  ('BE',58), ('BZ',54), ('BJ',127), ('BM',10), ('BT',62), ('BO',325), ('BA',72), ('BW',232), ('BR',500), ('IO',10),
  ('VG',10), ('BN',29), ('BG',102), ('BF',177), ('BI',52), ('KH',125), ('CM',253), ('CA',500), ('KY',10), ('CF',288),
  ('TD',350), ('CL',500), ('CN',500), ('CO',381), ('KM',11), ('CK',10), ('CR',84), ('HR',109), ('CU',195), ('CW',10),
  ('CY',29), ('CZ',92), ('CI',163), ('KP',132), ('CD',494), ('DK',69), ('DJ',44), ('DM',10), ('DO',77), ('EC',159),
  ('EG',269), ('SV',48), ('GQ',44), ('ER',159), ('EE',72), ('ET',345), ('FO',11), ('FK',34), ('FM',10), ('FJ',37),
  ('FI',207), ('FR',256), ('PF',10), ('TF',29), ('GA',157), ('GE',103), ('DE',179), ('GH',144), ('GR',177), ('GL',500),
  ('GD',10), ('GU',10), ('GT',104), ('GG',10), ('GN',168), ('GW',64), ('GY',164), ('HT',62), ('HM',10), ('HN',129),
  ('HK',10), ('HU',100), ('IS',103), ('IN',500), ('ID',356), ('IR',404), ('IQ',216), ('IE',87), ('IM',10), ('IL',77),
  ('IT',252), ('JM',40), ('JP',339), ('JE',10), ('JO',104), ('KZ',500), ('KE',239), ('SZ',36), ('KI',10), ('XK',35),
  ('KW',42), ('KG',171), ('LA',207), ('LV',85), ('LB',37), ('LS',53), ('LR',108), ('LY',364), ('LI',10), ('LT',78),
  ('LU',16), ('MO',10), ('MG',280), ('MW',154), ('MY',216), ('MV',10), ('ML',400), ('MT',10), ('MH',10), ('MR',314),
  ('MU',12), ('MX',500), ('MD',72), ('MC',10), ('MN',447), ('ME',40), ('MS',10), ('MA',372), ('MZ',356), ('MM',379),
  ('NA',320), ('NR',10), ('NP',152), ('NL',69), ('NC',76), ('NZ',163), ('NI',113), ('NE',354), ('NG',281), ('NU',10),
  ('NF',10), ('MK',45), ('MP',10), ('NO',434), ('OM',225), ('PK',356), ('PW',10), ('PS',24), ('PA',116), ('PG',312),
  ('PY',209), ('PE',410), ('PH',214), ('PN',10), ('PL',157), ('PT',106), ('PR',36), ('QA',33), ('CV',10), ('KR',124),
  ('CG',212), ('RO',149), ('RU',500), ('RW',49), ('SH',10), ('KN',10), ('LC',10), ('PM',10), ('VC',10), ('BL',10),
  ('MF',10), ('WS',12), ('SM',10), ('SA',458), ('SN',137), ('RS',91), ('SC',10), ('SL',79), ('SG',10), ('SX',10),
  ('SK',77), ('SI',48), ('SB',39), ('SO',318), ('ZA',355), ('GS',29), ('SS',260), ('ES',240), ('LK',82), ('SD',390),
  ('SR',107), ('SE',276), ('CH',67), ('SY',136), ('ST',10), ('TW',70), ('TJ',138), ('TZ',285), ('TH',312), ('GM',56),
  ('TL',50), ('TG',99), ('TO',10), ('TT',23), ('TN',146), ('TR',299), ('TM',247), ('TC',10), ('TV',10), ('UG',146),
  ('UA',255), ('AE',103), ('GB',224), ('US',500), ('VI',10), ('UY',122), ('UZ',284), ('VU',24), ('VA',10), ('VE',328),
  ('VN',303), ('WF',10), ('EH',129), ('YE',247), ('ZM',279), ('ZW',185), ('AX',10)) v(code, scale)
where c.code = v.code;

/** Points for a street, or 0 without a guess. Mirrors pointsFor() in src/lib/scoring.ts. */
create function private.points(p_mode text, p_country text, p_km float8) returns int
language sql stable set search_path = '' as $$
  select coalesce(case
    when p_mode not in ('europe', 'country') then round(5000 * exp(-p_km / 2000))
    when p_km <= 0.2 then 5000
    else (select round(4000 * exp(-p_km / s.scale) + 1000 * exp(-p_km / least(25, s.scale)))
      from (select case when p_mode = 'europe' then 500.0::float8
        else coalesce((select c.scale_km from public.countries c where c.code = p_country), 500)::float8 end as scale) s)
    end, 0)::int
$$;

-- Small changes to long functions. Each must match exactly once.
do $migration$
declare
  change record;
  before text;
begin
  for change in select * from (values
    ('public.submit_guess(uuid,double precision,double precision)', 'coalesce(round(5000 * exp(-distance / 2000)), 0)',
      'private.points(game.mode, place.country, distance)'),
    ('public.import_games(jsonb)', 'coalesce(round(5000 * exp(-k.km / 2000)), 0)',
      'private.points(entry ->> ''mode'', r.value ->> ''country'', k.km)'),
    ('private.resolve_duel_round(private.duels,private.duel_rounds)', 'coalesce(round(5000 * exp(-k.km / 2000)), 0)',
      'private.points(d.mode, l.country, k.km)')
  ) c(fn, old, new) loop
    before := replace(pg_get_functiondef(change.fn::regprocedure), chr(13), '');
    if length(before) - length(replace(before, change.old, '')) <> length(change.old) then
      raise exception '% has changed: %', change.fn, change.old;
    end if;
    execute replace(before, change.old, change.new);
  end loop;
end $migration$;

-- Earlier games get the points of today, or nobody could beat them any more. The distance
-- was always kept. Duels keep theirs, because those decided who won. Badges stay.
update private.rounds r set score = private.points(g.mode, r.country, r.km)
from private.games g
where g.id = r.game_id and g.mode in ('europe', 'country') and g.duel is null and r.submitted_at is not null;
update public.profiles p set xp = private.player_xp(p.id)
where exists (select 1 from private.games g where g.user_id = p.id and g.mode in ('europe', 'country') and g.duel is null);
delete from private.leaderboards;

revoke execute on all functions in schema private from public, anon, authenticated;
