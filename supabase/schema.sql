-- Athar (أثر): the Living Thread. Supabase (Postgres) schema, access rules and server-side transactions.
-- Run once in the Supabase SQL editor (see docs/BACKEND.md). Safe to re-run: objects are created if missing.
--
-- Trust model
--   * Visitors use anonymous sign-in; hosts sign in with an email one-time code.
--   * A visit can ONLY be created by the edge function `validate-seal` (service role), after it verifies the
--     ECDSA P-256 signature of a live Seal against the place's registered public key, the 30 s window,
--     replay (one visit per participant per place per window) and a rate limit.
--   * Contributions, benefits and redemptions are written only through SECURITY DEFINER functions below,
--     which check the visit, the stage, capacity and single use. Clients cannot insert those rows directly.
--   * Limit, stated plainly: a live code can be relayed to someone elsewhere during its window. A visit means
--     "saw this place's live code within its window", strengthened by host-verified places and rate limits;
--     it is not proof of physical presence.

create extension if not exists pgcrypto;

-- ---------- people ----------
create table if not exists participants (
  id uuid primary key references auth.users on delete cascade,
  display_name text check (char_length(display_name) <= 40),
  weave_seed int not null default floor(random() * 1000000)::int,
  created_at timestamptz not null default now()
);
create table if not exists hosts (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  kind text not null default 'business' check (kind in ('farm', 'craft', 'kitchen', 'heritage', 'guide', 'community', 'business')),
  created_at timestamptz not null default now()
);

