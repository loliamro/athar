-- Playing with a friend in one step. Run after story.sql and story-spring.sql.
-- A player taps "Invite a friend": they are marked as looking for a partner for a day, and send a link.
-- The friend opens the link, gives a name, is given a different piece, and the chapter starts at once for both:
-- opening the link is the friend's yes; sending it was the inviter's. Nothing else changes in the story rules.

alter table public.story_players add column if not exists looking_until timestamptz;
alter table public.story_players drop constraint if exists story_players_how_check;
alter table public.story_players add constraint story_players_how_check check (how in ('ai','chosen','found','auto'));

-- story_join now also accepts 'auto' (a piece given without asking; the player can change it)
create or replace function public.story_join(p_role text, p_why text default null, p_how text default 'chosen') returns story_players
language plpgsql security definer set search_path = public as $$
declare r story_players; fresh boolean;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  if not exists (select 1 from profiles where id = auth.uid()) then raise exception 'add your name first'; end if;
  if p_role not in ('navigator','weaver','farmer','falconer') then raise exception 'unknown piece'; end if;
  if p_how not in ('ai','chosen','auto') then p_how := 'chosen'; end if;
  fresh := not exists (select 1 from story_players where user_id = auth.uid());
  insert into story_players (user_id, role, why, how) values (auth.uid(), p_role, left(p_why, 400), p_how)
    on conflict (user_id) do update set role = excluded.role, why = excluded.why, how = excluded.how
    where story_players.role = excluded.role or not exists (select 1 from story_sessions s where auth.uid() in (s.a, s.b) and s.status in ('active','solved'))
    returning * into r;
  if r.user_id is null then raise exception 'finish or leave your shared chapter before changing your piece'; end if;
  if fresh or not exists (select 1 from story_items where user_id = auth.uid() and key = 'prologue.' || p_role) then
    perform story_give(auth.uid(), null, 0, 'prologue.' || p_role, jsonb_build_object('role', p_role));
  end if;
  return r;
end $$;

-- "I am looking for someone to play with" (set when the player shares an invitation link)
create or replace function public.story_looking() returns timestamptz language sql security definer set search_path = public as $$
  update story_players set looking_until = now() + interval '1 day' where user_id = auth.uid() returning looking_until $$;

-- the friend who opened the link starts the chapter with the one who sent it
create or replace function public.story_play_with(friend uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare me story_players; them story_players; s uuid; pl text;
begin
  select * into me from story_players where user_id = auth.uid();
  select * into them from story_players where user_id = friend;
  if me.user_id is null then raise exception 'take your piece first'; end if;
  if not is_friend(friend) then raise exception 'only your people'; end if;
  if them.user_id is null or them.paused or them.looking_until is null or them.looking_until < now() then raise exception 'their invitation has expired; ask them for a new one'; end if;
  if them.role = me.role then raise exception 'you both carry the same piece'; end if;
  select id into s from story_sessions where chapter = 1 and ((a = friend and b = auth.uid()) or (a = auth.uid() and b = friend)) and status in ('invited','active','solved','reunited') limit 1;
  if s is not null then return s; end if;
  select h.place_id into pl from story_hosts h where h.on_air
    order by (select count(*) from story_sessions x where x.place_id = h.place_id and x.created_at > now() - interval '1 day') limit 1;
  insert into story_sessions (a, b, a_role, b_role, place_id) values (friend, auth.uid(), them.role, me.role, pl) returning id into s;
  insert into story_secrets values (s, 2 + floor(random() * 8)::int, 0, random() < .5, 2 + floor(random() * 8)::int, 0, random() < .5);
  update story_secrets set row_false = 2 + ((row_true - 2 + 1 + floor(random() * 7)::int) % 8),
                           palm_false = 2 + ((palm_true - 2 + 1 + floor(random() * 7)::int) % 8) where session_id = s;
  update story_players set looking_until = null where user_id = friend;
  perform story_accept(s, true);                       -- as the invited one: both receive their pieces now
  perform story_give(friend, s, 1, 'joined', jsonb_build_object('name', (select name from profiles where id = auth.uid()), 'role', me.role));
  return s;
end $$;

-- a hint on request, without the answer: how to read your own clue
create or replace function public.story_hint(s uuid) returns json language plpgsql security definer set search_path = public as $$
declare r story_sessions; k story_secrets;
begin
  r := story_touch(s);
  if r.status <> 'active' then return json_build_object('ok', false); end if;
  if r.chapter = 4 then
    if not exists (select 1 from story_items where session_id = s and user_id = auth.uid() and key = 'spring.hint') then
      perform story_give(auth.uid(), s, 4, 'spring.hint', jsonb_build_object('part', case when auth.uid() = r.a then 'sketch' else 'names' end)); end if;
    return json_build_object('ok', true);
  end if;
  select * into k from story_secrets where session_id = s;
  if not exists (select 1 from story_items where session_id = s and user_id = auth.uid() and key = 'hint') then
    perform story_give(auth.uid(), s, 1, 'hint', case when auth.uid() = r.a then jsonb_build_object('own', case when k.row_first then 'first' else 'second' end, 'what', 'row')
                                                    else jsonb_build_object('own', case when k.palm_first then 'first' else 'second' end, 'what', 'palm') end);
  end if;
  return json_build_object('ok', true);
end $$;

grant execute on function public.story_looking(), public.story_play_with(uuid), public.story_hint(uuid) to authenticated;
revoke execute on function public.story_looking(), public.story_play_with(uuid), public.story_hint(uuid) from anon;
