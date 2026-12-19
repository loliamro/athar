-- Feedback v2 (19 Dec 2026): six anonymous 1-5 ratings plus optional difficulties and suggestions. Additive and re-runnable.
-- Same security as before: anyone can add a row, nobody can read through the app; the team reads with .private/run-sql.sh.
alter table public.feedback alter column rating drop not null;
alter table public.feedback drop constraint if exists feedback_rating_check;
alter table public.feedback add constraint feedback_rating_check check (rating is null or rating between 1 and 5);
alter table public.feedback add column if not exists enjoyment int check (enjoyment between 1 and 5);
alter table public.feedback add column if not exists clarity int check (clarity between 1 and 5);
alter table public.feedback add column if not exists collaboration int check (collaboration between 1 and 5);
alter table public.feedback add column if not exists navigation int check (navigation between 1 and 5);
alter table public.feedback add column if not exists visit_likelihood int check (visit_likelihood between 1 and 5);
alter table public.feedback add column if not exists return_interest int check (return_interest between 1 and 5);
alter table public.feedback add column if not exists difficulties text check (char_length(difficulties) <= 400);
alter table public.feedback add column if not exists suggestions text check (char_length(suggestions) <= 400);
revoke all on public.feedback from anon, authenticated;
grant insert (rating, note, parts, lang, source, is_test, enjoyment, clarity, collaboration, navigation, visit_likelihood, return_interest, difficulties, suggestions) on public.feedback to anon, authenticated;
