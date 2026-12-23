-- Lets the browser load the next video while the player is still guessing.
--
-- Only the place is drawn early. The round itself, and so its clock, still starts
-- when the player asks for it. Asking again gives the same place, so this cannot be
-- used to fish for easy ones.

alter table private.games add column next_location text references private.locations on delete set null;

/** The place of the next round of a video game, or null when there is none. */
create function public.peek_round(p_game uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  game private.games := private.own_game(p_game);
  last_n int;
  chosen text := game.next_location;
begin
  select max(n) into last_n from private.rounds where game_id = game.id;
  if game.mode <> 'video' or game.duel is not null or game.finished or last_n >= 5 then return null; end if;
  if chosen is not null then return chosen; end if;

  if game.daily is not null then
    -- pick_daily gives a stand-in while a street is open.
    select d.location_id into chosen from private.daily_places d where d.day = game.daily and d.n = last_n + 1;
  else
    chosen := (private.pick_location(game)).id;
  end if;
  update private.games set next_location = chosen where id = game.id;
  return chosen;
end $$;

revoke execute on function public.peek_round(uuid) from public, anon, authenticated;
grant execute on function public.peek_round(uuid) to authenticated;

/** Adds a round and returns only what the client may know before guessing. */
create or replace function private.issue_round(p_game private.games, p_n int) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  place private.locations;
  round_id uuid;
begin
  select l.* into place from private.locations l
  where l.id = p_game.next_location
    and not exists (select 1 from private.rounds r where r.game_id = p_game.id and r.location_id = l.id);
  if place.id is null then place := private.pick_location(p_game); end if;
  if place.id is null then return null; end if;
  update private.games set next_location = null where id = p_game.id and next_location is not null;
  insert into private.rounds (game_id, n, location_id, country)
  values (p_game.id, p_n, place.id, place.country) returning id into round_id;
  return jsonb_build_object('id', round_id, 'locationId', place.id, 'heading', place.heading);
end $$;
