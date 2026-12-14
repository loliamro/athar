-- Athar: shared data for لك نصيب (a piece of here), verified visits, farmer requests,
-- نسيج الظفرة (the living tapestry) and ورّث أثرك (pass the Athar).
-- Run once on the Supabase project (it is safe to run again). Every table has row-level security:
-- the public key in the app can only do what the policies below allow. Visits are written only by
-- the "seal" server function, after it checks the place's signature.

create extension if not exists pgcrypto;

-- ---------- helpers ----------
create or replace function public.season_of(ts timestamptz) returns text language sql immutable as $$
  select case when extract(month from ts at time zone 'Asia/Dubai') in (12,1,2) then 'winter'
              when extract(month from ts at time zone 'Asia/Dubai') in (3,4,5) then 'spring'
              when extract(month from ts at time zone 'Asia/Dubai') in (6,7,8) then 'summer' else 'autumn' end $$;

-- ---------- people ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  code text not null unique default upper(substr(encode(gen_random_bytes(6),'hex'),1,6)),
  created_at timestamptz not null default now());
alter table public.profiles enable row level security;
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using (true);          -- display names only
drop policy if exists profiles_own on public.profiles;
create policy profiles_own on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists profiles_upd on public.profiles;
create policy profiles_upd on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create table if not exists public.friendships (
  a uuid not null references public.profiles on delete cascade,
  b uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (a, b), check (a <> b));
alter table public.friendships enable row level security;
drop policy if exists friends_read on public.friendships;
create policy friends_read on public.friendships for select to authenticated using (a = auth.uid());

create or replace function public.is_friend(x uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where a = auth.uid() and b = x) $$;

-- add a friend by their code; both sides become friends
create or replace function public.add_friend(friend_code text) returns json language plpgsql security definer set search_path = public as $$
declare other profiles;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select * into other from profiles where code = upper(trim(friend_code));
  if other.id is null then raise exception 'no one has this code'; end if;
  if other.id = auth.uid() then raise exception 'this is your own code'; end if;
  insert into friendships (a, b) values (auth.uid(), other.id), (other.id, auth.uid()) on conflict do nothing;
  return json_build_object('id', other.id, 'name', other.name);
end $$;

-- ---------- places (run by businesses and farmers; their phone holds the private key) ----------
create table if not exists public.places (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{4,24}$'),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  name_ar text,
  kind text not null default 'place',
  region text not null default 'liwa',
  pub text not null,
  lat double precision, lon double precision,
  menu jsonb not null default '[]',             -- [{id, name, name_ar, kind: product|experience|adopt, aed}]
  created_at timestamptz not null default now());
alter table public.places enable row level security;
drop policy if exists places_read on public.places;
create policy places_read on public.places for select using (true);
drop policy if exists places_ins on public.places;
create policy places_ins on public.places for insert to authenticated with check (owner = auth.uid());
drop policy if exists places_upd on public.places;
create policy places_upd on public.places for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

create or replace function public.owns_place(p text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from places where id = p and owner = auth.uid()) $$;

-- ---------- verified visits (written only by the seal function with the service role) ----------
create table if not exists public.visits (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  place_id text not null references public.places on delete cascade,
  win bigint not null,
  season text not null,
  created_at timestamptz not null default now(),
  unique (user_id, place_id, win));
alter table public.visits enable row level security;
drop policy if exists visits_read on public.visits;
create policy visits_read on public.visits for select to authenticated using (user_id = auth.uid() or public.owns_place(place_id));

-- standing at a place now = a verified visit there in the last 2 hours
create or replace function public.here(p text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from visits where user_id = auth.uid() and place_id = p and created_at > now() - interval '2 hours') $$;

-- ---------- لك نصيب: a moment from a place, sent to chosen people ----------
create table if not exists public.moments (
  id uuid primary key default gen_random_uuid(),
  author uuid not null default auth.uid() references public.profiles on delete cascade,
  place_id text not null references public.places on delete cascade,
  text text check (char_length(text) <= 280),
  photo text,                                    -- storage path in the private "moments" bucket
  season text not null default public.season_of(now()),
  created_at timestamptz not null default now());
