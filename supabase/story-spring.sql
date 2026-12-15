-- النصف الآخر, chapter 4: الربيع · التنبيت (spring, pollination). Run after story.sql.
-- It opens when the season is spring, or when a participating farm says hand pollination has started there:
-- the chapter is tied to what the farm is actually doing, not to a date. What each person did at the end of
-- chapter 3 (kept, gave, buried, received, dug up, went on apart, kept a line back) decides what they receive.
-- A buried half can bring two strangers together: the one who left it and the one who found it, if both agree,
-- and neither is shown the other's name.

alter table public.story_hosts add column if not exists spring_open boolean not null default false;   -- "pollination has started here"
alter table public.story_hosts add column if not exists spring_words text check (char_length(spring_words) <= 400);
alter table public.story_sessions add column if not exists anon boolean not null default false;
alter table public.story_sessions add column if not exists finder uuid references public.profiles on delete set null;

-- the answer for a spring chapter: the order of Obaid's four palms from the well, and which one his son circled
create table if not exists public.story_spring_secrets (
  session_id uuid primary key references public.story_sessions on delete cascade,
  palms text[] not null, marked int not null check (marked between 1 and 4));
alter table public.story_spring_secrets enable row level security;

create or replace function public.story_spring_open() returns boolean language sql stable security definer set search_path = public as $$
  select season_of(now()) = 'spring' or exists (select 1 from story_hosts where on_air and spring_open) $$;

-- finished a chapter, or dug up someone else's half
create or replace function public.story_done(u uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from story_sessions where u in (a, b) and chapter = 1 and status = 'closed')
      or exists (select 1 from story_items where user_id = u and key = 'found') $$;
revoke all on function public.story_done(uuid) from public, anon, authenticated;

create or replace function public.story_spring_ready() returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'open', story_spring_open(),
    'done', story_done(auth.uid()),
    'friends', coalesce((select json_agg(json_build_object('id', p.id, 'name', p.name, 'role', sp.role))
      from friendships f join profiles p on p.id = f.b join story_players sp on sp.user_id = p.id
      where f.a = auth.uid() and story_done(p.id) and not sp.paused and sp.open_to_friends
        and not exists (select 1 from story_sessions s where s.chapter = 4 and auth.uid() in (s.a, s.b) and p.id in (s.a, s.b) and s.status not in ('declined','closed'))), '[]'),
    -- the stranger links: never a name, only which side of the buried half they were on
    'links', coalesce((select json_agg(json_build_object('cache', c.id, 'kind', case when c.from_user = auth.uid() then 'finder' else 'burier' end, 'role', sp.role))
      from story_caches c join story_players sp on sp.user_id = case when c.from_user = auth.uid() then c.found_by else c.from_user end
      where c.found_by is not null and auth.uid() in (c.from_user, c.found_by) and not sp.paused
        and not exists (select 1 from story_sessions s where s.chapter = 4 and auth.uid() in (s.a, s.b) and sp.user_id in (s.a, s.b) and s.status not in ('declined','closed'))), '[]')) $$;

