-- What people said in Athar (test data left out). Run: sh .private/run-sql.sh supabase/feedback-summary.sql
select count(*) as answers,
       round(avg(rating)::numeric, 2) as average_rating,
       count(*) filter (where rating >= 4) as rated_4_or_5,
       count(*) filter (where source = 'demo') as from_demo,
       count(*) filter (where lang = 'ar') as in_arabic,
       (select json_object_agg(part, n) from (select unnest(parts) as part, count(*) as n from public.feedback where not is_test group by 1) x) as parts_tried,
       (select json_agg(json_build_object('rating', rating, 'note', note, 'when', to_char(created_at at time zone 'Asia/Dubai', 'DD Mon HH24:MI')) order by created_at desc)
          from public.feedback where not is_test and note is not null) as notes
from public.feedback where not is_test;
