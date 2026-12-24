-- More about visitors for the owner, next to the other totals in site_stats.sql.
--
-- The first event of a visitor on a day also counts the country, device, browser and
-- language. The first page of the day is kept with the visitor's code, to tell which
-- pages lead to new accounts, and is erased together with that code.

alter table private.visitors
  add column first_page text,
  add column joined boolean not null default false;

/** Adds one to a total of today. Made-up details cannot fill the table. */
create or replace function private.bump(p_event text, p_detail text) returns void
language plpgsql volatile set search_path = '' as $$
declare
  today date := private.today();
begin
  if not exists (select 1 from private.tallies where day = today and event = p_event and detail = p_detail)
    and (select count(*) from private.tallies where day = today and event = p_event) >= 100 then
    p_detail := 'other';
  end if;
  insert into private.tallies as t (day, event, detail, total) values (today, p_event, p_detail, 1)
  on conflict (day, event, detail) do update set total = t.total + 1;
end $$;

/** Tablets that ask for the desktop site, as iPads do, count as computers. */
create function private.device_of(p_agent text) returns text
language sql immutable set search_path = '' as $$
  select case
    when p_agent ~* 'ipad|tablet|kindle|silk' or (p_agent ~* 'android' and p_agent !~* 'mobile') then 'tablet'
    when p_agent ~* 'mobi|iphone|ipod|android' then 'phone'
    when p_agent ~* 'windows|macintosh|x11|linux|cros' then 'computer'
    else 'unknown' end
$$;

/** The order matters: most browsers also name Chrome or Safari. */
create function private.browser_of(p_agent text) returns text
language sql immutable set search_path = '' as $$
  select case
    when p_agent ~* 'edg(e|a|ios)?/' then 'edge'
    when p_agent ~* 'opr/|opera|opt/' then 'opera'
    when p_agent ~* 'samsungbrowser' then 'samsung'
    when p_agent ~* 'firefox|fxios' then 'firefox'
    when p_agent ~* 'chrome|crios' then 'chrome'
    when p_agent ~* 'safari' then 'safari'
    else 'unknown' end
$$;

/** Counts one event. Says nothing back, also when it is ignored. */
create or replace function public.tally(p_event text, p_detail text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  agent text := coalesce(headers ->> 'user-agent', '');
  -- Cloudflare's guess from the address. XX and T1 stand for unknown and Tor.
  country text := lower(headers ->> 'cf-ipcountry');
  today date := private.today();
  secret uuid;
  visitor private.visitors;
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
  returning * into visitor;
  if visitor.events = 1 then
    perform private.bump('visitor', 'all');
    perform private.bump('country', case when country ~ '^[a-z]{2}$' and country <> 'xx' then country else 'unknown' end);
    perform private.bump('device', private.device_of(agent));
    perform private.bump('browser', private.browser_of(agent));
    -- The browser names its favourite language first, as in "nl-NL,nl;q=0.9,en;q=0.8".
    perform private.bump('language', coalesce(substring(lower(headers ->> 'accept-language') from '^\s*([a-z]{2,3})(?![a-z])'), 'unknown'));
  end if;
  -- Far more than a day of playing, so this is a script.
  if visitor.events > 1000 then return; end if;

  if p_event = 'view' and visitor.first_page is null then
    visitor.first_page := p_detail;
    update private.visitors set first_page = p_detail where day = today and code = visitor.code;
    perform private.bump('entry', p_detail);
  end if;
  -- An account made today, seen for the first time. Only the page is counted, not whose account it is.
  if not visitor.joined and visitor.first_page is not null and exists (
    select 1 from public.profiles where id = auth.uid() and (created_at at time zone 'UTC')::date = today) then
    update private.visitors set joined = true where day = today and code = visitor.code;
    perform private.bump('joined', visitor.first_page);
  end if;

  perform private.bump(p_event, p_detail);
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
