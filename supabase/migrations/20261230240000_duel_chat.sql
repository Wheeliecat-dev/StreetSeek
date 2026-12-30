-- Chat between the rounds of a duel.
--
-- Only in rooms, where players come with a code, a link or an invitation. Ranked has no
-- chat: players there do not know each other, and some of them are computer players.
-- Messages go along with the state of the duel, so they need no request of their own.

create table private.duel_messages (
  id bigint generated always as identity primary key,
  duel uuid not null references private.duels on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  text text not null check (length(text) between 1 and 200),
  sent_at timestamptz not null default clock_timestamp()
);
create index duel_messages_duel on private.duel_messages (duel, id);
create index duel_messages_user on private.duel_messages (user_id, sent_at);
create index duel_messages_sent on private.duel_messages (sent_at);

/** Between two rounds, and for ten minutes after the match. Not for somebody who left. */
create function private.chat_open(d private.duels, p_side text) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(not d.ranked and p_side <> all (d.gone) and case
    when d.finished_at is not null then d.finished_at > now() - interval '10 minutes'
    else (select r.resolved_at is not null from private.duel_rounds r where r.duel = d.id order by r.n desc limit 1) end, false)
$$;

/** The last fifty messages, or null while the chat is closed. */
create function private.duel_chat(d private.duels, p_side text) returns jsonb
language sql stable set search_path = '' as $$
  select case when private.chat_open(d, p_side) then (
    select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'by', p.username, 'mine', m.user_id = auth.uid(), 'text', m.text) order by m.id), '[]')
    from (select * from private.duel_messages x where x.duel = d.id and not private.blocked(auth.uid(), x.user_id)
      order by x.id desc limit 50) m
      join public.profiles p on p.id = m.user_id) end
$$;

-- Must match exactly once.
do $migration$
declare
  before text := pg_get_functiondef('private.duel_view(uuid,text)'::regprocedure);
  old constant text := '''canGoOn'', private.can_go_on(s.row, auth.uid()),';
begin
  if length(before) - length(replace(before, old, '')) <> length(old) then raise exception 'private.duel_view has changed'; end if;
  execute replace(before, old, old || ' ''chat'', private.duel_chat(s.row, p_side),');
end $migration$;

/** Sends a message to everybody in the match. */
create function public.duel_say(p_duel uuid, p_text text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  own private.duels := private.own_duel(p_duel);
  player uuid := auth.uid();
  message text := left(trim(regexp_replace(coalesce(p_text, ''), '[[:space:][:cntrl:]]+', ' ', 'g')), 200);
begin
  if not private.chat_open(own, private.side_of(own)) then raise exception 'The chat opens again after this round'; end if;
  if (select count(*) from private.duel_messages m where m.user_id = player and m.sent_at > now() - interval '10 seconds') >= 5 then
    raise exception 'You are sending messages too fast. Wait a moment.';
  end if;
  -- Nothing is kept for longer than needed.
  delete from private.duel_messages where sent_at < now() - interval '1 day';
  if message <> '' then insert into private.duel_messages (duel, user_id, text) values (p_duel, player, message); end if;
  return private.duel_reply(p_duel);
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.duel_say(uuid, text) from public, anon, authenticated;
grant execute on function public.duel_say(uuid, text) to authenticated;
