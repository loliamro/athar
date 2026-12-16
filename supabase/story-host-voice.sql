-- The farmer as host: a short voice welcome, recorded by the owner in the business app, played only to people who
-- came in person (a chapter that ended together at that place, or spring finished there). Run after story-case.sql.

create table if not exists public.story_host_voice (
  place_id text primary key references public.places on delete cascade,
  audio text not null check (char_length(audio) <= 400000),   -- data: URL of a short recording (about a minute at most)
  updated_at timestamptz not null default now());
alter table public.story_host_voice enable row level security;   -- no select policy: read only through story_voice

create or replace function public.host_set_voice(p text, audio text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not owns_place(p) then raise exception 'not your place'; end if;
  if audio is null or audio = '' then delete from story_host_voice where place_id = p; return false; end if;
  if audio not like 'data:audio/%' then raise exception 'not a recording'; end if;
  insert into story_host_voice values (p, audio, now()) on conflict (place_id) do update set audio = excluded.audio, updated_at = now();
  return true;
end $$;

-- does this place have a voice welcome? (public: lets the game say "the owner has a message for you")
create or replace function public.host_has_voice(p text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from story_host_voice where place_id = p) $$;

-- the recording, only for someone who came in person
create or replace function public.story_voice(p text) returns text language plpgsql stable security definer set search_path = public as $$
begin
  if owns_place(p) or exists (select 1 from story_sessions s where s.place_id = p and s.reunion = 'together' and auth.uid() in (s.a, s.b))
     or exists (select 1 from story_items i where i.user_id = auth.uid() and i.key = 'spring.place' and i.data->>'place_id' = p) then
    return (select audio from story_host_voice where place_id = p);
  end if;
  raise exception 'come in person to hear it';
end $$;

grant execute on function public.host_set_voice(text, text), public.host_has_voice(text), public.story_voice(text) to authenticated;
revoke execute on function public.host_set_voice(text, text), public.host_has_voice(text), public.story_voice(text) from anon;
