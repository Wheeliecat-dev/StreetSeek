-- Duels show Google Street View only, so both players always see the same pictures.

/** Google has a picture within 100 m. The seed clears it for the places in data/no-street-view.txt. */
alter table private.locations add column street_view boolean not null default true;

alter table private.duels drop constraint duels_ended_check, add constraint duels_ended_check
  check (ended in ('played', 'forfeit', 'abandoned', 'unavailable'));

do $migration$
declare
  before constant text := pg_get_functiondef('private.pick_location(private.games)'::regprocedure);
  old constant text := 'from private.playable(p_game.mode, p_game.country) p';
begin
  if length(before) - length(replace(before, old, '')) <> 2 * length(old) then
    raise exception 'pick_location has changed';
  end if;
  execute replace(before, old,
    'from (select * from private.playable(p_game.mode, p_game.country) x where p_game.duel is null or x.street_view) p');
end $migration$;

/** Google refuses to show anything. Before the first street starts, that ends the match without a loser. */
create function public.duel_unavailable(p_duel uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare own private.duels := private.own_duel(p_duel);
begin
  if own.started_at is not null and own.finished_at is null and not exists (
    select 1 from private.duel_rounds r where r.duel = p_duel and r.starts_at <= clock_timestamp())
  then
    perform private.finish_duel(own, 'unavailable', null);
  end if;
  return private.duel_reply(p_duel);
end $$;
revoke execute on function public.duel_unavailable(uuid) from public, anon, authenticated;
grant execute on function public.duel_unavailable(uuid) to authenticated;
