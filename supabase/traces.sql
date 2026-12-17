-- Fading Traces (أثر عابر): a picture for your friends that fades after 24 hours. Re-runnable.
-- * The 24 hours are enforced here: row-level security hides a trace the moment it expires, for everyone but a pair who
--   both chose to keep their shared memory (then only the two of them can see it).
-- * Expired rows are deleted on every post and every read (there is no scheduler on this project), so they do not stay
--   in storage for long after they stop being visible.
-- * A friend can add their own picture to your trace before it fades ("nobody has the full story"); if both of you
--   choose Keep, the two pictures stay as a private memory for the two of you.
-- * "Verified" is set by the server only when the poster really scanned a place's Seal in the last 4 hours.

create table if not exists public.traces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tag text check (char_length(tag) <= 40),                 -- the stamp place chosen on the phone: a decorative tag
  verified_place text references public.places(id) on delete set null,   -- set by the server from a real visit
  image text not null check (char_length(image) <= 700000),
  caption text check (char_length(caption) <= 200),
  session_id uuid,                                          -- optional: part of my mystery
  audience uuid[],                                          -- null: all my friends; else only these friends
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  kept_with uuid                                            -- both kept it: a private memory for the two of them
);
create table if not exists public.trace_adds (
  id uuid primary key default gen_random_uuid(),
  trace_id uuid not null references public.traces on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  image text not null check (char_length(image) <= 700000),
  caption text check (char_length(caption) <= 200),
  keep_owner boolean not null default false,
  keep_adder boolean not null default false,
  created_at timestamptz not null default now(),
  unique (trace_id, user_id)
);
alter table public.traces enable row level security;
alter table public.trace_adds enable row level security;

-- who may see a trace: its owner; a friend in its audience while it lasts; the one friend it was kept with
create or replace function public.can_see_trace(t public.traces) returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() = t.user_id
      or (t.expires_at > now() and is_friend(t.user_id) and (t.audience is null or auth.uid() = any(t.audience)))
      or (t.kept_with is not null and auth.uid() = t.kept_with) $$;

drop policy if exists traces_read on public.traces;
create policy traces_read on public.traces for select to authenticated using (
  (expires_at > now() or kept_with is not null) and can_see_trace(traces));
drop policy if exists traces_own on public.traces;
create policy traces_own on public.traces for delete to authenticated using (user_id = auth.uid());
drop policy if exists adds_read on public.trace_adds;
create policy adds_read on public.trace_adds for select to authenticated using (
  exists (select 1 from traces t where t.id = trace_id and (t.expires_at > now() or t.kept_with is not null) and can_see_trace(t)));
-- writing only goes through the functions below
revoke insert, update on public.traces, public.trace_adds from anon, authenticated;

create or replace function public.trace_sweep() returns void language sql security definer set search_path = public as $$
  delete from traces where expires_at < now() and kept_with is null $$;
revoke all on function public.trace_sweep() from public, anon, authenticated;

