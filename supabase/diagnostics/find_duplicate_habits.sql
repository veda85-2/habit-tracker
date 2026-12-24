-- Bloom Read-Only Duplicate Diagnostics
-- 100% read-only SELECT queries: safely inspect existing duplicate rows without modifying or deleting any user data.
-- Run in Supabase SQL Editor.

-- 1. Identify duplicate habits per account (grouped by normalized title and archived status)
select
  h.user_id,
  lower(trim(regexp_replace(h.title, '\s+', ' ', 'g'))) as normalized_title,
  h.archived,
  count(*) as duplicate_row_count,
  min(h.created_at) as first_created_at,
  max(h.created_at) as latest_created_at,
  jsonb_agg(
    jsonb_build_object(
      'habit_id', h.id,
      'title', h.title,
      'client_key', h.client_key,
      'time_of_day', h.time_of_day,
      'scheduled_time', h.scheduled_time,
      'start_date', h.start_date,
      'created_at', h.created_at,
      'completion_count', (
        select count(*)
        from public.habit_completions hc
        where hc.habit_id = h.id
      )
    )
    order by h.created_at asc, h.id asc
  ) as habit_rows
from public.habits h
group by
  h.user_id,
  lower(trim(regexp_replace(h.title, '\s+', ' ', 'g'))),
  h.archived
having count(*) > 1
order by duplicate_row_count desc, latest_created_at desc;

-- 2. Identify any duplicate habit completion records per (user_id, habit_id, completion_date)
select
  hc.user_id,
  hc.habit_id,
  hc.completion_date,
  count(*) as completion_row_count,
  array_agg(hc.id order by hc.completed_at asc, hc.id asc) as completion_ids
from public.habit_completions hc
group by hc.user_id, hc.habit_id, hc.completion_date
having count(*) > 1
order by completion_row_count desc, hc.completion_date desc;
