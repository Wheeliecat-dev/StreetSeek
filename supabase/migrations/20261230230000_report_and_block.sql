-- Reporting and blocking players.
--
-- Two players of whom one has blocked the other cannot be friends, enter each
-- other's rooms or meet in ranked. Nobody is told that they are blocked.
-- Reports go to the owner of the site, who can reset a name and a text.

create table private.blocks (
  user_id uuid not null references public.profiles on delete cascade,
  blocked uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  primary key (user_id, blocked),
  check (user_id <> blocked)
);
create index blocks_blocked on private.blocks (blocked);

create table private.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references public.profiles on delete cascade,
  reported uuid not null references public.profiles on delete cascade,
  reason text not null check (reason in ('name', 'text', 'cheating', 'behaviour', 'other')),
  note text not null check (length(note) <= 500),
  -- What the player looked like, because they can change it afterwards.
  username text not null,
  bio text not null,
  created_at timestamptz not null default clock_timestamp(),
  settled_at timestamptz,
  check (reporter <> reported)
);
create unique index reports_open on private.reports (reporter, reported) where settled_at is null;
create index reports_reported on private.reports (reported);

-- ---------------------------------------------------------------- internals

/** Whether one of the two has blocked the other. */
create function private.blocked(p_a uuid, p_b uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from private.blocks b
    where b.user_id = p_a and b.blocked = p_b or b.user_id = p_b and b.blocked = p_a)
$$;

/** Somebody else, by name. */
create function private.other_player(p_username text) returns uuid
language plpgsql stable set search_path = '' as $$
declare
  other uuid;
begin
  select id into other from public.profiles where lower(username) = lower(p_username);
  if other is null then raise exception 'There is no player with this name'; end if;
  if other = private.require_user() then raise exception 'This is your own name'; end if;
  return other;
end $$;

/** Somebody who is blocked cannot use the code, and sees the same as with a wrong code. */
create or replace function private.owner_of_code(p_code text) returns uuid
language sql stable set search_path = '' as $$
  select user_id from private.friend_codes
  where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) and not private.blocked(auth.uid(), user_id)
$$;

do $migration$
declare
  change record;
  before text;
  after text;
begin
  for change in select * from (values
    ('private.enter_room(uuid,uuid)', E'begin\n',
      E'begin\n  if exists (select 1 from private.duels d where d.id = p_duel and private.blocked(p_player, d.host))\n'
      || E'    or exists (select 1 from private.duel_lobby l where l.duel = p_duel and private.blocked(p_player, l.user_id)) then\n'
      || E'    raise exception ''This room is not open to others'';\n  end if;\n'),
    ('public.duel_again(uuid)', 'where s.user_id is not null) < 2',
      'where s.user_id is not null and not private.blocked(player, s.user_id)) < 2'),
    ('public.find_ranked()', 'where q.user_id <> player and', 'where q.user_id <> player and not private.blocked(player, q.user_id) and'),
    ('public.find_ranked()', 'from private.bots b
    where not exists', 'from private.bots b
    where not private.blocked(player, b.id) and not exists')
  ) c(fn, old, new)
  loop
    before := replace(pg_get_functiondef(change.fn::regprocedure), E'\r', '');
    after := replace(before, replace(change.old, E'\r', ''), replace(change.new, E'\r', ''));
    if after = before then raise exception '% has changed', change.fn; end if;
    execute after;
  end loop;
end $migration$;

-- ---------------------------------------------------------------- API

/** The names of everybody the player has blocked, newest first. */
create function public.my_blocks() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(p.username order by b.created_at desc, p.username), '[]')
  from private.blocks b join public.profiles p on p.id = b.blocked
  where b.user_id = private.require_user()
$$;

/** Also ends a friendship, and empties the rooms that the two wait in together. */
create function public.block_player(p_username text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  other uuid := private.other_player(p_username);
begin
  -- In the same order as add_friend, so a friendship cannot start meanwhile.
  perform 1 from public.profiles where id in (player, other) order by id for update;
  if (select count(*) from private.blocks where user_id = player) >= 500 then
    raise exception 'You have blocked 500 players, which is the most you can block';
  end if;
  insert into private.blocks (user_id, blocked) values (player, other) on conflict do nothing;
  delete from private.friends where user_id = player and friend = other or user_id = other and friend = player;
  delete from private.duel_lobby l using private.duels d
  where d.id = l.duel and d.started_at is null
    and (d.host = player and l.user_id = other or d.host = other and l.user_id = player);
end $$;

create function public.unblock_player(p_username text) returns void
language sql volatile security definer set search_path = '' as $$
  delete from private.blocks b using public.profiles p
  where b.user_id = private.require_user() and p.id = b.blocked and lower(p.username) = lower(p_username)
$$;

/** Tells the owner about a player. A second report of the same player replaces the first while it is open. */
create function public.report_player(p_username text, p_reason text, p_note text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid := private.require_user();
  other uuid := private.other_player(p_username);
begin
  perform 1 from public.profiles where id = player for update;
  if (select count(*) from private.reports where reporter = player and created_at > now() - interval '1 day') >= 10 then
    raise exception 'You have sent many reports today. Try again tomorrow.';
  end if;
  insert into private.reports (reporter, reported, reason, note, username, bio)
  select player, other, p_reason, trim(coalesce(p_note, '')), p.username, p.bio from public.profiles p where p.id = other
  on conflict (reporter, reported) where settled_at is null
    do update set reason = excluded.reason, note = excluded.note, username = excluded.username, bio = excluded.bio,
      created_at = excluded.created_at;
end $$;

/** Reports that wait for an answer, oldest first. Null for everybody but the owner. */
create function public.open_reports() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.owners where user_id = auth.uid()) then return null; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', r.id, 'reason', r.reason, 'note', r.note, 'at', r.created_at, 'by', b.username,
      'username', p.username, 'bio', p.bio, 'reportedName', r.username, 'reportedBio', r.bio,
      'bot', exists (select 1 from private.bots x where x.id = p.id)) order by r.created_at), '[]')
    from private.reports r
      join public.profiles p on p.id = r.reported
      join public.profiles b on b.id = r.reporter
    where r.settled_at is null);
end $$;

/** Closes every open report of the same player. p_reset also gives them a neutral name and empties their text. */
create function public.settle_report(p_report uuid, p_reset boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  player uuid;
begin
  if not exists (select 1 from private.owners where user_id = auth.uid()) then raise exception 'Only the owner can do this'; end if;
  select reported into player from private.reports where id = p_report;
  if p_reset and not exists (select 1 from private.bots where id = player) then
    update public.profiles set bio = '',
      username = 'player_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10) where id = player;
  end if;
  update private.reports set settled_at = now() where reported = player and settled_at is null;
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
do $grants$
declare fn regprocedure;
begin
  for fn in select p.oid from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in ('my_blocks', 'block_player', 'unblock_player',
      'report_player', 'open_reports', 'settle_report')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end $grants$;
