select count(*) as submissions,
  round(avg(enjoyment)::numeric,2) as enjoyment, round(avg(clarity)::numeric,2) as clarity, round(avg(collaboration)::numeric,2) as collaboration,
  round(avg(navigation)::numeric,2) as navigation, round(avg(visit_likelihood)::numeric,2) as visit_likelihood, round(avg(return_interest)::numeric,2) as return_interest
from public.feedback where not is_test;