create or replace function public.trace_post(img text, cap text, tag text, sess uuid, who uuid[]) returns public.traces
language plpgsql security definer set search_path = public as $$
declare r traces; vp text;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  perform trace_sweep();
  if (select count(*) from traces where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 10 then raise exception 'that is a lot of traces for one hour'; end if;
  select place_id into vp from visits where user_id = auth.uid() and created_at > now() - interval '4 hours' order by created_at desc limit 1;
  if sess is not null and not exists (select 1 from story_sessions s where s.id = sess and auth.uid() in (s.a, s.b)) then sess := null; end if;
  insert into traces (image, caption, tag, verified_place, session_id, audience)
    values (img, nullif(trim(cap), ''), tag, vp, sess, (select array_agg(x) from unnest(who) x where is_friend(x)))
    returning * into r;
  return r;
end $$;

-- traces I can see now: mine and my friends', newest first, without the pictures (they load one by one)
create or replace function public.trace_list() returns table (id uuid, user_id uuid, name text, tag text, verified_place text, caption text,
  created_at timestamptz, expires_at timestamptz, kept_with uuid, adds int, mine boolean, session_id uuid)
language plpgsql security definer set search_path = public as $$
begin
  perform trace_sweep();
  return query select t.id, t.user_id, p.name, t.tag, t.verified_place, t.caption, t.created_at, t.expires_at, t.kept_with,
    (select count(*)::int from trace_adds a where a.trace_id = t.id), t.user_id = auth.uid(), t.session_id
    from traces t left join profiles p on p.id = t.user_id
    where (t.expires_at > now() or t.kept_with is not null) and can_see_trace(t)
    order by t.created_at desc limit 60;
end $$;

-- one trace with its picture and the perspectives added to it
create or replace function public.trace_get(tid uuid) returns json language plpgsql stable security definer set search_path = public as $$
declare t traces;
begin
  select * into t from traces where traces.id = tid;
  if t.id is null or not ((t.expires_at > now() or t.kept_with is not null) and can_see_trace(t)) then return null; end if;
  return json_build_object('id', t.id, 'image', t.image, 'caption', t.caption, 'mine', t.user_id = auth.uid(), 'expires_at', t.expires_at, 'kept_with', t.kept_with,
    'adds', coalesce((select json_agg(json_build_object('id', a.id, 'image', a.image, 'caption', a.caption, 'name', p.name, 'mine', a.user_id = auth.uid(),
      'keep_owner', a.keep_owner, 'keep_adder', a.keep_adder) order by a.created_at) from trace_adds a left join profiles p on p.id = a.user_id where a.trace_id = t.id), '[]'::json));
end $$;

-- a friend adds their own perspective before the trace fades (one each)
create or replace function public.trace_add(tid uuid, img text, cap text) returns uuid language plpgsql security definer set search_path = public as $$
declare t traces; nid uuid;
begin
  select * into t from traces where id = tid;
  if t.id is null or t.expires_at <= now() or t.user_id = auth.uid() or not can_see_trace(t) then raise exception 'this trace has faded or is not yours to add to'; end if;
  insert into trace_adds (trace_id, image, caption) values (tid, img, nullif(trim(cap), ''))
    on conflict (trace_id, user_id) do update set image = excluded.image, caption = excluded.caption returning id into nid;
  return nid;
end $$;

-- both choose to keep the shared memory: then it stays, for the two of them only
create or replace function public.trace_keep(aid uuid) returns json language plpgsql security definer set search_path = public as $$
declare a trace_adds; t traces;
begin
  select * into a from trace_adds where id = aid; select * into t from traces where id = a.trace_id;
  if t.id is null or t.expires_at <= now() and t.kept_with is null then raise exception 'it has already faded'; end if;
  if auth.uid() = t.user_id then update trace_adds set keep_owner = true where id = aid returning * into a;
  elsif auth.uid() = a.user_id then update trace_adds set keep_adder = true where id = aid returning * into a;
  else raise exception 'not yours'; end if;
  if a.keep_owner and a.keep_adder then
    update traces set kept_with = a.user_id where id = t.id;
    delete from trace_adds where trace_id = t.id and id <> aid;     -- the kept memory holds only the two of you
  end if;
  return json_build_object('kept', a.keep_owner and a.keep_adder, 'you', true);
end $$;

grant execute on function public.trace_post(text, text, text, uuid, uuid[]), public.trace_list(), public.trace_get(uuid), public.trace_add(uuid, text, text), public.trace_keep(uuid) to authenticated;
revoke execute on function public.trace_post(text, text, text, uuid, uuid[]), public.trace_list(), public.trace_get(uuid), public.trace_add(uuid, text, text), public.trace_keep(uuid) from anon;
grant select, delete on public.traces to authenticated;
grant select on public.trace_adds to authenticated;
