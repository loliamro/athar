-- النصف الآخر · The Other Half: the story world of Athar. "Nobody has the full story."
-- Everything a player may not see (the answers, the other person's piece, their private choices) stays here, on the
-- server: the tables are read through row-level security and every change goes through a security-definer function
-- that checks who is asking. The story is fiction, and is labelled as fiction everywhere it appears.
-- Run after nasib.sql (needs profiles, friendships, places, visits, asks, is_friend, here, owns_place, season_of).

-- ---------- players: which piece of the story each person carries ----------
create table if not exists public.story_players (
  user_id uuid primary key default auth.uid() references public.profiles on delete cascade,
  role text not null check (role in ('navigator','weaver','farmer','falconer')),
  why text check (char_length(why) <= 400),          -- the reason shown back to the player (from the matcher on their phone)
  how text not null default 'chosen' check (how in ('ai','chosen','found','auto')),
  open_to_friends boolean not null default true,     -- friends can invite me into a shared chapter
  paused boolean not null default false,             -- a paused story receives nothing new
  created_at timestamptz not null default now());
alter table public.story_players enable row level security;
drop policy if exists sp_read on public.story_players;
create policy sp_read on public.story_players for select to authenticated using (user_id = auth.uid());

-- ---------- a shared chapter between two people ----------
create table if not exists public.story_sessions (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profiles on delete cascade,    -- the person who invited
  b uuid not null references public.profiles on delete cascade,
  a_role text not null, b_role text not null,
  place_id text references public.places on delete set null,     -- the participating place where the reunion happens
  status text not null default 'invited' check (status in ('invited','declined','active','solved','reunited','closed')),
  reunion text check (reunion in ('together','apart')),
  tries int not null default 0,
  a_last timestamptz not null default now(), b_last timestamptz,
  created_at timestamptz not null default now(),
  check (a <> b));
alter table public.story_sessions add column if not exists chapter int not null default 1;   -- 1: two halves (to chapter 3), 4: spring
alter table public.story_sessions enable row level security;
drop policy if exists ss_read on public.story_sessions;
create policy ss_read on public.story_sessions for select to authenticated using (a = auth.uid() or b = auth.uid());

-- the answer: never readable by anyone through the API (no policy), only compared inside story_answer
create table if not exists public.story_secrets (
  session_id uuid primary key references public.story_sessions on delete cascade,
  row_true int not null, row_false int not null, row_first boolean not null,     -- row_first: the first hand is the true one
  palm_true int not null, palm_false int not null, palm_first boolean not null);
alter table public.story_secrets enable row level security;

-- ---------- what each person has received: their own story graph ----------
-- key names a piece of text in app/story-text.js; data holds what makes it this person's (numbers, names, their choices).
create table if not exists public.story_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  session_id uuid references public.story_sessions on delete cascade,
  chapter int not null default 0,
  key text not null,
  data jsonb not null default '{}',
  shared_to uuid references public.profiles on delete set null,  -- the partner, once the owner chose to show it
  created_at timestamptz not null default now());
create index if not exists story_items_user on public.story_items (user_id, created_at);
alter table public.story_items enable row level security;
drop policy if exists si_read on public.story_items;
create policy si_read on public.story_items for select to authenticated using (user_id = auth.uid() or shared_to = auth.uid());

-- the two people talking it through
create table if not exists public.story_msgs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.story_sessions on delete cascade,
  from_user uuid not null default auth.uid() references public.profiles on delete cascade,
  text text not null check (char_length(text) between 1 and 400),
  created_at timestamptz not null default now());
alter table public.story_msgs enable row level security;
drop policy if exists sm_read on public.story_msgs;
create policy sm_read on public.story_msgs for select to authenticated using (
  exists (select 1 from story_sessions s where s.id = session_id and auth.uid() in (s.a, s.b)));
drop policy if exists sm_ins on public.story_msgs;
create policy sm_ins on public.story_msgs for insert to authenticated with check (
  from_user = auth.uid() and exists (select 1 from story_sessions s where s.id = session_id and auth.uid() in (s.a, s.b) and s.status not in ('invited','declined')));