create or replace function public.story_spring_invite(friend uuid default null, via_cache uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare me story_players; them story_players; other uuid; c story_caches; s uuid; pl text; isanon boolean := false; fnd uuid;
begin
  select * into me from story_players where user_id = auth.uid();
  if me.user_id is null then raise exception 'take your piece first'; end if;
  if not story_spring_open() then raise exception 'spring has not started at any farm yet'; end if;
  if not story_done(auth.uid()) then raise exception 'finish your first chapter first'; end if;
  if via_cache is not null then
    select * into c from story_caches where id = via_cache and found_by is not null and auth.uid() in (from_user, found_by);
    if c.id is null then raise exception 'not your half'; end if;
    other := case when c.from_user = auth.uid() then c.found_by else c.from_user end; isanon := true; fnd := c.found_by;
  else
    if friend is null or not is_friend(friend) then raise exception 'only your people'; end if;
    other := friend;
    if not story_done(other) then raise exception 'they have not finished a chapter yet'; end if;
  end if;
  select * into them from story_players where user_id = other;
  if them.user_id is null or them.paused or (not isanon and not them.open_to_friends) then raise exception 'they are not playing right now'; end if;
  if exists (select 1 from story_sessions where chapter = 4 and auth.uid() in (a, b) and other in (a, b) and status not in ('declined','closed'))
    then raise exception 'you already share a spring chapter'; end if;
  select h.place_id into pl from story_hosts h where h.on_air order by h.spring_open desc, h.updated_at desc limit 1;
  insert into story_sessions (a, b, a_role, b_role, place_id, chapter, anon, finder) values (auth.uid(), other, me.role, them.role, pl, 4, isanon, fnd) returning id into s;
  insert into story_spring_secrets values (s, (select array_agg(x order by random()) from unnest(array['tall','leaning','twin','quiet']) x), 1 + floor(random() * 4)::int);
  perform story_give(other, s, 4, 'spring.invite', jsonb_build_object('from', case when isanon then null else (select name from profiles where id = auth.uid()) end,
    'role', me.role, 'anon', isanon, 'they_found', isanon and fnd = auth.uid()));
  return s;
end $$;

-- what someone carries out of chapter 3 into spring
create or replace function public.story_spring_personal(u uuid, s uuid) returns void language plpgsql security definer set search_path = public as $$
declare prev story_sessions; leave text; kept_line boolean; n int := 0; c story_caches; rl text;
begin
  select * into prev from story_sessions where u in (a, b) and chapter = 1 and status = 'closed' order by created_at desc limit 1;
  rl := (select role from story_players where user_id = u);
  if prev.id is not null then
    select choice into leave from story_choices where session_id = prev.id and user_id = u and key = 'leave';
    kept_line := exists (select 1 from story_choices where session_id = prev.id and user_id = u and key = 'second' and choice = 'keep');
    if leave = 'keep' then perform story_give(u, s, 4, 'spring.kept', jsonb_build_object('role', rl)); n := n + 1; end if;
    if leave = 'give' then perform story_give(u, s, 4, 'spring.gave', '{}'); n := n + 1; end if;
    if leave = 'bury' then
      select * into c from story_caches where from_user = u and place_id = prev.place_id order by created_at desc limit 1;
      perform story_give(u, s, 4, case when c.found_by is null then 'spring.buried_waiting' else 'spring.buried_found' end, jsonb_build_object('place', (select name from places where id = prev.place_id)));
      n := n + 1;
    end if;
    if prev.reunion = 'apart' then perform story_give(u, s, 4, 'spring.apart_before', jsonb_build_object('place', (select name from places where id = prev.place_id))); n := n + 1; end if;
    if kept_line then perform story_give(u, s, 4, 'spring.kept_line', '{}'); n := n + 1; end if;
  end if;
  if exists (select 1 from story_items where user_id = u and key = 'given' and session_id = prev.id) then
    perform story_give(u, s, 4, 'spring.two', (select data from story_items where user_id = u and key = 'given' and session_id = prev.id limit 1)); n := n + 1; end if;
  if exists (select 1 from story_items where user_id = u and key = 'found') then
    perform story_give(u, s, 4, 'spring.found', (select data from story_items where user_id = u and key = 'found' order by created_at desc limit 1)); n := n + 1; end if;
  if n = 0 then perform story_give(u, s, 4, 'spring.plain', '{}'); end if;
end $$;
revoke all on function public.story_spring_personal(uuid, uuid) from public, anon, authenticated;

-- called by story_accept when a spring chapter is accepted
create or replace function public.story_spring_start(s uuid) returns void language plpgsql security definer set search_path = public as $$
declare r story_sessions; k story_spring_secrets;
begin
  select * into r from story_sessions where id = s; select * into k from story_spring_secrets where session_id = s;
  perform story_give(r.a, s, 4, 'spring.letter', jsonb_build_object('role', r.a_role));
  perform story_give(r.b, s, 4, 'spring.letter', jsonb_build_object('role', r.b_role));
  -- the sketch knows which palm, not its name; the names know where each palm stands, not which one was circled
  perform story_give(r.a, s, 4, 'spring.sketch', jsonb_build_object('marked', k.marked));
  perform story_give(r.b, s, 4, 'spring.names', jsonb_build_object('palms', to_jsonb(k.palms)));
  perform story_spring_personal(r.a, s);
  perform story_spring_personal(r.b, s);
end $$;
revoke all on function public.story_spring_start(uuid) from public, anon, authenticated;

create or replace function public.story_spring_answer(s uuid, palm text) returns json language plpgsql security definer set search_path = public as $$
declare r story_sessions; k story_spring_secrets;
begin
  r := story_touch(s);
  if r.chapter <> 4 then raise exception 'not this chapter'; end if;
  if r.status <> 'active' then return json_build_object('ok', r.status in ('solved','reunited','closed'), 'status', r.status); end if;
  select * into k from story_spring_secrets where session_id = s;
  if palm = k.palms[k.marked] then
    update story_sessions set status = 'solved' where id = s;
    perform story_give(r.a, s, 4, 'spring.solved', jsonb_build_object('palm', palm, 'role', r.a_role));
    perform story_give(r.b, s, 4, 'spring.solved', jsonb_build_object('palm', palm, 'role', r.b_role));
    return json_build_object('ok', true, 'status', 'solved');
  end if;
  update story_sessions set tries = tries + 1 where id = s returning * into r;
  if r.tries = 3 then
    perform story_give(r.a, s, 4, 'spring.hint', jsonb_build_object('part', 'sketch'));
    perform story_give(r.b, s, 4, 'spring.hint', jsonb_build_object('part', 'names'));
  end if;
  return json_build_object('ok', false, 'tries', r.tries);
end $$;

-- the end of spring: each person on their own, at any farm where pollination has started (Athar Seal), or apart
create or replace function public.story_spring_end(s uuid, apart boolean default false) returns json language plpgsql security definer set search_path = public as $$
declare r story_sessions; h story_hosts; pname text; ended int;
begin
  r := story_touch(s);
  if r.chapter <> 4 then raise exception 'not this chapter'; end if;
  if r.status not in ('solved','reunited') then raise exception 'find the palm first'; end if;
  if exists (select 1 from story_items where session_id = s and user_id = auth.uid() and key in ('spring.place','spring.apart')) then return json_build_object('ok', true, 'again', true); end if;
  if apart then
    perform story_give(auth.uid(), s, 4, 'spring.apart', '{}');
  else
    select hh.* into h from story_hosts hh where hh.on_air and hh.spring_open and here(hh.place_id) limit 1;
    if h.place_id is null then return json_build_object('ok', false, 'why', 'seal'); end if;
    select name into pname from places where id = h.place_id;
    perform story_give(auth.uid(), s, 4, 'spring.place', jsonb_build_object('place', pname, 'place_id', h.place_id, 'words', h.spring_words,
      'kept_line', exists (select 1 from story_items where session_id = s and user_id = auth.uid() and key = 'spring.kept_line')));
  end if;
  select count(*) into ended from story_items where session_id = s and key in ('spring.place','spring.apart');
  update story_sessions set status = case when ended >= 2 then 'closed' else 'reunited' end where id = s;
  return json_build_object('ok', true, 'closed', ended >= 2);
end $$;

grant execute on function public.story_spring_ready(), public.story_spring_invite(uuid, uuid), public.story_spring_answer(uuid, text),
  public.story_spring_end(uuid, boolean), public.story_spring_open() to authenticated;
revoke execute on function public.story_spring_ready(), public.story_spring_invite(uuid, uuid), public.story_spring_answer(uuid, text),
  public.story_spring_end(uuid, boolean) from anon;
