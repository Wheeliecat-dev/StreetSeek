-- Google gives a limited number of free Street View viewers a day. The game asks
-- here before it creates one, so solo games cannot use up what duels need.
--
-- This only shares the viewers out. The quota in Google Cloud is what prevents charges.

create table private.street_view_loads (
  -- Google's quota day, which starts at midnight in California.
  day date not null,
  user_id uuid references public.profiles on delete set null,
  duel boolean not null
);
create index on private.street_view_loads (day);

/**
 * Whether the caller may create a Google viewer now. A yes counts as one viewer.
 * With a duel, ranked or not, the whole day's supply is open. Without one, a
 * player gets 2 a day, and the last 60 of the day are kept for duels.
 */
create function public.claim_street_view(p_duel uuid default null) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  today date := (now() at time zone 'America/Los_Angeles')::date;
  used int;
begin
  if p_duel is not null and (private.own_duel(p_duel)).ended is not null then
    raise exception 'This duel is over';
  end if;
  -- One claim at a time, so parallel calls cannot slip past the limits.
  lock table private.street_view_loads in share row exclusive mode;
  delete from private.street_view_loads where day < today;
  select count(*) into used from private.street_view_loads where day = today;
  if used >= 160 then return false; end if;
  if p_duel is null and (used >= 100 or (
    select count(*) from private.street_view_loads where day = today and user_id = player and not duel
  ) >= 2) then
    return false;
  end if;
  insert into private.street_view_loads values (today, player, p_duel is not null);
  return true;
end $$;

revoke execute on function public.claim_street_view(uuid) from public, anon, authenticated;
grant execute on function public.claim_street_view(uuid) to authenticated;