-- private choices: only the chooser can read their own
create table if not exists public.story_choices (
  session_id uuid not null references public.story_sessions on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  key text not null, choice text not null,
  created_at timestamptz not null default now(),
  primary key (session_id, user_id, key));
alter table public.story_choices enable row level security;
drop policy if exists sc_read on public.story_choices;
create policy sc_read on public.story_choices for select to authenticated using (user_id = auth.uid());

-- ---------- places that take part: the owner says yes, and decides what they offer ----------
create table if not exists public.story_hosts (
  place_id text primary key references public.places on delete cascade,
  on_air boolean not null default true,
  fragment text check (char_length(fragment) <= 400),    -- the owner's own words, given only to people who come in person
  product text check (char_length(product) <= 80),       -- optional; never needed to go on with the story
  product_aed numeric check (product_aed >= 0 and product_aed <= 10000),
  per_day int not null default 10 check (per_day between 1 and 200),
  updated_at timestamptz not null default now());
alter table public.story_hosts enable row level security;
drop policy if exists sh_read on public.story_hosts;
create policy sh_read on public.story_hosts for select using (true);
drop policy if exists sh_ins on public.story_hosts;
create policy sh_ins on public.story_hosts for insert to authenticated with check (public.owns_place(place_id));
drop policy if exists sh_upd on public.story_hosts;
create policy sh_upd on public.story_hosts for update to authenticated using (public.owns_place(place_id)) with check (public.owns_place(place_id));

-- ---------- a half left in the sand for whoever comes next ----------
create table if not exists public.story_caches (
  id uuid primary key default gen_random_uuid(),
  place_id text not null references public.places on delete cascade,
  from_user uuid not null references public.profiles on delete cascade,
  role text not null, words text check (char_length(words) <= 200),
  found_by uuid references public.profiles on delete set null, found_at timestamptz,
  created_at timestamptz not null default now());
alter table public.story_caches enable row level security;
drop policy if exists sk_read on public.story_caches;
create policy sk_read on public.story_caches for select to authenticated using (from_user = auth.uid() or found_by = auth.uid());

-- ======================================================================================================
-- helpers
create or replace function public.story_give(p uuid, s uuid, ch int, k text, d jsonb default '{}') returns uuid
language sql security definer set search_path = public as $$
  insert into story_items (user_id, session_id, chapter, key, data) values (p, s, ch, k, coalesce(d, '{}')) returning id $$;
revoke all on function public.story_give(uuid, uuid, int, text, jsonb) from public, anon, authenticated;

create or replace function public.story_touch(s uuid) returns story_sessions language plpgsql security definer set search_path = public as $$
declare r story_sessions;
begin
  select * into r from story_sessions where id = s for update;
  if r.id is null or auth.uid() not in (r.a, r.b) then raise exception 'not your story'; end if;
  if auth.uid() = r.a then update story_sessions set a_last = now() where id = s returning * into r;
  else update story_sessions set b_last = now() where id = s returning * into r; end if;
  return r;
end $$;
revoke all on function public.story_touch(uuid) from public, anon, authenticated;

-- ---------- join: take a piece ----------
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

create or replace function public.story_settings(p_open boolean, p_paused boolean) returns story_players
language sql security definer set search_path = public as $$
  update story_players set open_to_friends = p_open, paused = p_paused where user_id = auth.uid() returning * $$;

