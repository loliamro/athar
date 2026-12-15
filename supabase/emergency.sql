-- Athar emergency coordination: witness statements gathered from separate phones into one incident.
-- Statements are never public. Only the person who opened the incident (the coordinator) reads them all;
-- each witness reads their own. Rehearsals are marked simulation = true. Safe to run again.

create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(encode(gen_random_bytes(4),'hex'),1,6)),
  place_id text references public.places on delete set null,
  simulation boolean not null default true,
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  closed_at timestamptz);
create table if not exists public.incident_reports (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents on delete cascade,
  author uuid not null default auth.uid() references auth.users on delete cascade,
  who text check (char_length(who) <= 40),
  role text check (char_length(role) <= 40),
  text text not null check (char_length(text) between 1 and 2000),
  submitted_at timestamptz not null default now());
alter table public.incidents enable row level security;
alter table public.incident_reports enable row level security;

drop policy if exists incidents_own on public.incidents;
create policy incidents_own on public.incidents for select to authenticated using (created_by = auth.uid());
drop policy if exists incidents_ins on public.incidents;
create policy incidents_ins on public.incidents for insert to authenticated with check (created_by = auth.uid());
drop policy if exists incidents_close on public.incidents;
create policy incidents_close on public.incidents for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

drop policy if exists reports_read on public.incident_reports;
create policy reports_read on public.incident_reports for select to authenticated using (
  author = auth.uid() or exists (select 1 from public.incidents i where i.id = incident_id and i.created_by = auth.uid()));
drop policy if exists reports_ins_own on public.incident_reports;
create policy reports_ins_own on public.incident_reports for insert to authenticated with check (
  author = auth.uid() and exists (select 1 from public.incidents i where i.id = incident_id and i.created_by = auth.uid()));

-- a witness adds a statement with the incident's code (they cannot read anyone else's)
create or replace function public.add_statement(incident_code text, who text, role text, words text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inc incidents; rid uuid;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select * into inc from incidents where code = upper(trim(incident_code)) and closed_at is null;
  if inc.id is null then raise exception 'no open incident with this code'; end if;
  insert into incident_reports (incident_id, author, who, role, text) values (inc.id, auth.uid(), who, role, words) returning id into rid;
  return rid;
end $$;
-- what a witness may know about the incident they are adding to
create or replace function public.incident_info(incident_code text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('simulation', i.simulation, 'place', p.name, 'open', i.closed_at is null)
  from incidents i left join places p on p.id = i.place_id where i.code = upper(trim(incident_code)) $$;
revoke all on function public.add_statement(text,text,text,text), public.incident_info(text) from public, anon;
grant execute on function public.add_statement(text,text,text,text), public.incident_info(text) to authenticated;

-- an Emergency Twin per place: landmarks and access notes, each with who verified it and when (public: it is for finding people)
alter table public.places add column if not exists twin jsonb not null default '{"landmarks":[],"access":[]}';

-- ذاكرة المكان · Living Memory: non-identifying lessons a place keeps (hazards, access, what worked in a rehearsal).
-- Anyone signed in can propose one; it is public only after the place's owner approves it. Never names or medical details.
create table if not exists public.memory_notes (
  id uuid primary key default gen_random_uuid(),
  place_id text not null references public.places on delete cascade,
  kind text not null check (kind in ('hazard','access','lesson')),
  text text not null check (char_length(text) between 3 and 400),
  season text check (season in ('winter','spring','summer','autumn')),
  source text not null default 'rehearsal' check (source in ('rehearsal','review','owner')),
  proposed_by uuid not null default auth.uid() references auth.users on delete cascade,
  approved boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now());
alter table public.memory_notes enable row level security;
drop policy if exists memory_read on public.memory_notes;
create policy memory_read on public.memory_notes for select using (approved or proposed_by = auth.uid() or public.owns_place(place_id));
drop policy if exists memory_ins on public.memory_notes;
create policy memory_ins on public.memory_notes for insert to authenticated with check (proposed_by = auth.uid() and (approved = false or public.owns_place(place_id)));
drop policy if exists memory_owner on public.memory_notes;
create policy memory_owner on public.memory_notes for update to authenticated using (public.owns_place(place_id)) with check (public.owns_place(place_id));
drop policy if exists memory_del on public.memory_notes;
create policy memory_del on public.memory_notes for delete to authenticated using (public.owns_place(place_id) or proposed_by = auth.uid());
