-- Episode 1 as a whodunit: "Who took the star charts?" Run after story.sql, story-spring.sql and story-play.sql.
-- Five suspects (1 Rashid, 2 Moza, 3 Obaid, 4 Hamad, 5 the collector). The culprit is drawn for each pair and kept
-- here, on the server. Each friend's half holds alibis that clear two of the four innocent suspects; together, one is left.
-- A wrong accusation says whose evidence clears that suspect, never who did it.

alter table public.story_secrets add column if not exists culprit int check (culprit between 1 and 5);
alter table public.story_secrets add column if not exists clears int[];       -- four innocents: [a, a, b, b]

-- deal the case when a chapter-1 session starts (called from story_accept)
create or replace function public.story_case_deal(s uuid) returns void language plpgsql security definer set search_path = public as $$
declare r story_sessions; c int; inn int[]; pname text;
begin
  select * into r from story_sessions where id = s;
  c := 1 + floor(random() * 5)::int;
  select array_agg(x order by random()) into inn from generate_series(1, 5) x where x <> c;
  update story_secrets set culprit = c, clears = inn where session_id = s;
  select name into pname from places where id = r.place_id;
  perform story_give(r.a, s, 1, 'case.brief', jsonb_build_object('place', pname));
  perform story_give(r.b, s, 1, 'case.brief', jsonb_build_object('place', pname));
  perform story_give(r.a, s, 1, 'ev.' || inn[1], jsonb_build_object('suspect', inn[1]));
  perform story_give(r.a, s, 1, 'ev.' || inn[2], jsonb_build_object('suspect', inn[2]));
  perform story_give(r.b, s, 1, 'ev.' || inn[3], jsonb_build_object('suspect', inn[3]));
  perform story_give(r.b, s, 1, 'ev.' || inn[4], jsonb_build_object('suspect', inn[4]));
end $$;
revoke all on function public.story_case_deal(uuid) from public, anon, authenticated;

-- chapter 1 is now dealt as a case (the old row/palm pieces are no longer dealt)
create or replace function public.story_accept(s uuid, yes boolean) returns story_sessions
language plpgsql security definer set search_path = public as $$
declare r story_sessions;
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
  if r.chapter = 4 then perform story_spring_start(s); return r; end if;
  if not exists (select 1 from story_secrets where session_id = s) then
    insert into story_secrets (session_id, row_true, row_false, row_first, palm_true, palm_false, palm_first) values (s, 0, 0, true, 0, 0, true);
  end if;
  perform story_case_deal(s);
  return r;
end $$;

-- show all of my evidence in this case to my partner, in one tap
create or replace function public.story_show_all(s uuid) returns int language plpgsql security definer set search_path = public as $$
declare r story_sessions; n int;
begin
  r := story_touch(s);
  update story_items set shared_to = case when r.a = auth.uid() then r.b else r.a end
    where session_id = s and user_id = auth.uid() and key like 'ev.%' and shared_to is null;
  get diagnostics n = row_count; return n;
end $$;

-- accuse a suspect, together
create or replace function public.story_accuse(s uuid, who int) returns json language plpgsql security definer set search_path = public as $$
declare r story_sessions; k story_secrets; mine boolean;
begin
  r := story_touch(s);
  if r.chapter <> 1 then raise exception 'not this chapter'; end if;
  if r.status <> 'active' then return json_build_object('ok', r.status in ('solved','reunited','closed'), 'status', r.status); end if;
  select * into k from story_secrets where session_id = s;
  if k.culprit is null then raise exception 'this chapter has no case'; end if;
  if who = k.culprit then
    update story_sessions set status = 'solved' where id = s;
    perform story_give(r.a, s, 1, 'case.solved', jsonb_build_object('culprit', k.culprit, 'role', r.a_role));
    perform story_give(r.b, s, 1, 'case.solved', jsonb_build_object('culprit', k.culprit, 'role', r.b_role));
    perform story_give(r.a, s, 2, 'second.' || r.a_role, jsonb_build_object('partner_role', r.b_role));
    perform story_give(r.b, s, 2, 'second.' || r.b_role, jsonb_build_object('partner_role', r.a_role));
    return json_build_object('ok', true, 'status', 'solved');
  end if;
  update story_sessions set tries = tries + 1 where id = s returning * into r;
  -- whose evidence clears this suspect: useful, and never the answer
  mine := (auth.uid() = r.a and who in (k.clears[1], k.clears[2])) or (auth.uid() = r.b and who in (k.clears[3], k.clears[4]));
  return json_build_object('ok', false, 'tries', r.tries, 'cleared_by', case when mine then 'you' else 'partner' end);
end $$;

-- the reunion knows who it was; the archive copies the partner's evidence; a hint points at the evidence you lack
create or replace function public.story_case_of(s uuid) returns int language sql stable security definer set search_path = public as $$
  select k.culprit from story_secrets k join story_sessions r on r.id = k.session_id where k.session_id = s and auth.uid() in (r.a, r.b) and r.status in ('solved','reunited','closed') $$;

grant execute on function public.story_show_all(uuid), public.story_accuse(uuid, int), public.story_case_of(uuid) to authenticated;
revoke execute on function public.story_show_all(uuid), public.story_accuse(uuid, int), public.story_case_of(uuid) from anon;

-- a hint on request: in a case, it points at whose evidence you have not seen yet
create or replace function public.story_hint(s uuid) returns json language plpgsql security definer set search_path = public as $$
declare r story_sessions;
begin
  r := story_touch(s);
  if r.status <> 'active' then return json_build_object('ok', false); end if;
  if r.chapter = 4 then
    if not exists (select 1 from story_items where session_id = s and user_id = auth.uid() and key = 'spring.hint') then
      perform story_give(auth.uid(), s, 4, 'spring.hint', jsonb_build_object('part', case when auth.uid() = r.a then 'sketch' else 'names' end)); end if;
    return json_build_object('ok', true);
  end if;
  if not exists (select 1 from story_items where session_id = s and user_id = auth.uid() and key = 'hint') then
    perform story_give(auth.uid(), s, 1, 'hint', jsonb_build_object('case', true));
  end if;
  return json_build_object('ok', true);
end $$;

-- if the partner goes quiet for two days, the archive copies their evidence: the case is never stuck
create or replace function public.story_archive(s uuid) returns json
language plpgsql security definer set search_path = public as $$
declare r story_sessions; k story_secrets; quiet timestamptz;
begin
  select * into r from story_sessions where id = s;
  if r.id is null or auth.uid() not in (r.a, r.b) then raise exception 'not your story'; end if;
  quiet := case when auth.uid() = r.a then coalesce(r.b_last, r.created_at) else r.a_last end;
  if r.status not in ('active') or quiet > now() - interval '2 days' then raise exception 'they were here in the last two days; give them time'; end if;
  if exists (select 1 from story_items where session_id = s and user_id = auth.uid() and key in ('archive','spring.archive')) then return json_build_object('ok', true); end if;
  select * into k from story_secrets where session_id = s;
  if r.chapter = 4 then
    perform story_give(auth.uid(), s, 4, 'spring.archive', (select case when auth.uid() = r.a then jsonb_build_object('palms', to_jsonb(x.palms)) else jsonb_build_object('marked', x.marked) end from story_spring_secrets x where x.session_id = s));
  else
    perform story_give(auth.uid(), s, 1, 'archive', jsonb_build_object('suspects', to_jsonb(case when auth.uid() = r.a then k.clears[3:4] else k.clears[1:2] end)));
  end if;
  return json_build_object('ok', true);
end $$;
