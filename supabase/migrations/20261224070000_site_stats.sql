-- Visitor numbers for the owner of the site.
--
-- Only totals per day are kept. To count a visitor once a day, the address and browser
-- are turned into a code with a random salt. The codes and the salt of a day are erased
-- on the first visit of the next day, so nobody can be followed from day to day.

/** Who may see the numbers. Filled by hand, never through the API. */
create table private.owners (
  user_id uuid primary key references public.profiles on delete cascade
);

create table private.tallies (
  day date not null,
  event text not null,
  detail text not null,
  total int not null default 0,
  primary key (day, event, detail)
);

create table private.visit_salts (
  day date primary key,
  salt uuid not null default gen_random_uuid()
);
create table private.visitors (
  day date not null references private.visit_salts on delete cascade,
  code bytea not null,
  events int not null default 1,
  primary key (day, code)
);

create function private.bump(p_event text, p_detail text) returns void
language sql volatile set search_path = '' as $$
  insert into private.tallies as t (day, event, detail, total) values (private.today(), p_event, p_detail, 1)
  on conflict (day, event, detail) do update set total = t.total + 1
$$;

/** Counts one event. Says nothing back, also when it is ignored. */
create function public.tally(p_event text, p_detail text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  agent text := coalesce(headers ->> 'user-agent', '');
  today date := private.today();
  secret uuid;
  seen int;
begin
  if p_event is null or p_event not in ('view', 'source', 'start', 'finish', 'click')
    or p_detail is null or p_detail !~ '^[a-z0-9.-]{1,60}$'
    or agent ~* 'bot|crawl|spider|headless|lighthouse'
    or exists (select 1 from private.owners where user_id = auth.uid()) then
    return;
  end if;

  select salt into secret from private.visit_salts where day = today;
  if secret is null then
    delete from private.visit_salts where day < today;
    insert into private.visit_salts (day) values (today) on conflict do nothing;
    select salt into secret from private.visit_salts where day = today;
  end if;

  insert into private.visitors as v (day, code) values (today, sha256(convert_to(concat_ws('|', secret,
    coalesce(headers ->> 'cf-connecting-ip', split_part(headers ->> 'x-forwarded-for', ',', 1)), agent), 'UTF8')))
  on conflict (day, code) do update set events = v.events + 1
  returning events into seen;
  if seen = 1 then perform private.bump('visitor', 'all'); end if;
  -- Far more than a day of playing, so this is a script.
  if seen > 1000 then return; end if;

  -- Made-up details cannot fill the table.
  if not exists (select 1 from private.tallies where day = today and event = p_event and detail = p_detail)
    and (select count(*) from private.tallies where day = today and event = p_event) >= 100 then
    p_detail := 'other';
  end if;
  perform private.bump(p_event, p_detail);
end $$;

/** The numbers of the last days, today included, or of all days with 0. Null for everybody but the owner. */
create function public.site_stats(p_days int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := private.today();
  since date := case when p_days > 0 then private.today() - least(p_days, 3650) + 1 else '2000-01-01' end;
  -- Days before the counting began would look like days without visitors.
  first_day date;
begin
  if not exists (select 1 from private.owners where user_id = auth.uid()) then return null; end if;
  select greatest(since, coalesce(min(day), today)) into first_day from private.tallies;
  return jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('day', d.day, 'visitors', d.visitors, 'views', d.views,
        'starts', d.starts, 'finishes', d.finishes) order by d.day)
      from (select s.day::date as day,
          coalesce(sum(t.total) filter (where t.event = 'visitor'), 0) as visitors,
          coalesce(sum(t.total) filter (where t.event = 'view'), 0) as views,
          coalesce(sum(t.total) filter (where t.event = 'start'), 0) as starts,
          coalesce(sum(t.total) filter (where t.event = 'finish'), 0) as finishes
        from generate_series(first_day::timestamp, today::timestamp, interval '1 day') s(day)
        left join private.tallies t on t.day = s.day::date
        group by s.day) d),
    'details', (select coalesce(jsonb_agg(jsonb_build_object('event', e.event, 'detail', e.detail, 'total', e.total)
        order by e.total desc, e.detail), '[]')
      from (select event, detail, sum(total) as total from private.tallies
        where day >= since and event <> 'visitor' group by event, detail) e),
    'players', (select count(*) from public.profiles p
      where not exists (select 1 from private.bots b where b.id = p.id)),
    'newPlayers', (select count(*) from public.profiles p
      where (p.created_at at time zone 'UTC')::date >= since
        and not exists (select 1 from private.bots b where b.id = p.id)),
    'activePlayers', (select count(distinct g.user_id) from private.games g
      where not g.imported and (g.started_at at time zone 'UTC')::date >= since
        and not exists (select 1 from private.bots b where b.id = g.user_id)),
    'duels', (select count(*) from private.duels d
      where not d.ranked and (d.started_at at time zone 'UTC')::date >= since),
    'ranked', (select count(*) from private.duels d
      where d.ranked and (d.started_at at time zone 'UTC')::date >= since));
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.tally(text, text), public.site_stats(int) from public, anon, authenticated;
grant execute on function public.tally(text, text) to anon, authenticated;
grant execute on function public.site_stats(int) to authenticated;
