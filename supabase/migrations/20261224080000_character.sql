-- How a player's character looks: one letter per part, see src/lib/character.ts.
-- Null until the player makes one. my_player and get_profile return the whole
-- profile, so they need no change.
alter table public.profiles
  add column character text check (character ~ '^[a-z]{1,20}$');
grant update (character) on public.profiles to authenticated;
