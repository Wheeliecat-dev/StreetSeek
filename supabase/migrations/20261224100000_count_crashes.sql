-- Lets the site count crashes, next to the other totals in site_stats.sql.

/** Counts one event. Says nothing back, also when it is ignored. */
create or replace function public.tally(p_event text, p_detail text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  agent text := coalesce(headers ->> 'user-agent', '');
  today date := private.today();
  secret uuid;
  seen int;
begin
  if p_event is null or p_event not in ('view', 'source', 'start', 'finish', 'click', 'crash')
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
