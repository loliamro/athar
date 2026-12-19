-- Real feedback only (automated test rows left out), one row per submission, for the user-testing evidence.
-- Run: sh scripts/export-feedback.sh   (writes docs/feedback/feedback-export.csv and prints the averages)
select to_char(created_at at time zone 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') as submitted_uae,
       enjoyment, clarity, collaboration, navigation, visit_likelihood, return_interest, rating as overall_old_form,
       difficulties, suggestions, note as additional, array_to_string(parts, ';') as parts_tried, lang, source
from public.feedback where not is_test order by created_at;
