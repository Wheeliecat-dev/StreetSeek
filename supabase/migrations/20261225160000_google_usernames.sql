-- Somebody who signs up with Google starts with their first name as username.
-- The email address is never used, because usernames are public.

create or replace function private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  given text := coalesce(nullif(trim(new.raw_user_meta_data ->> 'given_name'), ''),
    split_part(trim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), ' ', 1));
  base text;
begin
  -- Usernames take plain letters only: José becomes Jose, Jean-Luc becomes JeanLuc.
  given := replace(replace(replace(translate(given, 'øØłŁđĐıİ', 'oOlLdDiI'), 'ß', 'ss'), 'æ', 'ae'), 'Æ', 'Ae');
  base := left(regexp_replace(normalize(given, NFD), '[^A-Za-z0-9]', '', 'g'), 15);
  if base ~ '[A-Za-z]' then
    if length(base) >= 3 then
      insert into public.profiles (id, username) values (new.id, base) on conflict do nothing;
      if found then return new; end if;
    end if;
    -- Taken or too short, so digits go behind it.
    for i in 1..10 loop
      insert into public.profiles (id, username)
      values (new.id, base || '_' || (100 + floor(random() * 9900))::int) on conflict do nothing;
      if found then return new; end if;
    end loop;
  end if;
  insert into public.profiles (id, username)
  values (new.id, 'player_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  return new;
end $$;