alter table public.moments enable row level security;

create table if not exists public.moment_to (
  moment_id uuid not null references public.moments on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  primary key (moment_id, user_id));
alter table public.moment_to enable row level security;

create or replace function public.sees_moment(m uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from moments where id = m and author = auth.uid())
      or exists (select 1 from moment_to where moment_id = m and user_id = auth.uid()) $$;

drop policy if exists moments_read on public.moments;
create policy moments_read on public.moments for select to authenticated using (author = auth.uid() or public.sees_moment(id));
drop policy if exists moments_ins on public.moments;
create policy moments_ins on public.moments for insert to authenticated with check (author = auth.uid() and public.here(place_id));
drop policy if exists moments_del on public.moments;
create policy moments_del on public.moments for delete to authenticated using (author = auth.uid());

drop policy if exists moment_to_read on public.moment_to;
create policy moment_to_read on public.moment_to for select to authenticated using (public.sees_moment(moment_id));
drop policy if exists moment_to_ins on public.moment_to;
create policy moment_to_ins on public.moment_to for insert to authenticated
  with check (exists (select 1 from moments where id = moment_id and author = auth.uid()) and public.is_friend(user_id));

-- ---------- نصيب: what a friend does with the moment ----------
-- pick (choose a product), request (ask the farmer), adopt (a palm), together (come back together in a season),
-- bury (a surprise left at the place for someone, opened only by being there)
create table if not exists public.asks (
  id uuid primary key default gen_random_uuid(),
  moment_id uuid references public.moments on delete set null,
  place_id text not null references public.places on delete cascade,
  from_user uuid not null default auth.uid() references public.profiles on delete cascade,
  for_user uuid references public.profiles on delete cascade,
  kind text not null check (kind in ('pick','request','adopt','together','bury')),
  item_id text, item_name text, qty int check (qty between 1 and 50), aed numeric,
  text text check (char_length(text) <= 280),
  season text,
  status text not null default 'sent' check (status in ('sent','accepted','declined','ready','fulfilled','received','opened')),
  host_note text check (char_length(host_note) <= 280),
  sale_aed numeric,                               -- recorded by the business when it is paid: a confirmed sale
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
alter table public.asks enable row level security;
drop policy if exists asks_read on public.asks;
create policy asks_read on public.asks for select to authenticated using (
  from_user = auth.uid() or for_user = auth.uid()
  or (public.owns_place(place_id) and kind in ('pick','request','adopt')));
drop policy if exists asks_ins on public.asks;
create policy asks_ins on public.asks for insert to authenticated with check (
  from_user = auth.uid() and status = 'sent' and sale_aed is null and host_note is null
  and (moment_id is null or public.sees_moment(moment_id))
  and (for_user is null or for_user = auth.uid() or public.is_friend(for_user)));

-- the words of a buried surprise: readable by its writer, and by its receiver only while standing there
create table if not exists public.buried (
  ask_id uuid primary key references public.asks on delete cascade,
  text text not null check (char_length(text) between 1 and 400));
alter table public.buried enable row level security;
drop policy if exists buried_ins on public.buried;
create policy buried_ins on public.buried for insert to authenticated with check (
  exists (select 1 from asks where id = ask_id and from_user = auth.uid() and kind = 'bury'));
drop policy if exists buried_read on public.buried;
create policy buried_read on public.buried for select to authenticated using (
  exists (select 1 from asks a where a.id = ask_id and (a.from_user = auth.uid() or (a.for_user = auth.uid() and public.here(a.place_id)))));

-- the business answers a request
create or replace function public.host_answer(ask uuid, new_status text, note text default null, sale numeric default null)
returns asks language plpgsql security definer set search_path = public as $$
declare r asks;
begin
  select * into r from asks where id = ask;
  if r.id is null or not owns_place(r.place_id) or r.kind not in ('pick','request','adopt') then raise exception 'not your request'; end if;
  if new_status not in ('accepted','declined','ready','fulfilled') then raise exception 'bad status'; end if;
  if sale is not null and (sale < 0 or sale > 100000) then raise exception 'bad amount'; end if;
  update asks set status = new_status, host_note = coalesce(note, host_note), sale_aed = coalesce(sale, sale_aed), updated_at = now()
    where id = ask returning * into r;
  return r;
end $$;

-- the friend confirms it reached them; a buried surprise is opened only at the place
create or replace function public.mark_received(ask uuid) returns asks language plpgsql security definer set search_path = public as $$
declare r asks;
begin
  select * into r from asks where id = ask;
  if r.id is null or (r.for_user is distinct from auth.uid() and r.from_user <> auth.uid()) then raise exception 'not yours'; end if;
  if r.kind = 'bury' then
    if r.for_user <> auth.uid() or not here(r.place_id) then raise exception 'stand there to open it'; end if;
    update asks set status = 'opened', updated_at = now() where id = ask returning * into r;
  else
    update asks set status = 'received', updated_at = now() where id = ask returning * into r;
  end if;
  return r;
end $$;

-- ---------- updates from the place: seasons, harvest, golden drops ----------
create table if not exists public.updates (
  id uuid primary key default gen_random_uuid(),
  place_id text not null references public.places on delete cascade,
  kind text not null check (kind in ('season','harvest','drop','note')),
  text text not null check (char_length(text) between 1 and 280),
  ends_at timestamptz,
  created_at timestamptz not null default now());
alter table public.updates enable row level security;
drop policy if exists updates_read on public.updates;
create policy updates_read on public.updates for select using (true);
drop policy if exists updates_ins on public.updates;
create policy updates_ins on public.updates for insert to authenticated with check (public.owns_place(place_id));

-- ---------- ورّث أثرك: one Athar that travels only through real visits ----------
create table if not exists public.relays (
  id uuid primary key default gen_random_uuid(),
  creator uuid not null references public.profiles on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  next_place text references public.places on delete set null,
  created_at timestamptz not null default now());
create table if not exists public.relay_legs (
  relay_id uuid not null references public.relays on delete cascade,
  n int not null,
  user_id uuid not null references public.profiles on delete cascade,
  place_id text not null references public.places on delete cascade,
  region text not null, season text not null,
  text text check (char_length(text) <= 200),
  created_at timestamptz not null default now(),
  primary key (relay_id, n));
alter table public.relays enable row level security;
alter table public.relay_legs enable row level security;
drop policy if exists relays_read on public.relays;
create policy relays_read on public.relays for select using (true);
drop policy if exists legs_read on public.relay_legs;
create policy legs_read on public.relay_legs for select using (true);

create or replace function public.start_relay(at_place text, title text, words text, next text) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid; pl places;
begin
  if not here(at_place) then raise exception 'seal a visit here first'; end if;
  if next = at_place then raise exception 'choose another place'; end if;
  if not exists (select 1 from places where id = next) then raise exception 'unknown place'; end if;
  select * into pl from places where id = at_place;
  insert into relays (creator, title, next_place) values (auth.uid(), title, next) returning id into rid;
  insert into relay_legs (relay_id, n, user_id, place_id, region, season, text) values (rid, 1, auth.uid(), at_place, pl.region, season_of(now()), words);
  return rid;
end $$;

create or replace function public.pass_relay(relay uuid, words text, next text) returns int
language plpgsql security definer set search_path = public as $$
declare r relays; pl places; k int;
begin
  select * into r from relays where id = relay for update;
  if r.id is null then raise exception 'no such Athar'; end if;
  if r.next_place is null or not here(r.next_place) then raise exception 'it waits at another place'; end if;
  if exists (select 1 from relay_legs where relay_id = relay and user_id = auth.uid() and n = (select max(n) from relay_legs where relay_id = relay)) then raise exception 'pass it to someone else'; end if;
  if next = r.next_place or not exists (select 1 from places where id = next) then raise exception 'choose another place'; end if;
  select * into pl from places where id = r.next_place;
  select coalesce(max(n), 0) + 1 into k from relay_legs where relay_id = relay;
  insert into relay_legs (relay_id, n, user_id, place_id, region, season, text) values (relay, k, auth.uid(), r.next_place, pl.region, season_of(now()), words);
  update relays set next_place = next where id = relay;
  return k;
end $$;

-- ---------- نسيج الظفرة: every verified visit is a thread (no names, a fingerprint per person) ----------
create or replace function public.tapestry(lim int default 600)
returns table (region text, place_id text, season text, hand text, at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.region, v.place_id, v.season, substr(md5(v.user_id::text || 'athar'), 1, 6), v.created_at
  from visits v join places p on p.id = v.place_id order by v.created_at desc limit least(lim, 2000) $$;
grant execute on function public.tapestry(int) to anon, authenticated;

-- ---------- what Athar did for a place (only its owner can ask) ----------
create or replace function public.host_metrics(p text) returns json language plpgsql stable security definer set search_path = public as $$
declare out json;
begin
  if not owns_place(p) then raise exception 'not your place'; end if;
  select json_build_object(
    'visits', (select count(*) from visits where place_id = p),
    'visitors', (select count(distinct user_id) from visits where place_id = p),
    'repeat_visitors', (select count(*) from (select user_id from visits where place_id = p group by user_id having count(*) > 1) x),
    'off_season_visits', (select count(*) from visits where place_id = p and season <> 'winter'),
    'moments_shared', (select count(*) from moments where place_id = p),
    'people_reached', (select count(distinct mt.user_id) from moment_to mt join moments m on m.id = mt.moment_id where m.place_id = p),
    'requests', (select count(*) from asks where place_id = p and kind in ('pick','request','adopt')),
    'fulfilled', (select count(*) from asks where place_id = p and status in ('fulfilled','received')),
    'confirmed_sales', (select count(*) from asks where place_id = p and sale_aed is not null),
    'sales_aed', (select coalesce(sum(sale_aed), 0) from asks where place_id = p),
    'new_customers', (select count(distinct a.from_user) from asks a where a.place_id = p and a.kind in ('pick','request','adopt')
                        and not exists (select 1 from visits v where v.user_id = a.from_user and v.place_id = p and v.created_at < a.created_at)),
    'remote_then_visited', (select count(distinct a.from_user) from asks a where a.place_id = p
                        and exists (select 1 from visits v where v.user_id = a.from_user and v.place_id = p and v.created_at > a.created_at))
  ) into out;
  return out;
end $$;

-- ---------- photos: private bucket, each person writes only in their own folder ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('moments', 'moments', false, 3145728, array['image/jpeg','image/png','image/webp'])
  on conflict (id) do update set public = false, file_size_limit = 3145728;
drop policy if exists moments_upload on storage.objects;
create policy moments_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'moments' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists moments_photo_read on storage.objects;
create policy moments_photo_read on storage.objects for select to authenticated using (
  bucket_id = 'moments' and ((storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.moments m where m.photo = name and public.sees_moment(m.id))));

-- the app's public key may call these, nothing else
revoke all on function public.add_friend(text), public.host_answer(uuid,text,text,numeric), public.mark_received(uuid),
  public.start_relay(text,text,text,text), public.pass_relay(uuid,text,text), public.host_metrics(text) from public, anon;
grant execute on function public.add_friend(text), public.host_answer(uuid,text,text,numeric), public.mark_received(uuid),
  public.start_relay(text,text,text,text), public.pass_relay(uuid,text,text), public.host_metrics(text) to authenticated;

-- owners can remove their own place (and with it its visits, moments and requests) and people their own profile
drop policy if exists places_del on public.places;
create policy places_del on public.places for delete to authenticated using (owner = auth.uid());
drop policy if exists profiles_del on public.profiles;
create policy profiles_del on public.profiles for delete to authenticated using (id = auth.uid());
