-- A farm's own numbers, week by week, from real records only (re-runnable). Only the owner of the place can read them.
-- Verified visits (Seal scans checked by the server), requests received, and sales the owner marked as paid (AED).
create or replace function public.host_weekly(p text, weeks int default 8) returns json
language plpgsql stable security definer set search_path = public as $$
declare out json;
begin
  if not owns_place(p) then raise exception 'not your place'; end if;
  with w as (select generate_series(date_trunc('week', now()) - make_interval(weeks => least(greatest(weeks, 1), 26) - 1), date_trunc('week', now()), interval '1 week') as wk)
  select json_agg(json_build_object(
      'week', to_char(w.wk, 'YYYY-MM-DD'),
      'visits', (select count(*) from visits v where v.place_id = p and v.created_at >= w.wk and v.created_at < w.wk + interval '1 week'),
      'requests', (select count(*) from asks a where a.place_id = p and a.created_at >= w.wk and a.created_at < w.wk + interval '1 week'),
      'sales_aed', (select coalesce(sum(a.sale_aed), 0) from asks a where a.place_id = p and a.sale_aed is not null and a.updated_at >= w.wk and a.updated_at < w.wk + interval '1 week'))
    order by w.wk) into out from w;
  return out;
end $$;
revoke all on function public.host_weekly(text, int) from public, anon;
grant execute on function public.host_weekly(text, int) to authenticated;
