-- Anonymous feedback inside Athar, for the Tatweer Hackathon. Re-runnable.
-- * No names, emails, phones or user ids: only a 1-5 rating, an optional sentence, which parts were tried, the language,
--   whether it came from the demo, and a test flag.
-- * Anyone can add one; nobody can read them through the app (no select policy). The team reads them with
--   .private/run-sql.sh supabase/feedback-summary.sql.
-- * Automated test browsers mark themselves (navigator.webdriver) and local test servers; those rows are test data
--   and the summary leaves them out.
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  rating int not null check (rating between 1 and 5),
  note text check (char_length(note) <= 280),
  parts text[] not null default '{}' check (parts <@ array['game','camera','stories','business','emergency']::text[]),
  lang text check (lang in ('en','ar')),
  source text not null default 'app' check (source in ('app','demo','profile')),
  is_test boolean not null default false
);
alter table public.feedback enable row level security;
drop policy if exists feedback_add on public.feedback;
create policy feedback_add on public.feedback for insert to anon, authenticated with check (true);
revoke all on public.feedback from anon, authenticated;
grant insert (rating, note, parts, lang, source, is_test) on public.feedback to anon, authenticated;