-- friends whose piece is not mine: the people my story can cross with
create or replace function public.story_partners() returns table (id uuid, name text, role text, busy boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, sp.role,
    exists (select 1 from story_sessions s where (s.a = p.id or s.b = p.id) and auth.uid() in (s.a, s.b) and s.status in ('invited','active','solved','reunited'))
  from friendships f join profiles p on p.id = f.b join story_players sp on sp.user_id = p.id
  where f.a = auth.uid() and sp.open_to_friends and not sp.paused
    and sp.role <> (select role from story_players where user_id = auth.uid()) $$;

-- ---------- chapter 1: two halves ----------
create or replace function public.story_invite(friend uuid, at_place text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare me story_players; them story_players; s uuid; pl text;
begin
  select * into me from story_players where user_id = auth.uid();
  select * into them from story_players where user_id = friend;
  if me.user_id is null then raise exception 'take your piece first'; end if;
  if me.paused then raise exception 'your story is paused'; end if;
  if not is_friend(friend) then raise exception 'only your people'; end if;
  if them.user_id is null or not them.open_to_friends or them.paused then raise exception 'they are not playing right now'; end if;
  if them.role = me.role then raise exception 'you both carry the same piece'; end if;
  if exists (select 1 from story_sessions where ((a = auth.uid() and b = friend) or (a = friend and b = auth.uid())) and status in ('invited','active','solved','reunited'))
    then raise exception 'you already share a chapter'; end if;
  -- the reunion happens at a place whose owner said yes to the story (the one asked for, or the one with room today)
  select h.place_id into pl from story_hosts h where h.on_air and (at_place is null or h.place_id = at_place)
    order by (select count(*) from story_sessions x where x.place_id = h.place_id and x.created_at > now() - interval '1 day') limit 1;
  insert into story_sessions (a, b, a_role, b_role, place_id) values (auth.uid(), friend, me.role, them.role, pl) returning id into s;
  insert into story_secrets values (s,
    2 + floor(random() * 8)::int, 0, random() < .5,
    2 + floor(random() * 8)::int, 0, random() < .5);
  -- the false readings: always different from the true ones
  update story_secrets set row_false = 2 + ((row_true - 2 + 1 + floor(random() * 7)::int) % 8),
                           palm_false = 2 + ((palm_true - 2 + 1 + floor(random() * 7)::int) % 8) where session_id = s;
  perform story_give(friend, s, 1, 'invite', jsonb_build_object('from', (select name from profiles where id = auth.uid()), 'role', me.role));
  return s;
end $$;

create or replace function public.story_accept(s uuid, yes boolean) returns story_sessions
language plpgsql security definer set search_path = public as $$
declare r story_sessions; k story_secrets; pname text;
begin
  select * into r from story_sessions where id = s;
  if r.id is null or r.b <> auth.uid() then raise exception 'not your invitation'; end if;
  if r.status <> 'invited' then return r; end if;
  if not yes then
    update story_sessions set status = 'declined', b_last = now() where id = s returning * into r;
    perform story_give(r.a, s, 1, 'declined', jsonb_build_object('name', (select name from profiles where id = r.b)));
    return r;
  end if;
  update story_sessions set status = 'active', b_last = now() where id = s returning * into r;
  if r.chapter = 4 then perform story_spring_start(s); return r; end if;      -- spring: supabase/story-spring.sql
  select * into k from story_secrets where session_id = s;
  select name into pname from places where id = r.place_id;
  -- the inviter holds the row, the friend holds the palm; each piece also carries the rule for reading the OTHER piece
  perform story_give(r.a, s, 1, 'piece.' || r.a_role, jsonb_build_object('what', 'row',
    'first', case when k.row_first then k.row_true else k.row_false end, 'second', case when k.row_first then k.row_false else k.row_true end,
    'rule', case when k.palm_first then 'first' else 'second' end, 'partner_role', r.b_role, 'place', pname));
  perform story_give(r.b, s, 1, 'piece.' || r.b_role, jsonb_build_object('what', 'palm',
    'first', case when k.palm_first then k.palm_true else k.palm_false end, 'second', case when k.palm_first then k.palm_false else k.palm_true end,
    'rule', case when k.row_first then 'first' else 'second' end, 'partner_role', r.a_role, 'place', pname));
  -- the same night, seen from where each of them stands
  perform story_give(r.a, s, 1, 'night.' || r.a_role, jsonb_build_object('partner_role', r.b_role));
  perform story_give(r.b, s, 1, 'night.' || r.b_role, jsonb_build_object('partner_role', r.a_role));
  return r;
end $$;

-- show my piece to my partner (my choice; nothing is shared without it)
create or replace function public.story_show(item uuid) returns story_items
language plpgsql security definer set search_path = public as $$
declare i story_items; r story_sessions;
begin
  select * into i from story_items where id = item;
  if i.id is null or i.user_id <> auth.uid() or i.session_id is null then raise exception 'not yours to show'; end if;
  r := story_touch(i.session_id);
  update story_items set shared_to = case when r.a = auth.uid() then r.b else r.a end where id = item returning * into i;
  return i;
end $$;

-- the shared question: where did the box sleep the first night?
create or replace function public.story_answer(s uuid, p_row int, p_palm int) returns json
language plpgsql security definer set search_path = public as $$
declare r story_sessions; k story_secrets;
begin
  r := story_touch(s);
  if r.chapter <> 1 then raise exception 'not this chapter'; end if;
  if r.status <> 'active' then return json_build_object('ok', r.status in ('solved','reunited','closed'), 'status', r.status); end if;
  select * into k from story_secrets where session_id = s;
  if p_row = k.row_true and p_palm = k.palm_true then
    update story_sessions set status = 'solved' where id = s;
    perform story_give(r.a, s, 1, 'solved.' || r.a_role, jsonb_build_object('row', k.row_true, 'palm', k.palm_true, 'partner_role', r.b_role, 'by', auth.uid() = r.a));
    perform story_give(r.b, s, 1, 'solved.' || r.b_role, jsonb_build_object('row', k.row_true, 'palm', k.palm_true, 'partner_role', r.a_role, 'by', auth.uid() = r.b));
    -- each finds a second line in their own piece that the other does not have
    perform story_give(r.a, s, 2, 'second.' || r.a_role, jsonb_build_object('partner_role', r.b_role));
    perform story_give(r.b, s, 2, 'second.' || r.b_role, jsonb_build_object('partner_role', r.a_role));
    return json_build_object('ok', true, 'status', 'solved');
  end if;
  update story_sessions set tries = tries + 1 where id = s returning * into r;
  -- nobody gets stuck: after three wrong answers both are told how to read their own piece
  if r.tries = 3 then
    perform story_give(r.a, s, 1, 'hint', jsonb_build_object('own', case when k.row_first then 'first' else 'second' end, 'what', 'row'));
    perform story_give(r.b, s, 1, 'hint', jsonb_build_object('own', case when k.palm_first then 'first' else 'second' end, 'what', 'palm'));
  end if;
  return json_build_object('ok', false, 'tries', r.tries);
end $$;

-- a private choice. 'second': show the second line to my partner, or keep it to myself
create or replace function public.story_choose(s uuid, p_key text, p_choice text) returns json
language plpgsql security definer set search_path = public as $$
declare r story_sessions; other uuid; mine uuid;
begin
  r := story_touch(s);
  if r.chapter <> 1 then raise exception 'not this chapter'; end if;
  other := case when r.a = auth.uid() then r.b else r.a end;
  if p_key = 'second' then
    if r.status not in ('solved','reunited') or p_choice not in ('share','keep') then raise exception 'not now'; end if;
    insert into story_choices values (s, auth.uid(), p_key, p_choice) on conflict do nothing;
    if p_choice = 'share' then
      select id into mine from story_items where session_id = s and user_id = auth.uid() and key like 'second.%' limit 1;
      update story_items set shared_to = other where id = mine;
    end if;
  elsif p_key = 'leave' then
    if r.status not in ('reunited','closed') or p_choice not in ('bury','keep','give') then raise exception 'not now'; end if;
    if p_choice = 'bury' and (r.place_id is null or not here(r.place_id)) then raise exception 'stand at the place and seal it to bury your half there'; end if;
    insert into story_choices values (s, auth.uid(), p_key, p_choice) on conflict do nothing;
    if not found then return json_build_object('ok', true, 'again', true); end if;
    if p_choice = 'bury' then
      insert into story_caches (place_id, from_user, role) values (r.place_id, auth.uid(), case when r.a = auth.uid() then r.a_role else r.b_role end);
    elsif p_choice = 'give' then
      perform story_give(other, s, 3, 'given', jsonb_build_object('name', (select name from profiles where id = auth.uid()),
        'role', case when r.a = auth.uid() then r.a_role else r.b_role end));
    end if;
    perform story_give(auth.uid(), s, 3, 'after.' || p_choice, jsonb_build_object(
      'role', case when r.a = auth.uid() then r.a_role else r.b_role end,
      'kept_from_me', exists (select 1 from story_choices c where c.session_id = s and c.user_id = other and c.key = 'second' and c.choice = 'keep'),
      'i_kept', exists (select 1 from story_choices c where c.session_id = s and c.user_id = auth.uid() and c.key = 'second' and c.choice = 'keep'),
      'together', r.reunion = 'together'));
    if (select count(*) from story_choices where session_id = s and key = 'leave') = 2 then update story_sessions set status = 'closed' where id = s; end if;
  else raise exception 'unknown choice'; end if;
  return json_build_object('ok', true);
end $$;

-- ---------- chapter 2: the reunion ----------
-- Together: both have a verified visit (Athar Seal, checked by the seal function) at the place within two hours of each other.
-- Apart: for anyone who cannot travel. It goes on, but without what only the place can give.
create or replace function public.story_reunite(s uuid, apart boolean default false) returns json
language plpgsql security definer set search_path = public as $$
declare r story_sessions; va timestamptz; vb timestamptz; h story_hosts; pname text; both_shared boolean; my_kept boolean; their_kept boolean; u uuid; rl text; prole text;
begin
  r := story_touch(s);
  if r.chapter <> 1 then raise exception 'not this chapter'; end if;
  if r.status = 'reunited' or r.status = 'closed' then return json_build_object('ok', true, 'status', r.status, 'reunion', r.reunion); end if;
  if r.status <> 'solved' then raise exception 'find where the box slept first'; end if;
  if not apart then
    if r.place_id is null then raise exception 'no place has taken this chapter yet; you can go on apart'; end if;
    select max(created_at) into va from visits where user_id = r.a and place_id = r.place_id and created_at > now() - interval '3 hours';
    select max(created_at) into vb from visits where user_id = r.b and place_id = r.place_id and created_at > now() - interval '3 hours';
    if va is null or vb is null then
      return json_build_object('ok', false, 'waiting', case when va is null and vb is null then 'both' when va is null then 'a' else 'b' end, 'me_a', auth.uid() = r.a);
    end if;
    if abs(extract(epoch from va - vb)) > 7200 then return json_build_object('ok', false, 'waiting', 'apart_in_time'); end if;
  end if;
  update story_sessions set status = 'reunited', reunion = case when apart then 'apart' else 'together' end where id = s returning * into r;
  select * into h from story_hosts where place_id = r.place_id;
  select name into pname from places where id = r.place_id;
  foreach u in array array[r.a, r.b] loop
    rl := case when u = r.a then r.a_role else r.b_role end;
    prole := case when u = r.a then r.b_role else r.a_role end;
    my_kept := exists (select 1 from story_choices c where c.session_id = s and c.user_id = u and c.key = 'second' and c.choice = 'keep');
    their_kept := exists (select 1 from story_choices c where c.session_id = s and c.user_id <> u and c.key = 'second' and c.choice = 'keep');
    both_shared := (select count(*) from story_choices c where c.session_id = s and c.key = 'second' and c.choice = 'share') = 2;
    perform story_give(u, s, 2, case when apart then 'reunion.apart' else 'reunion.' || rl end, jsonb_build_object(
      'place', pname, 'place_id', r.place_id, 'partner_role', prole,
      'fragment', case when apart then null else h.fragment end,
      'product', h.product, 'aed', h.product_aed,
      'both_shared', both_shared, 'i_kept', my_kept, 'they_kept', their_kept,
      'missing', (select x from unnest(array['navigator','weaver','farmer','falconer']) x where x not in (r.a_role, r.b_role) order by x limit 1)));
  end loop;
  return json_build_object('ok', true, 'status', 'reunited', 'reunion', r.reunion);
end $$;

-- if the other person goes quiet for two days (or said no), the archive gives a copy of their piece: you are never stuck
create or replace function public.story_archive(s uuid) returns json
language plpgsql security definer set search_path = public as $$
declare r story_sessions; k story_secrets; quiet timestamptz;
begin
  select * into r from story_sessions where id = s;
  if r.id is null or auth.uid() not in (r.a, r.b) then raise exception 'not your story'; end if;
  quiet := case when auth.uid() = r.a then coalesce(r.b_last, r.created_at) else r.a_last end;
  if r.status not in ('active') or quiet > now() - interval '2 days' then raise exception 'they were here in the last two days; give them time'; end if;
  if exists (select 1 from story_items where session_id = s and user_id = auth.uid() and key in ('archive','spring.archive')) then return json_build_object('ok', true); end if;
  if r.chapter = 4 then
    perform story_give(auth.uid(), s, 4, 'spring.archive', (select case when auth.uid() = r.a then jsonb_build_object('palms', to_jsonb(x.palms)) else jsonb_build_object('marked', x.marked) end
      from story_spring_secrets x where x.session_id = s));
    return json_build_object('ok', true);
  end if;
  select * into k from story_secrets where session_id = s;
  perform story_give(auth.uid(), s, 1, 'archive', jsonb_build_object(
    'what', case when auth.uid() = r.a then 'palm' else 'row' end,
    'value', case when auth.uid() = r.a then k.palm_true else k.row_true end));
  return json_build_object('ok', true);
end $$;

-- ---------- ورّث أثرك for the story: dig up a half someone left here ----------
create or replace function public.story_dig(at_place text) returns json
language plpgsql security definer set search_path = public as $$
declare c story_caches; pname text;
begin
  if not here(at_place) then raise exception 'seal the place first'; end if;
  select * into c from story_caches where place_id = at_place and found_by is null and from_user <> auth.uid() order by created_at limit 1 for update skip locked;
  if c.id is null then return json_build_object('found', false); end if;
  update story_caches set found_by = auth.uid(), found_at = now() where id = c.id;
  select name into pname from places where id = at_place;
  perform story_give(auth.uid(), null, 0, 'found', jsonb_build_object('role', c.role, 'place', pname,
    'when', to_char(c.created_at, 'DD Mon'), 'season', season_of(c.created_at)));
  -- the person who left it learns that someone found it (never who)
  perform story_give(c.from_user, null, 3, 'was_found', jsonb_build_object('place', pname, 'season', season_of(now())));
  return json_build_object('found', true, 'role', c.role);
end $$;

-- ---------- for the place's owner ----------
create or replace function public.story_host_metrics(p text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not owns_place(p) then raise exception 'not your place'; end if;
  return json_build_object(
    'chapters', (select count(*) from story_sessions where place_id = p and chapter = 1 and status <> 'declined'),
    'spring_chapters', (select count(*) from story_sessions where place_id = p and chapter = 4 and status <> 'declined'),
    'together', (select count(*) from story_sessions where place_id = p and reunion = 'together'),
    'people_in_person', (select count(*) * 2 from story_sessions where place_id = p and reunion = 'together'),
    'spring_in_person', (select count(*) from story_items where key = 'spring.place' and data->>'place_id' = p),
    'buried_here', (select count(*) from story_caches where place_id = p),
    'found_here', (select count(*) from story_caches where place_id = p and found_by is not null),
    'product_requests', (select count(*) from asks where place_id = p and item_id = 'story'),
    'product_sales_aed', (select coalesce(sum(sale_aed), 0) from asks where place_id = p and item_id = 'story'));
end $$;

grant execute on function public.story_join(text, text, text), public.story_settings(boolean, boolean), public.story_partners(),
  public.story_invite(uuid, text), public.story_accept(uuid, boolean), public.story_show(uuid), public.story_answer(uuid, int, int),
  public.story_choose(uuid, text, text), public.story_reunite(uuid, boolean), public.story_archive(uuid), public.story_dig(text),
  public.story_host_metrics(text) to authenticated;
revoke execute on function public.story_join(text, text, text), public.story_settings(boolean, boolean), public.story_partners(),
  public.story_invite(uuid, text), public.story_accept(uuid, boolean), public.story_show(uuid), public.story_answer(uuid, int, int),
  public.story_choose(uuid, text, text), public.story_reunite(uuid, boolean), public.story_archive(uuid), public.story_dig(text),
  public.story_host_metrics(text) from anon;
