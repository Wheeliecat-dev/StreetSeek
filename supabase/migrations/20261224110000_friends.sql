-- Friends, and inviting them to a duel.
--
-- Everybody has a personal code. Sharing it is the yes of one side, using it is
-- the yes of the other, so there are no requests to answer. A new code makes the
-- old one useless. Friends see each other's profile, also when it is private.

create table private.friend_codes (
  user_id uuid primary key references public.profiles on delete cascade,
  code text not null unique
);

/** Two rows per friendship, one from each side. */
create table private.friends (
  user_id uuid not null references public.profiles on delete cascade,
  friend uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  primary key (user_id, friend),
  check (user_id <> friend)
);
create index friends_friend on private.friends (friend);

/** Friends asked into a room. An invitation goes away with the room. */
create table private.duel_invites (
  duel uuid not null references private.duels on delete cascade,
  friend uuid not null references public.profiles on delete cascade,
  declined boolean not null default false,
  created_at timestamptz not null default clock_timestamp(),
  primary key (duel, friend)
);
create index duel_invites_friend on private.duel_invites (friend);

-- ---------------------------------------------------------------- internals

create function private.are_friends(p_a uuid, p_b uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from private.friends f where f.user_id = p_a and f.friend = p_b)
$$;

/** Gives the player a code nobody else has, instead of any earlier one. */
create function private.draw_friend_code(p_user uuid) returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  drawn text;
begin
  loop
    -- gen_random_uuid is a secure source, random() is not.
    select string_agg(substr(alphabet, 1 + get_byte(uuid_send(gen_random_uuid()), 0) % length(alphabet), 1), '')
      into drawn from generate_series(1, 8);
    begin
      insert into private.friend_codes (user_id, code) values (p_user, drawn)
      on conflict (user_id) do update set code = excluded.code;
      return drawn;
    exception when unique_violation then
      -- Somebody else has this code. Draw again.
    end;
  end loop;
end $$;

create function private.owner_of_code(p_code text) returns uuid
language sql stable set search_path = '' as $$
  select user_id from private.friend_codes where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'))
$$;

/** Rooms a friend is still waiting in. */
create function private.open_invites(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'duel', d.id, 'code', d.code, 'from', p.username, 'character', p.character,
    'mode', d.mode, 'seconds', d.seconds, 'bestOf', d.best_of) order by i.created_at desc), '[]')
  from private.duel_invites i
    join private.duels d on d.id = i.duel
    join public.profiles p on p.id = d.host
  where i.friend = p_user and not i.declined and d.started_at is null
    and d.host_seen > now() - interval '30 seconds' and private.are_friends(p_user, d.host)
$$;

-- ---------------------------------------------------------------- API

/** The player's own code and friends, newest first. */
create function public.my_friends() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  own_code text;
begin
  -- The lock keeps two first visits at once from drawing two codes.
  perform 1 from public.profiles where id = player for update;
  select code into own_code from private.friend_codes where user_id = player;
  own_code := coalesce(own_code, private.draw_friend_code(player));
  return jsonb_build_object('code', own_code, 'friends', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'username', p.username, 'country', p.country, 'character', p.character, 'xp', p.xp, 'since', f.created_at,
      'won', record.won, 'lost', record.lost,
      'invited', (
        select case when i.declined then 'declined' else 'waiting' end
        from private.duel_invites i join private.duels d on d.id = i.duel
        where i.friend = p.id and d.host = player and d.started_at is null
        order by i.created_at desc limit 1)
    ) order by f.created_at desc, p.username), '[]')
    from private.friends f join public.profiles p on p.id = f.friend,
      lateral (
        select count(*) filter (where (d.winner = 'host') = (d.host = player)) as won,
          count(*) filter (where (d.winner = 'host') <> (d.host = player)) as lost
        from private.duels d
        where d.winner in ('host', 'guest')
          and (d.host = player and d.guest = p.id or d.host = p.id and d.guest = player)) record
    where f.user_id = player));
end $$;

/** Asked every few seconds, so it stays small. The number tells when to ask for the friends again. */
create function public.my_invites() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'friends', (select count(*) from private.friends f where f.user_id = u.id),
    'invites', private.open_invites(u.id))
  from (select private.require_user() as id) u
$$;

/** Replaces the player's code. Friends stay. */
create function public.renew_friend_code() returns text
language sql volatile security definer set search_path = '' as $$
  select private.draw_friend_code(private.require_user())
$$;

/** Whose code this is, or null. Knowing somebody's code is enough to see their name. */
create function public.friend_of_code(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('username', p.username, 'character', p.character,
    'own', p.id = u.id, 'already', private.are_friends(u.id, p.id))
  from (select private.require_user() as id) u
    join public.profiles p on p.id = private.owner_of_code(p_code)
$$;

/** Makes the player and the owner of the code friends. Returns the name of the new friend. */
create function public.add_friend(p_code text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  other uuid := private.owner_of_code(p_code);
begin
  if other is null then raise exception 'There is no player with this code'; end if;
  if other = player then raise exception 'This is your own code. Send it to a friend.'; end if;
  -- Always in the same order, so two players adding each other cannot block one another.
  perform 1 from public.profiles where id in (player, other) order by id for update;
  if not private.are_friends(player, other) then
    if (select count(*) from private.friends where user_id = player) >= 100 then
      raise exception 'You have 100 friends, which is the most you can have';
    end if;
    if (select count(*) from private.friends where user_id = other) >= 100 then
      raise exception 'This player already has the most friends you can have';
    end if;
    insert into private.friends (user_id, friend) values (player, other), (other, player);
  end if;
  return (select username from public.profiles where id = other);
end $$;

create function public.remove_friend(p_username text) returns void
language sql volatile security definer set search_path = '' as $$
  delete from private.friends f using public.profiles p, (select private.require_user() as id) u
  where lower(p.username) = lower(p_username)
    and (f.user_id = u.id and f.friend = p.id or f.user_id = p.id and f.friend = u.id)
$$;

/** Asks a friend into the room the player is waiting in. */
create function public.invite_friend(p_duel uuid, p_username text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
  other uuid;
begin
  select p.id into other from public.profiles p
  where lower(p.username) = lower(p_username) and private.are_friends(auth.uid(), p.id);
  if other is null then raise exception 'This player is not one of your friends'; end if;
  -- A rematch has no code: it is for the same two players only.
  if own.started_at is not null or own.code is null then raise exception 'This room is not open to others'; end if;
  insert into private.duel_invites (duel, friend) values (p_duel, other) on conflict do nothing;
end $$;

create function public.decline_invite(p_duel uuid) returns void
language sql volatile security definer set search_path = '' as $$
  update private.duel_invites set declined = true where duel = p_duel and friend = private.require_user()
$$;

-- Friends see each other's profile, whatever its visibility.
do $migration$
declare
  before constant text := pg_get_functiondef('public.get_profile(text)'::regprocedure);
  after constant text := replace(before, 'or id = (select auth.uid())',
    'or id = (select auth.uid()) or private.are_friends((select auth.uid()), id)');
begin
  if after = before then raise exception 'get_profile has changed'; end if;
  execute after;
end $migration$;

revoke execute on all functions in schema private from public, anon, authenticated;
do $grants$
declare fn regprocedure;
begin
  for fn in select p.oid from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in ('my_friends', 'my_invites', 'renew_friend_code',
      'friend_of_code', 'add_friend', 'remove_friend', 'invite_friend', 'decline_invite')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end $grants$;
