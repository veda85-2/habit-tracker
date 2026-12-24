-- Bloom Functional Audit & Data Integrity Migration (Non-Destructive Additive Migration)
-- Run in Supabase SQL Editor or via `supabase db push`
-- Safe on existing databases: does NOT delete, drop, or merge any existing habit or completion rows.

-- 1. Ensure CALENDAR EVENTS table, indexes & RLS policies exist (resolves HTTP 404 / PGRST205
--    when only initial Phase 2 schema was previously applied).
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null
    check (char_length(trim(title)) between 1 and 120),
  notes text
    check (notes is null or char_length(notes) <= 1000),
  event_date date not null,
  start_time text
    check (start_time is null or start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  end_time text
    check (end_time is null or end_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  kind text not null default 'task'
    check (kind in ('task', 'deadline', 'event')),
  color text not null default 'violet'
    check (color in ('violet', 'coral', 'lavender', 'indigo', 'mint')),
  completed boolean not null default false,
  completed_at timestamptz,
  linked_habit_id uuid references public.habits(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_calendar_events_user_date
  on public.calendar_events (user_id, event_date asc, start_time asc);

drop trigger if exists trg_calendar_events_updated_at on public.calendar_events;
create trigger trg_calendar_events_updated_at
  before update on public.calendar_events
  for each row execute function public.set_updated_at();

alter table public.calendar_events enable row level security;
revoke all on public.calendar_events from anon;
grant select, insert, update, delete on public.calendar_events to authenticated;

drop policy if exists "Users select own calendar events" on public.calendar_events;
create policy "Users select own calendar events"
  on public.calendar_events for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own calendar events" on public.calendar_events;
create policy "Users insert own calendar events"
  on public.calendar_events for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and (
      linked_habit_id is null
      or exists (
        select 1 from public.habits h
        where h.id = linked_habit_id and h.user_id = auth.uid()
      )
    )
  );

drop policy if exists "Users update own calendar events" on public.calendar_events;
create policy "Users update own calendar events"
  on public.calendar_events for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      linked_habit_id is null
      or exists (
        select 1 from public.habits h
        where h.id = linked_habit_id and h.user_id = auth.uid()
      )
    )
  );

drop policy if exists "Users delete own calendar events" on public.calendar_events;
create policy "Users delete own calendar events"
  on public.calendar_events for delete
  to authenticated
  using (auth.uid() = user_id);

-- 2. Ensure HABITS optional scheduled_time column & index exist without altering existing rows
alter table public.habits
  drop constraint if exists habits_color_check;

alter table public.habits
  add constraint habits_color_check
  check (color in ('violet', 'coral', 'lavender', 'indigo', 'mint', 'sage', 'rose', 'ochre', 'espresso'));

alter table public.habits
  add column if not exists scheduled_time text;

alter table public.habits
  drop constraint if exists habits_scheduled_time_check;

alter table public.habits
  add constraint habits_scheduled_time_check
  check (scheduled_time is null or scheduled_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

-- Backfill archived_at safely if any row was previously marked archived without a timestamp
update public.habits
  set archived_at = coalesce(archived_at, (updated_at at time zone 'UTC')::date, current_date)
  where archived = true and archived_at is null;

-- 3. Reinforce HABIT COMPLETIONS per-user/habit/local-date uniqueness
create unique index if not exists uq_habit_completions_user_habit_date
  on public.habit_completions (user_id, habit_id, completion_date);

-- 4. Ask PostgREST API layer to reload its schema cache immediately
notify pgrst, 'reload schema';