-- ---------- places and their Seal keys ----------
create table if not exists places (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{4,40}$'),
  host_id uuid references hosts on delete set null,
  name_en text not null, name_ar text,
  public_key text not null,                     -- raw P-256 public key, base64url (the business app's key)
  verified boolean not null default false,      -- set to true by the Athar team after an in-person check
  lat double precision, lon double precision,
  facilities jsonb not null default '[]'::jsonb, -- [{kind:'water'|'shade'|'cooling'|'first_aid', status:'verified'|'self_reported', note_en, note_ar}]
  created_at timestamptz not null default now()
);

-- ---------- encounters: physical experiences with stages that several people complete over time ----------
create table if not exists encounters (
  id uuid primary key default gen_random_uuid(),
  place_id text not null references places on delete cascade,
  host_id uuid not null references hosts on delete cascade,
  kind text not null check (kind in ('farm', 'craft', 'recipe', 'oral_history', 'photography', 'environment', 'tradition', 'business')),
  title_en text not null, title_ar text,
  invitation_en text, invitation_ar text,       -- the host's opening words in the letter
  outdoor boolean not null default false,       -- shows heat guidance before outdoor stages
  benefit_en text, benefit_ar text,             -- optional local benefit for contributors (e.g. karak at the stall)
  status text not null default 'open' check (status in ('draft', 'open', 'complete', 'paused')),
  created_at timestamptz not null default now()
);
create table if not exists stages (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references encounters on delete cascade,
  idx int not null check (idx >= 0),
  title_en text not null, title_ar text,
  needs_en text, needs_ar text,                 -- what genuinely has to happen in this stage
  depends_en text, depends_ar text,             -- the real dependency, if any ("after pollination", "when the dough has rested")
  available_from date,                          -- only when the dependency is a date; null = whenever the previous stage is done
  capacity int not null default 1 check (capacity between 1 and 50),
  status text not null default 'waiting' check (status in ('waiting', 'open', 'done')),
  unique (encounter_id, idx)
);

-- ---------- visits (created only by the validate-seal edge function) ----------
create table if not exists visits (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants on delete cascade,
  place_id text not null references places on delete cascade,
  seal_window bigint not null,
  place_verified boolean not null,
  created_at timestamptz not null default now(),
  unique (participant_id, place_id, seal_window)
);

-- ---------- contributions: one person's part of one stage ----------
create table if not exists contributions (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references encounters on delete cascade,
  stage_id uuid not null references stages on delete cascade,
  participant_id uuid not null references participants on delete cascade,
  visit_id uuid not null references visits,
  note text check (char_length(note) <= 500),
  media_path text,
  forward_note text check (char_length(forward_note) <= 280), -- passed to whoever continues the next stage
  hidden boolean not null default false,       -- moderation
  created_at timestamptz not null default now(),
  unique (stage_id, participant_id)
);

create table if not exists host_updates (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references encounters on delete cascade,
  stage_id uuid references stages on delete set null,
  host_id uuid not null references hosts on delete cascade,
  text_en text not null check (char_length(text_en) <= 600), text_ar text,
  media_path text,
  created_at timestamptz not null default now()
);
create table if not exists follows (
  participant_id uuid references participants on delete cascade,
  encounter_id uuid references encounters on delete cascade,
  created_at timestamptz not null default now(),
  primary key (participant_id, encounter_id)
);
create table if not exists invitations (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references encounters on delete cascade,
  participant_id uuid not null references participants on delete cascade,
  host_id uuid not null references hosts on delete cascade,
  text_en text not null, text_ar text,
  for_date date,
  status text not null default 'sent' check (status in ('sent', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);
create table if not exists reservations (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references encounters on delete cascade,
  participant_id uuid not null references participants on delete cascade,
  wanted_date date not null,
  party int not null default 1 check (party between 1 and 20),
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now()
);
-- an optional local benefit, issued once per contribution, redeemed once at the place
create table if not exists redemptions (
  id uuid primary key default gen_random_uuid(),
  tx_id text not null unique default encode(gen_random_bytes(9), 'hex'),
  contribution_id uuid not null unique references contributions on delete cascade,
  participant_id uuid not null references participants on delete cascade,
  place_id text not null references places on delete cascade,
  status text not null default 'issued' check (status in ('issued', 'redeemed')),
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users on delete set null,
  target_type text not null check (target_type in ('contribution', 'host_update', 'encounter')),
  target_id uuid not null,
  reason text not null check (char_length(reason) <= 300),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- row level security ----------
alter table participants enable row level security;
alter table hosts enable row level security;
alter table places enable row level security;
alter table encounters enable row level security;
alter table stages enable row level security;
alter table visits enable row level security;
alter table contributions enable row level security;
alter table host_updates enable row level security;
alter table follows enable row level security;
alter table invitations enable row level security;
alter table reservations enable row level security;
alter table redemptions enable row level security;
alter table reports enable row level security;

-- public reading of the fabric (no personal data: participants are anonymous ids with an optional nickname)
drop policy if exists read_participants on participants; create policy read_participants on participants for select using (true);
drop policy if exists own_participant on participants; create policy own_participant on participants for all using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists read_hosts on hosts; create policy read_hosts on hosts for select using (true);
drop policy if exists own_host on hosts; create policy own_host on hosts for insert with check (id = auth.uid());
drop policy if exists upd_host on hosts; create policy upd_host on hosts for update using (id = auth.uid());
drop policy if exists read_places on places; create policy read_places on places for select using (true);
drop policy if exists host_places on places; create policy host_places on places for insert with check (host_id = auth.uid() and verified = false);
drop policy if exists host_places_upd on places; create policy host_places_upd on places for update using (host_id = auth.uid()) with check (host_id = auth.uid());
drop policy if exists read_enc on encounters; create policy read_enc on encounters for select using (status <> 'draft' or host_id = auth.uid());
drop policy if exists host_enc on encounters; create policy host_enc on encounters for all using (host_id = auth.uid()) with check (host_id = auth.uid() and exists (select 1 from places p where p.id = place_id and p.host_id = auth.uid()));
drop policy if exists read_stages on stages; create policy read_stages on stages for select using (true);
drop policy if exists host_stages on stages; create policy host_stages on stages for all using (exists (select 1 from encounters e where e.id = encounter_id and e.host_id = auth.uid())) with check (exists (select 1 from encounters e where e.id = encounter_id and e.host_id = auth.uid()));
drop policy if exists own_visits on visits; create policy own_visits on visits for select using (participant_id = auth.uid());
-- (no insert policy on visits: only the edge function, with the service role, creates them)
drop policy if exists read_contrib on contributions; create policy read_contrib on contributions for select using (not hidden or participant_id = auth.uid());
drop policy if exists read_updates on host_updates; create policy read_updates on host_updates for select using (true);
drop policy if exists host_updates_w on host_updates; create policy host_updates_w on host_updates for insert with check (host_id = auth.uid() and exists (select 1 from encounters e where e.id = encounter_id and e.host_id = auth.uid()));
drop policy if exists own_follows on follows; create policy own_follows on follows for all using (participant_id = auth.uid()) with check (participant_id = auth.uid());
drop policy if exists inv_read on invitations; create policy inv_read on invitations for select using (participant_id = auth.uid() or host_id = auth.uid());
drop policy if exists inv_answer on invitations; create policy inv_answer on invitations for update using (participant_id = auth.uid()) with check (participant_id = auth.uid());
drop policy if exists res_own on reservations; create policy res_own on reservations for insert with check (participant_id = auth.uid());
drop policy if exists res_read on reservations; create policy res_read on reservations for select using (participant_id = auth.uid() or exists (select 1 from encounters e where e.id = encounter_id and e.host_id = auth.uid()));
drop policy if exists res_host on reservations; create policy res_host on reservations for update using (exists (select 1 from encounters e where e.id = encounter_id and e.host_id = auth.uid()) or participant_id = auth.uid());
drop policy if exists red_read on redemptions; create policy red_read on redemptions for select using (participant_id = auth.uid() or exists (select 1 from places p where p.id = place_id and p.host_id = auth.uid()));
drop policy if exists rep_insert on reports; create policy rep_insert on reports for insert with check (reporter_id = auth.uid());

-- the message passed forward is private: clients may read every column except forward_note
-- (column grants, because a table-wide grant would override a single revoked column)
revoke select on contributions from anon, authenticated;
grant select (id, encounter_id, stage_id, participant_id, visit_id, note, media_path, hidden, created_at) on contributions to anon, authenticated;
-- hosts may edit their place, but never its verified flag (only the Athar team, from the dashboard)
revoke update on places from authenticated;
grant update (name_en, name_ar, lat, lon, facilities, public_key) on places to authenticated;

-- ---------- server-authoritative transactions ----------
create or replace function ensure_participant() returns uuid language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  insert into participants (id) values (auth.uid()) on conflict do nothing;
  return auth.uid();
end $$;

-- add your part to the open stage of an encounter, inside a fresh visit at its place
create or replace function contribute(p_stage uuid, p_visit uuid, p_note text, p_media text, p_forward text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v visits; s stages; e encounters; c_id uuid; n int; today_count int;
begin
  perform ensure_participant();
  select * into v from visits where id = p_visit and participant_id = auth.uid();
  if not found then raise exception 'no visit: scan the place''s Seal first'; end if;
  if v.created_at < now() - interval '60 minutes' then raise exception 'this visit has ended: scan the Seal again'; end if;
  select * into s from stages where id = p_stage for update;
  select * into e from encounters where id = s.encounter_id;
  if e.place_id <> v.place_id then raise exception 'this encounter belongs to another place'; end if;
  if s.status <> 'open' then raise exception 'this stage is not open'; end if;
  if s.available_from is not null and s.available_from > current_date then raise exception 'this stage opens on %', s.available_from; end if;
  select count(*) into today_count from contributions where participant_id = auth.uid() and created_at > now() - interval '1 day';
  if today_count >= 20 then raise exception 'too many contributions today'; end if;
  insert into contributions (encounter_id, stage_id, participant_id, visit_id, note, media_path, forward_note)
    values (e.id, s.id, auth.uid(), v.id, left(p_note, 500), p_media, left(p_forward, 280)) returning id into c_id;
  select count(*) into n from contributions where stage_id = s.id;
  if n >= s.capacity then
    update stages set status = 'done' where id = s.id;
    update stages set status = 'open' where encounter_id = e.id and idx = s.idx + 1;
    if not exists (select 1 from stages where encounter_id = e.id and idx = s.idx + 1) then
      update encounters set status = 'complete' where id = e.id;
    end if;
  end if;
  insert into follows (participant_id, encounter_id) values (auth.uid(), e.id) on conflict do nothing;
  return c_id;
end $$;

-- read the message passed forward to you (you wrote it, or you completed the stage after it)
create or replace function read_forward(p_contribution uuid) returns text language sql security definer set search_path = public as $$
  select c.forward_note from contributions c join stages s on s.id = c.stage_id
  where c.id = p_contribution and (c.participant_id = auth.uid() or exists (
    select 1 from contributions c2 join stages s2 on s2.id = c2.stage_id
    where c2.participant_id = auth.uid() and s2.encounter_id = s.encounter_id and s2.idx = s.idx + 1))
$$;

-- one benefit per contribution, if the encounter offers one
create or replace function claim_benefit(p_contribution uuid) returns text language plpgsql security definer set search_path = public as $$
declare c contributions; e encounters; t text;
begin
  select * into c from contributions where id = p_contribution and participant_id = auth.uid();
  if not found then raise exception 'not your contribution'; end if;
  select * into e from encounters where id = c.encounter_id;
  if e.benefit_en is null then raise exception 'this encounter has no benefit'; end if;
  insert into redemptions (contribution_id, participant_id, place_id) values (c.id, auth.uid(), e.place_id)
    on conflict (contribution_id) do update set participant_id = excluded.participant_id returning tx_id into t;
  return t;
end $$;

-- the host redeems a benefit exactly once
create or replace function redeem(p_tx text) returns text language plpgsql security definer set search_path = public as $$
declare r redemptions;
begin
  select * into r from redemptions where tx_id = p_tx for update;
  if not found then raise exception 'unknown code'; end if;
  if not exists (select 1 from places where id = r.place_id and host_id = auth.uid()) then raise exception 'not your place'; end if;
  if r.status = 'redeemed' then raise exception 'already redeemed at %', r.redeemed_at; end if;
  update redemptions set status = 'redeemed', redeemed_at = now() where id = r.id;
  return 'redeemed';
end $$;

-- the host invites everyone who contributed to one of their encounters
create or replace function invite_contributors(p_encounter uuid, p_text_en text, p_text_ar text, p_date date) returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not exists (select 1 from encounters where id = p_encounter and host_id = auth.uid()) then raise exception 'not your encounter'; end if;
  insert into invitations (encounter_id, participant_id, host_id, text_en, text_ar, for_date)
    select distinct p_encounter, c.participant_id, auth.uid(), p_text_en, p_text_ar, p_date from contributions c where c.encounter_id = p_encounter;
  get diagnostics n = row_count; return n;
end $$;

-- impact for a host: only real, recorded events
create or replace function host_impact() returns json language sql security definer set search_path = public as $$
  select json_build_object(
    'verified_visits', (select count(*) from visits v join places p on p.id = v.place_id where p.host_id = auth.uid() and v.place_verified),
    'all_visits', (select count(*) from visits v join places p on p.id = v.place_id where p.host_id = auth.uid()),
    'contributions', (select count(*) from contributions c join encounters e on e.id = c.encounter_id where e.host_id = auth.uid()),
    'completed_encounters', (select count(*) from encounters where host_id = auth.uid() and status = 'complete'),
    'reservations', (select count(*) from reservations r join encounters e on e.id = r.encounter_id where e.host_id = auth.uid() and r.status <> 'cancelled'),
    'return_visits', (select count(*) from (select v.participant_id from visits v join places p on p.id = v.place_id where p.host_id = auth.uid() group by v.participant_id having count(distinct date(v.created_at)) > 1) x),
    'redemptions', (select count(*) from redemptions r join places p on p.id = r.place_id where p.host_id = auth.uid() and r.status = 'redeemed'))
$$;

-- ---------- media ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do nothing;
drop policy if exists media_upload on storage.objects;
create policy media_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
