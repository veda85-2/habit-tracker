-- ============================================================================
-- BLOOM v1 FINAL — Consolidated Non-Destructive PostgreSQL Migration
-- ============================================================================
-- Consolidates:
--   1. 202612220001_phase2_bloom_schema.sql
--   2. 202612230001_bloom_anime_redesign.sql (including calendar_events)
--   3. 202612230002_bloom_journey_room_extension.sql
--   4. 202612230003_bloom_wardrobe_pets_coins_shop.sql
--   5. 202612240001_bloom_audit_integrity_calendar.sql
--   6. 202612240002_bloom_progressive_room.sql
--   7. v1 Habit Idempotency (`habits.client_key` + partial unique index)
--
-- SAFETY GUARANTEES:
--   * Strictly non-destructive & idempotent: safe to run on fresh or existing DBs.
--   * Never drops tables, columns, or existing habit/completion/journal rows.
--   * Preserves and enforces Row Level Security (`auth.uid()`) on all user tables.
-- ============================================================================

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. PROFILES (Includes Progressive My Room columns)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  preferred_name text not null default 'Friend'
    check (char_length(trim(preferred_name)) between 1 and 80),
  email text not null default '',
  bio text not null default ''
    check (char_length(bio) <= 500),
  personal_goals jsonb not null default '[]'::jsonb
    check (jsonb_typeof(personal_goals) = 'array'),
  focus_categories jsonb not null default '[]'::jsonb
    check (jsonb_typeof(focus_categories) = 'array'),
  onboarding_completed boolean not null default false,
  profile_gender text not null default 'unspecified',
  room_theme text not null default 'floral',
  room_unlocked_stage smallint not null default 1,
  room_successful_days integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists profile_gender text not null default 'unspecified',
  add column if not exists room_theme text not null default 'floral',
  add column if not exists room_unlocked_stage smallint not null default 1,
  add column if not exists room_successful_days integer not null default 0;

alter table public.profiles drop constraint if exists profiles_profile_gender_check;
alter table public.profiles
  add constraint profiles_profile_gender_check
  check (profile_gender in ('female', 'male', 'unspecified'));

alter table public.profiles drop constraint if exists profiles_room_theme_check;
alter table public.profiles
  add constraint profiles_room_theme_check
  check (room_theme in ('astronomy', 'floral'));

alter table public.profiles drop constraint if exists profiles_room_unlocked_stage_check;
alter table public.profiles
  add constraint profiles_room_unlocked_stage_check
  check (room_unlocked_stage between 1 and 3);

alter table public.profiles drop constraint if exists profiles_room_successful_days_check;
alter table public.profiles
  add constraint profiles_room_successful_days_check
  check (room_successful_days >= 0);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete to authenticated
  using (auth.uid() = id);

-- ============================================================================
-- 2. USER PREFERENCES
-- ============================================================================
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'violet',
  dark_mode boolean not null default false,
  companion_name text not null default 'Mira'
    check (char_length(trim(companion_name)) between 1 and 40),
  animations_enabled boolean not null default true,
  reminder_personality text not null default 'gentle'
    check (reminder_personality in ('gentle', 'encouraging', 'focused')),
  dashboard_visibility jsonb not null default '{"showGreeting":true,"showCompanion":true,"showWeeklyStrip":true,"showProgress":true}'::jsonb
    check (jsonb_typeof(dashboard_visibility) = 'object'),
  notifications jsonb not null default '{"remindersEnabled":true,"mode":"gentle","sound":"chime","quietHours":{"enabled":true,"start":"22:00","end":"07:00"},"dailyReminderEnabled":true,"dailyReminderTime":"08:30","weeklyReviewEnabled":true,"gentleNudgesEnabled":false}'::jsonb
    check (jsonb_typeof(notifications) = 'object'),
  wallpaper_settings jsonb not null
    default '{"activeWallpaperId":"sunset-dreams","focusWallpaperId":"same","brightness":0.95,"blur":0,"animationIntensity":"subtle","motionEnabled":true,"autoRotate":"off","lowPowerMode":false}'::jsonb,
  companion_settings jsonb not null
    default '{"visible":true,"position":"right","variant":"aoi-default"}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences
  add column if not exists wallpaper_settings jsonb not null
    default '{"activeWallpaperId":"sunset-dreams","focusWallpaperId":"same","brightness":0.95,"blur":0,"animationIntensity":"subtle","motionEnabled":true,"autoRotate":"off","lowPowerMode":false}'::jsonb,
  add column if not exists companion_settings jsonb not null
    default '{"visible":true,"position":"right","variant":"aoi-default"}'::jsonb;

alter table public.user_preferences alter column companion_name set default 'Mira';

alter table public.user_preferences drop constraint if exists user_preferences_theme_check;
alter table public.user_preferences
  add constraint user_preferences_theme_check
  check (theme in ('violet', 'indigo', 'sunset', 'linen', 'sage', 'rose'));

alter table public.user_preferences drop constraint if exists user_preferences_wallpaper_settings_object_check;
alter table public.user_preferences
  add constraint user_preferences_wallpaper_settings_object_check
  check (jsonb_typeof(wallpaper_settings) = 'object');

alter table public.user_preferences drop constraint if exists user_preferences_companion_settings_object_check;
alter table public.user_preferences
  add constraint user_preferences_companion_settings_object_check
  check (jsonb_typeof(companion_settings) = 'object');

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;
revoke all on public.user_preferences from anon;
grant select, insert, update, delete on public.user_preferences to authenticated;

drop policy if exists "preferences_select_own" on public.user_preferences;
create policy "preferences_select_own"
  on public.user_preferences for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "preferences_insert_own" on public.user_preferences;
create policy "preferences_insert_own"
  on public.user_preferences for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "preferences_update_own" on public.user_preferences;
create policy "preferences_update_own"
  on public.user_preferences for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "preferences_delete_own" on public.user_preferences;
create policy "preferences_delete_own"
  on public.user_preferences for delete to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 3. HABITS (Includes scheduled_time & idempotent client_key)
-- ============================================================================
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null
    check (char_length(trim(title)) between 1 and 80),
  description text
    check (description is null or char_length(description) <= 500),
  category text not null
    check (category in (
      'Academics',
      'Coding and DSA',
      'AI Engineering',
      'Health and Fitness',
      'Personal Development',
      'Business and Finance',
      'Communication',
      'Daily Curiosity Lab',
      'Custom'
    )),
  icon text not null default 'Sprout'
    check (char_length(trim(icon)) between 1 and 40),
  color text not null default 'violet',
  frequency text not null default 'daily'
    check (frequency in ('daily', 'weekdays')),
  weekdays smallint[] not null default '{0,1,2,3,4,5,6}'
    check (weekdays <@ array[0,1,2,3,4,5,6]::smallint[]),
  time_of_day text not null default 'Morning'
    check (time_of_day in ('Morning', 'Afternoon', 'Evening', 'Anytime')),
  scheduled_time text,
  client_key text,
  start_date date not null default current_date,
  archived boolean not null default false,
  archived_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.habits
  add column if not exists scheduled_time text,
  add column if not exists client_key text;

alter table public.habits drop constraint if exists habits_color_check;
alter table public.habits
  add constraint habits_color_check
  check (color in ('violet', 'coral', 'lavender', 'indigo', 'mint', 'sage', 'rose', 'ochre', 'espresso'));

alter table public.habits drop constraint if exists habits_scheduled_time_check;
alter table public.habits
  add constraint habits_scheduled_time_check
  check (scheduled_time is null or scheduled_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

-- Backfill archived_at safely if any historical archived row lacks a cutoff date
update public.habits
  set archived_at = coalesce(archived_at, (updated_at at time zone 'UTC')::date, current_date)
  where archived = true and archived_at is null;

alter table public.habits drop constraint if exists habits_check;
alter table public.habits drop constraint if exists habits_archived_date_check;
alter table public.habits
  add constraint habits_archived_date_check
  check (not archived or archived_at is not null);

create index if not exists idx_habits_user_archived_created
  on public.habits (user_id, archived, created_at desc);

-- Non-destructive unique index (NULLs are distinct in Postgres, preserving all legacy rows)
-- Prevents duplicate onboarding or double-submit inserts natively with PostgREST upsert on (user_id, client_key)
drop index if exists public.uq_habits_user_client_key;
create unique index if not exists uq_habits_user_client_key
  on public.habits (user_id, client_key);

drop trigger if exists trg_habits_updated_at on public.habits;
create trigger trg_habits_updated_at
  before update on public.habits
  for each row execute function public.set_updated_at();

alter table public.habits enable row level security;
revoke all on public.habits from anon;
grant select, insert, update, delete on public.habits to authenticated;

drop policy if exists "habits_select_own" on public.habits;
create policy "habits_select_own"
  on public.habits for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "habits_insert_own" on public.habits;
create policy "habits_insert_own"
  on public.habits for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "habits_update_own" on public.habits;
create policy "habits_update_own"
  on public.habits for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "habits_delete_own" on public.habits;
create policy "habits_delete_own"
  on public.habits for delete to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 4. HABIT COMPLETIONS
-- ============================================================================
create table if not exists public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  completion_date date not null,
  completed_at timestamptz not null default now(),
  constraint uq_habit_completion_per_day unique (habit_id, completion_date)
);

create index if not exists idx_habit_completions_user_date
  on public.habit_completions (user_id, completion_date desc);

create index if not exists idx_habit_completions_habit_date
  on public.habit_completions (habit_id, completion_date desc);

create unique index if not exists uq_habit_completions_user_habit_date
  on public.habit_completions (user_id, habit_id, completion_date);

alter table public.habit_completions enable row level security;
revoke all on public.habit_completions from anon;
grant select, insert, update, delete on public.habit_completions to authenticated;

drop policy if exists "completions_select_own" on public.habit_completions;
create policy "completions_select_own"
  on public.habit_completions for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "completions_insert_own" on public.habit_completions;
create policy "completions_insert_own"
  on public.habit_completions for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.habits h
      where h.id = habit_id and h.user_id = auth.uid()
    )
  );

drop policy if exists "completions_update_own" on public.habit_completions;
create policy "completions_update_own"
  on public.habit_completions for update to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.habits h
      where h.id = habit_id and h.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.habits h
      where h.id = habit_id and h.user_id = auth.uid()
    )
  );

drop policy if exists "completions_delete_own" on public.habit_completions;
create policy "completions_delete_own"
  on public.habit_completions for delete to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 5. JOURNAL ENTRIES
-- ============================================================================
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  title text not null default '',
  mood text not null,
  reflection text not null default ''
    check (char_length(reflection) <= 5000),
  gratitude jsonb not null default '[]'::jsonb
    check (jsonb_typeof(gratitude) = 'array'),
  achievements jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.journal_entries
  add column if not exists title text not null default '',
  add column if not exists achievements jsonb not null default '[]'::jsonb;

alter table public.journal_entries drop constraint if exists journal_entries_title_check;
alter table public.journal_entries
  add constraint journal_entries_title_check
  check (char_length(title) <= 160);

alter table public.journal_entries drop constraint if exists journal_entries_achievements_check;
alter table public.journal_entries
  add constraint journal_entries_achievements_check
  check (jsonb_typeof(achievements) = 'array');

alter table public.journal_entries drop constraint if exists journal_entries_mood_check;
alter table public.journal_entries
  add constraint journal_entries_mood_check
  check (mood in (
    'Calm',
    'Focused',
    'Happy',
    'Grateful',
    'Reflective',
    'Peaceful',
    'Energized',
    'Tired',
    'Overwhelmed'
  ));

create index if not exists idx_journal_entries_user_date
  on public.journal_entries (user_id, entry_date desc);

drop trigger if exists trg_journal_entries_updated_at on public.journal_entries;
create trigger trg_journal_entries_updated_at
  before update on public.journal_entries
  for each row execute function public.set_updated_at();

alter table public.journal_entries enable row level security;
revoke all on public.journal_entries from anon;
grant select, insert, update, delete on public.journal_entries to authenticated;

drop policy if exists "journal_select_own" on public.journal_entries;
create policy "journal_select_own"
  on public.journal_entries for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "journal_insert_own" on public.journal_entries;
create policy "journal_insert_own"
  on public.journal_entries for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "journal_update_own" on public.journal_entries;
create policy "journal_update_own"
  on public.journal_entries for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "journal_delete_own" on public.journal_entries;
create policy "journal_delete_own"
  on public.journal_entries for delete to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 6. REMINDERS
-- ============================================================================
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  enabled boolean not null default true,
  reminder_time text not null
    check (reminder_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  weekdays smallint[] not null default '{0,1,2,3,4,5,6}'
    check (weekdays <@ array[0,1,2,3,4,5,6]::smallint[]),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_reminder_per_habit unique (habit_id)
);

create index if not exists idx_reminders_user_enabled
  on public.reminders (user_id, enabled);

drop trigger if exists trg_reminders_updated_at on public.reminders;
create trigger trg_reminders_updated_at
  before update on public.reminders
  for each row execute function public.set_updated_at();

alter table public.reminders enable row level security;
revoke all on public.reminders from anon;
grant select, insert, update, delete on public.reminders to authenticated;

drop policy if exists "reminders_select_own" on public.reminders;
create policy "reminders_select_own"
  on public.reminders for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "reminders_insert_own" on public.reminders;
create policy "reminders_insert_own"
  on public.reminders for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.habits h
      where h.id = habit_id and h.user_id = auth.uid()
    )
  );

drop policy if exists "reminders_update_own" on public.reminders;
create policy "reminders_update_own"
  on public.reminders for update to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.habits h
      where h.id = habit_id and h.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.habits h
      where h.id = habit_id and h.user_id = auth.uid()
    )
  );

drop policy if exists "reminders_delete_own" on public.reminders;
create policy "reminders_delete_own"
  on public.reminders for delete to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 7. FOCUS SESSIONS
-- ============================================================================
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid references public.habits(id) on delete set null,
  phase text not null
    check (phase in ('focus', 'short-break', 'long-break')),
  duration_minutes integer not null
    check (duration_minutes between 1 and 180),
  started_at timestamptz not null,
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_focus_sessions_user_completed
  on public.focus_sessions (user_id, completed_at desc);

alter table public.focus_sessions enable row level security;
revoke all on public.focus_sessions from anon;
grant select, insert, update, delete on public.focus_sessions to authenticated;

drop policy if exists "focus_select_own" on public.focus_sessions;
create policy "focus_select_own"
  on public.focus_sessions for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "focus_insert_own" on public.focus_sessions;
create policy "focus_insert_own"
  on public.focus_sessions for insert to authenticated
  with check (
    auth.uid() = user_id
    and (
      habit_id is null
      or exists (
        select 1 from public.habits h
        where h.id = habit_id and h.user_id = auth.uid()
      )
    )
  );

drop policy if exists "focus_update_own" on public.focus_sessions;
create policy "focus_update_own"
  on public.focus_sessions for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      habit_id is null
      or exists (
        select 1 from public.habits h
        where h.id = habit_id and h.user_id = auth.uid()
      )
    )
  );

drop policy if exists "focus_delete_own" on public.focus_sessions;
create policy "focus_delete_own"
  on public.focus_sessions for delete to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 8. CALENDAR EVENTS (Tasks, Deadlines, Scheduled Events)
-- ============================================================================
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

-- ============================================================================
-- 9. GOALS & GOAL MILESTONES (My Journey)
-- ============================================================================
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null
    check (char_length(trim(title)) between 1 and 140),
  description text
    check (description is null or char_length(description) <= 1000),
  horizon text not null default 'short-term'
    check (horizon in ('long-term', 'short-term')),
  category text not null default 'Personal Development'
    check (category in (
      'Academics',
      'Coding and DSA',
      'AI Engineering',
      'Health and Fitness',
      'Personal Development',
      'Business and Finance',
      'Communication',
      'Daily Curiosity Lab',
      'Custom'
    )),
  skill_domain text not null default 'Discipline'
    check (skill_domain in (
      'Academics',
      'Engineering',
      'Technology',
      'Communication',
      'Creativity',
      'Discipline',
      'Wellbeing',
      'Entrepreneurship'
    )),
  priority text not null default 'medium'
    check (priority in ('high', 'medium', 'low')),
  status text not null default 'active'
    check (status in ('active', 'paused', 'completed', 'archived')),
  deadline date,
  target_value numeric not null default 100
    check (target_value > 0),
  current_value numeric not null default 0
    check (current_value >= 0),
  unit text not null default '%'
    check (char_length(trim(unit)) between 1 and 32),
  personal_reward text
    check (personal_reward is null or char_length(personal_reward) <= 240),
  linked_habit_ids jsonb not null default '[]'::jsonb
    check (jsonb_typeof(linked_habit_ids) = 'array'),
  progress_history jsonb not null default '[]'::jsonb
    check (jsonb_typeof(progress_history) = 'array'),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_goals_user_status
  on public.goals (user_id, status, deadline asc);

drop trigger if exists trg_goals_updated_at on public.goals;
create trigger trg_goals_updated_at
  before update on public.goals
  for each row execute function public.set_updated_at();

alter table public.goals enable row level security;
revoke all on public.goals from anon;
grant select, insert, update, delete on public.goals to authenticated;

drop policy if exists "Users select own goals" on public.goals;
create policy "Users select own goals"
  on public.goals for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own goals" on public.goals;
create policy "Users insert own goals"
  on public.goals for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own goals" on public.goals;
create policy "Users update own goals"
  on public.goals for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own goals" on public.goals;
create policy "Users delete own goals"
  on public.goals for delete to authenticated
  using (auth.uid() = user_id);

create table if not exists public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  title text not null
    check (char_length(trim(title)) between 1 and 140),
  target_value numeric,
  completed boolean not null default false,
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_goal_milestones_goal
  on public.goal_milestones (goal_id, sort_order asc);

alter table public.goal_milestones enable row level security;
revoke all on public.goal_milestones from anon;
grant select, insert, update, delete on public.goal_milestones to authenticated;

drop policy if exists "Users manage own milestones" on public.goal_milestones;
create policy "Users manage own milestones"
  on public.goal_milestones for all to authenticated
  using (
    auth.uid() = user_id
    and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())
  )
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())
  );

-- ============================================================================
-- 10. COMPANION PROFILES, XP LEDGER, ACHIEVEMENTS & BREAK ROOM SCORES
-- ============================================================================
create table if not exists public.companion_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  total_xp integer not null default 0 check (total_xp >= 0),
  level integer not null default 1 check (level >= 1),
  current_outfit_id text not null default 'purple-oversized-hoodie',
  current_activity text not null default 'idle',
  unlocked_item_ids jsonb not null default '["item-desk","item-chair","item-laptop","item-lamp","item-diary","lavender-hoodie"]'::jsonb
    check (jsonb_typeof(unlocked_item_ids) = 'array'),
  unlocked_achievement_keys jsonb not null default '[]'::jsonb
    check (jsonb_typeof(unlocked_achievement_keys) = 'array'),
  skill_xp jsonb not null default '{"Academics":0,"Engineering":0,"Technology":0,"Communication":0,"Creativity":0,"Discipline":0,"Wellbeing":0,"Entrepreneurship":0}'::jsonb
    check (jsonb_typeof(skill_xp) = 'object'),
  room_layout jsonb not null default '[{"itemId":"item-bookshelf","xPct":15,"yPct":38},{"itemId":"item-desk","xPct":50,"yPct":78},{"itemId":"item-chair","xPct":50,"yPct":66},{"itemId":"item-laptop","xPct":48,"yPct":63},{"itemId":"item-lamp","xPct":24,"yPct":58},{"itemId":"item-diary","xPct":70,"yPct":69}]'::jsonb
    check (jsonb_typeof(room_layout) = 'array'),
  room_lighting text not null default 'auto'
    check (room_lighting in ('auto', 'day', 'night')),
  pet_preferences jsonb not null default '{"enabled":true,"name":"Mochi","coat":"lavender","collarColor":"#FF686B"}'::jsonb
    check (jsonb_typeof(pet_preferences) = 'object'),
  character_appearance jsonb not null default '{"outfitId":"purple-oversized-hoodie","hairstyleId":"short-bob","accessoryIds":["hairpins"],"personality":"adaptive"}'::jsonb,
  room_config jsonb not null default '{"items":[],"activeThemeId":"default","updatedAt":null}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.companion_profiles
  add column if not exists character_appearance jsonb not null
    default '{"outfitId":"purple-oversized-hoodie","hairstyleId":"short-bob","accessoryIds":["hairpins"],"personality":"adaptive"}'::jsonb,
  add column if not exists room_config jsonb not null
    default '{"items":[],"activeThemeId":"default","updatedAt":null}'::jsonb;

alter table public.companion_profiles drop constraint if exists companion_profiles_character_appearance_check;
alter table public.companion_profiles
  add constraint companion_profiles_character_appearance_check
  check (jsonb_typeof(character_appearance) = 'object');

alter table public.companion_profiles drop constraint if exists companion_profiles_room_config_check;
alter table public.companion_profiles
  add constraint companion_profiles_room_config_check
  check (jsonb_typeof(room_config) = 'object');

drop trigger if exists trg_companion_profiles_updated_at on public.companion_profiles;
create trigger trg_companion_profiles_updated_at
  before update on public.companion_profiles
  for each row execute function public.set_updated_at();

alter table public.companion_profiles enable row level security;
revoke all on public.companion_profiles from anon;
revoke all on public.companion_profiles from authenticated;
grant select, insert on public.companion_profiles to authenticated;
grant update (
  current_outfit_id,
  current_activity,
  room_layout,
  room_lighting,
  pet_preferences,
  character_appearance,
  room_config,
  updated_at
) on public.companion_profiles to authenticated;

drop policy if exists "Users read own companion profile" on public.companion_profiles;
create policy "Users read own companion profile"
  on public.companion_profiles for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own companion profile" on public.companion_profiles;
create policy "Users insert own companion profile"
  on public.companion_profiles for insert to authenticated
  with check (
    auth.uid() = user_id
    and total_xp = 0
    and level = 1
  );

drop policy if exists "Users update own room visuals" on public.companion_profiles;
create policy "Users update own room visuals"
  on public.companion_profiles for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null
    check (source_type in ('habit_completion', 'focus_session', 'journal_entry', 'milestone_completion', 'goal_completion')),
  source_key text not null,
  xp_amount integer not null check (xp_amount in (10, 20, 50, 100)),
  skill_domain text not null default 'Discipline'
    check (skill_domain in (
      'Academics', 'Engineering', 'Technology', 'Communication',
      'Creativity', 'Discipline', 'Wellbeing', 'Entrepreneurship'
    )),
  revoked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_xp_event_source unique (user_id, source_type, source_key)
);

create index if not exists idx_xp_events_user_created
  on public.xp_events (user_id, created_at desc);

alter table public.xp_events enable row level security;
revoke all on public.xp_events from anon;
revoke all on public.xp_events from authenticated;
grant select on public.xp_events to authenticated;

drop policy if exists "Users read own xp events" on public.xp_events;
create policy "Users read own xp events"
  on public.xp_events for select to authenticated
  using (auth.uid() = user_id);

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_key text not null,
  reward_item_id text not null,
  unlocked_at timestamptz not null default now(),
  constraint uq_user_achievement unique (user_id, achievement_key)
);

alter table public.user_achievements enable row level security;
revoke all on public.user_achievements from anon;
revoke all on public.user_achievements from authenticated;
grant select on public.user_achievements to authenticated;

drop policy if exists "Users read own achievements" on public.user_achievements;
create policy "Users read own achievements"
  on public.user_achievements for select to authenticated
  using (auth.uid() = user_id);

create table if not exists public.game_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null check (game_id in ('memory', 'stroop', 'sequence', 'pattern')),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  score integer not null check (score >= 0),
  duration_sec integer not null check (duration_sec >= 0 and duration_sec <= 3600),
  played_at timestamptz not null default now()
);

create index if not exists idx_game_scores_user_game
  on public.game_scores (user_id, game_id, played_at desc);

alter table public.game_scores enable row level security;
revoke all on public.game_scores from anon;
grant select, insert, delete on public.game_scores to authenticated;

drop policy if exists "Users manage own game scores" on public.game_scores;
create policy "Users manage own game scores"
  on public.game_scores for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 11. BLOOM COINS, WALLETS, CATALOG & INVENTORY TABLES
-- ============================================================================
create table if not exists public.user_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coin_balance integer not null default 0 check (coin_balance >= 0),
  lifetime_earned integer not null default 0 check (lifetime_earned >= 0),
  lifetime_spent integer not null default 0 check (lifetime_spent >= 0),
  updated_at timestamptz not null default now()
);

alter table public.user_wallets enable row level security;
revoke all on public.user_wallets from anon;
revoke insert, update, delete on public.user_wallets from authenticated;
grant select on public.user_wallets to authenticated;

drop policy if exists wallets_select_own on public.user_wallets;
create policy wallets_select_own on public.user_wallets
  for select using (auth.uid() = user_id);

create table if not exists public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tx_type text not null check (tx_type in ('reward', 'purchase', 'refund')),
  source_type text not null check (
    source_type in (
      'habit_completion',
      'focus_session',
      'journal_entry',
      'milestone_completion',
      'goal_completion',
      'shop_purchase',
      'system_migration'
    )
  ),
  source_key text not null check (char_length(trim(source_key)) between 1 and 180),
  amount integer not null check (amount <> 0),
  reclaimed_amount integer not null default 0 check (reclaimed_amount >= 0),
  balance_after integer not null check (balance_after >= 0),
  item_id text null,
  description text not null default '',
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists uq_coin_reward_source
  on public.coin_transactions (user_id, source_type, source_key)
  where tx_type = 'reward';

create index if not exists idx_coin_transactions_user_created
  on public.coin_transactions (user_id, created_at desc);

alter table public.coin_transactions enable row level security;
revoke all on public.coin_transactions from anon;
revoke insert, update, delete on public.coin_transactions from authenticated;
grant select on public.coin_transactions to authenticated;

drop policy if exists coin_transactions_select_own on public.coin_transactions;
create policy coin_transactions_select_own on public.coin_transactions
  for select using (auth.uid() = user_id);

create table if not exists public.shop_catalog (
  id text primary key,
  name text not null,
  category text not null check (
    category in (
      'outfits',
      'hairstyles',
      'accessories',
      'furniture',
      'lighting',
      'decorations',
      'pet-accessories',
      'room-themes'
    )
  ),
  description text not null,
  price_coins integer not null check (price_coins >= 0),
  asset_path text null,
  is_consumable boolean not null default false,
  starter_owned boolean not null default false,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.shop_catalog enable row level security;
revoke all on public.shop_catalog from anon;
grant select on public.shop_catalog to authenticated;

drop policy if exists shop_catalog_select_active on public.shop_catalog;
create policy shop_catalog_select_active on public.shop_catalog
  for select using (is_active = true);

insert into public.shop_catalog (
  id, name, category, description, price_coins, asset_path, is_consumable, starter_owned, sort_order
) values
  ('decor-indoor-plant', 'Indoor Plant', 'decorations', 'Lush potted pothos in striped lavender stoneware.', 15, '/assets/decor/indoor-plant.png', false, false, 10),
  ('lighting-moon-lamp', 'Moon Lamp', 'lighting', 'Warm glowing lunar orb casting golden ambient light.', 40, '/assets/furniture/moon-lamp.webp', false, false, 20),
  ('coral-cardigan', 'Coral Cardigan', 'outfits', 'Soft knitted coral cardigan layered over a crisp collar and pleated plum skirt.', 60, '/assets/characters/mira/standing-coral-cardigan.png', false, false, 30),
  ('headphones', 'Studio Headphones', 'accessories', 'Signature pastel lavender over-ear wireless headphones.', 80, null, false, false, 40),
  ('furniture-bookshelf-upgrade', 'Bookshelf Upgrade', 'furniture', 'Multi-tier illuminated oak bookshelf with cascading trailing greenery.', 100, '/assets/furniture/bookshelf.webp', false, false, 50),
  ('decor-telescope', 'Telescope', 'decorations', 'Brass and lavender refractor telescope aimed past the window skyline.', 150, '/assets/decor/telescope.png', false, false, 60),
  ('furniture-gaming-chair', 'Gaming Chair', 'furniture', 'Ergonomic pastel-violet and cream plush desk chair.', 180, '/assets/decor/gaming-chair.png', false, false, 70),
  ('furniture-workbench-upgrade', 'Electronics Workbench Upgrade', 'furniture', 'Dual-trace oscilloscope, soldering station, and pegboard engineering bay.', 250, '/assets/furniture/workbench.webp', false, false, 80),
  ('purple-oversized-hoodie', 'Purple Oversized Hoodie', 'outfits', 'Mira''s signature cozy twilight-violet fleece hoodie and cargo trousers.', 0, '/assets/characters/mira/standing.png', false, true, 100),
  ('lavender-pajamas', 'Lavender Pajamas', 'outfits', 'Dreamy cloud-soft lilac loungewear set for late-night reflection.', 90, null, false, false, 110),
  ('casual-college', 'Casual College Outfit', 'outfits', 'Layered varsity knit vest, pleated skirt, and canvas satchel look.', 110, null, false, false, 120),
  ('formal-internship', 'Formal Internship Outfit', 'outfits', 'Tailored plum blazer and crisp cream blouse for focused presentations.', 140, null, false, false, 130),
  ('winter-sweater', 'Winter Sweater', 'outfits', 'Cable-knit cream turtleneck with a woven hearth scarf.', 120, null, false, false, 140),
  ('short-bob', 'Short Bob', 'hairstyles', 'Softly tousled dark-purple bob framing the cheeks.', 0, null, false, true, 200),
  ('ponytail', 'High Ponytail', 'hairstyles', 'Sleek high ponytail tied with an elastic silk band.', 45, null, false, false, 210),
  ('long-hair', 'Long Flowing Hair', 'hairstyles', 'Shoulder-sweeping dark violet locks with wispy bangs.', 65, null, false, false, 220),
  ('messy-bun', 'Cozy Messy Bun', 'hairstyles', 'Relaxed study bun secured for deep Pomodoro blocks.', 55, null, false, false, 230),
  ('braids', 'Twin Braids', 'hairstyles', 'Neat braided tails framed with lavender ribbon accents.', 75, null, false, false, 240),
  ('hairpins', 'Star Hairpins', 'accessories', 'Mira''s iconic five-point sunset-orange temple star pin.', 0, null, false, true, 300),
  ('glasses', 'Round Study Glasses', 'accessories', 'Lightweight gold wireframes with soft anti-glare tint.', 50, null, false, false, 310),
  ('watches', 'Chrono Wristwatch', 'accessories', 'Delicate lavender-strap analog timepiece for gentle pacing.', 70, null, false, false, 320),
  ('headbands', 'Velvet Headband', 'accessories', 'Plush lavender padded headband with subtle stitching.', 45, null, false, false, 330),
  ('pet-acc-coral-bell', 'Coral Bell Collar', 'pet-accessories', 'Soft coral ribbon collar with a warm brass jingle bell.', 0, null, false, true, 400),
  ('pet-acc-star-ribbon', 'Starlight Neck Bow', 'pet-accessories', 'Tiny satin twilight bow with a golden star charm.', 25, null, false, false, 410),
  ('pet-acc-lavender-bandana', 'Lavender Study Bandana', 'pet-accessories', 'Soft cotton triangle scarf patterned for desk naps.', 35, null, false, false, 420),
  ('pet-acc-tiny-beret', 'Cozy Artist Beret', 'pet-accessories', 'Miniature soft felt beret tucked between the ears.', 50, null, false, false, 430),
  ('item-fairy-lights', 'Warm String Fairy Lights', 'lighting', 'Delicate amber fairy bulbs draped along bookshelves.', 35, '/assets/furniture/bookshelf.webp', false, false, 500),
  ('decor-sakura-mug', 'Sakura Ceramic Tea Set', 'decorations', 'Hand-painted stoneware teacup coaster set for break rituals.', 25, '/assets/furniture/diary.webp', false, false, 510),
  ('item-succulent', 'Desk Succulent Trio', 'decorations', 'Low-maintenance pastel planters for sunny sills.', 20, '/assets/furniture/plants.webp', false, false, 520),
  ('theme-starlight-observatory', 'Starlight Observatory Theme', 'room-themes', 'Celestial sapphire atmosphere glaze with luminous violet starlight reflections.', 220, '/assets/scenery/midnight-galaxy.webp', false, false, 600),
  ('theme-sakura-tea-study', 'Sakura Tea Study Theme', 'room-themes', 'Warm blossom-pink lantern ambiance for gentle evening journaling.', 240, '/assets/scenery/sunset-dreams.webp', false, false, 610)
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  price_coins = excluded.price_coins,
  asset_path = excluded.asset_path,
  is_consumable = excluded.is_consumable,
  starter_owned = excluded.starter_owned,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

create table if not exists public.user_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null references public.shop_catalog(id) on delete restrict,
  equipped boolean not null default false,
  acquired_via text not null check (acquired_via in ('starter', 'purchase', 'achievement', 'migration')),
  purchase_tx_id uuid null references public.coin_transactions(id) on delete set null,
  purchased_at timestamptz not null default now(),
  constraint uq_user_inventory_item unique (user_id, item_id)
);

create index if not exists idx_user_inventory_user
  on public.user_inventory (user_id, purchased_at desc);

alter table public.user_inventory enable row level security;
revoke all on public.user_inventory from anon;
revoke insert, delete on public.user_inventory from authenticated;
grant select, update (equipped) on public.user_inventory to authenticated;

drop policy if exists user_inventory_select_own on public.user_inventory;
create policy user_inventory_select_own on public.user_inventory
  for select using (auth.uid() = user_id);

drop policy if exists user_inventory_update_equipped_own on public.user_inventory;
create policy user_inventory_update_equipped_own on public.user_inventory
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 12. AUTH USER BOOTSTRAP TRIGGER
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := nullif(trim(coalesce(
    new.raw_user_meta_data ->> 'preferred_name',
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    ''
  )), '');

  insert into public.profiles (id, preferred_name, email, onboarding_completed)
  values (
    new.id,
    left(coalesce(v_name, 'Friend'), 80),
    coalesce(new.email, ''),
    false
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 13. TRANSACTIONAL SERVER-VERIFIED XP & COIN RPCs
-- ============================================================================
create or replace function public.recompute_companion_xp_totals(p_user_id uuid)
returns table (total_xp integer, level integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
  v_level integer := 1;
  v_needed integer := 100;
  v_skills jsonb;
begin
  select coalesce(sum(xp_amount), 0)::integer
    into v_total
    from public.xp_events
   where user_id = p_user_id and revoked = false;

  select jsonb_build_object(
    'Academics', coalesce(sum(case when skill_domain = 'Academics' then xp_amount else 0 end), 0),
    'Engineering', coalesce(sum(case when skill_domain = 'Engineering' then xp_amount else 0 end), 0),
    'Technology', coalesce(sum(case when skill_domain = 'Technology' then xp_amount else 0 end), 0),
    'Communication', coalesce(sum(case when skill_domain = 'Communication' then xp_amount else 0 end), 0),
    'Creativity', coalesce(sum(case when skill_domain = 'Creativity' then xp_amount else 0 end), 0),
    'Discipline', coalesce(sum(case when skill_domain = 'Discipline' then xp_amount else 0 end), 0),
    'Wellbeing', coalesce(sum(case when skill_domain = 'Wellbeing' then xp_amount else 0 end), 0),
    'Entrepreneurship', coalesce(sum(case when skill_domain = 'Entrepreneurship' then xp_amount else 0 end), 0)
  )
    into v_skills
    from public.xp_events
   where user_id = p_user_id and revoked = false;

  while v_total >= v_needed and v_level < 50 loop
    v_level := v_level + 1;
    v_needed := v_needed + (v_level * 100);
  end loop;

  insert into public.companion_profiles (user_id, total_xp, level, skill_xp)
  values (p_user_id, v_total, v_level, coalesce(v_skills, '{}'::jsonb))
  on conflict (user_id) do update
    set total_xp = excluded.total_xp,
        level = excluded.level,
        skill_xp = excluded.skill_xp,
        updated_at = now();

  return query select v_total, v_level;
end;
$$;

create or replace function public.award_bloom_xp(
  p_source_type text,
  p_source_key text,
  p_skill_domain text default 'Discipline'
)
returns table (awarded boolean, total_xp integer, level integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_xp integer;
  v_valid boolean := false;
  v_existing_revoked boolean;
  v_totals record;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  v_xp := case p_source_type
    when 'habit_completion' then 10
    when 'focus_session' then 20
    when 'journal_entry' then 10
    when 'milestone_completion' then 50
    when 'goal_completion' then 100
    else null
  end;

  if v_xp is null then
    raise exception 'Invalid XP source_type: %', p_source_type;
  end if;

  if p_source_type = 'habit_completion' then
    select exists(
      select 1 from public.habit_completions hc
      where hc.user_id = v_uid
        and (hc.habit_id::text || ':' || hc.completion_date::text) = p_source_key
    ) into v_valid;
  elsif p_source_type = 'focus_session' then
    select exists(
      select 1 from public.focus_sessions fs
      where fs.user_id = v_uid
        and fs.id::text = p_source_key
        and fs.phase = 'focus'
    ) into v_valid;
  elsif p_source_type = 'journal_entry' then
    select exists(
      select 1 from public.journal_entries je
      where je.user_id = v_uid
        and je.entry_date::text = p_source_key
    ) into v_valid;
  elsif p_source_type = 'milestone_completion' then
    select exists(
      select 1 from public.goal_milestones gm
      where gm.user_id = v_uid
        and gm.id::text = p_source_key
        and gm.completed = true
    ) into v_valid;
  elsif p_source_type = 'goal_completion' then
    select exists(
      select 1 from public.goals g
      where g.user_id = v_uid
        and g.id::text = p_source_key
        and g.status = 'completed'
    ) into v_valid;
  end if;

  if not v_valid then
    raise exception 'Underlying record verification failed for XP award';
  end if;

  select revoked into v_existing_revoked
    from public.xp_events
   where user_id = v_uid
     and source_type = p_source_type
     and source_key = p_source_key;

  if found and v_existing_revoked = false then
    select * into v_totals from public.recompute_companion_xp_totals(v_uid);
    return query select false, v_totals.total_xp, v_totals.level;
    return;
  end if;

  insert into public.xp_events (user_id, source_type, source_key, xp_amount, skill_domain, revoked)
  values (v_uid, p_source_type, p_source_key, v_xp, coalesce(p_skill_domain, 'Discipline'), false)
  on conflict (user_id, source_type, source_key) do update
    set revoked = false,
        skill_domain = excluded.skill_domain,
        updated_at = now();

  select * into v_totals from public.recompute_companion_xp_totals(v_uid);
  return query select true, v_totals.total_xp, v_totals.level;
end;
$$;

create or replace function public.revoke_bloom_xp(
  p_source_type text,
  p_source_key text
)
returns table (revoked_now boolean, total_xp integer, level integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_totals record;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  update public.xp_events
     set revoked = true,
         updated_at = now()
   where user_id = v_uid
     and source_type = p_source_type
     and source_key = p_source_key
     and revoked = false;

  select * into v_totals from public.recompute_companion_xp_totals(v_uid);
  return query select found, v_totals.total_xp, v_totals.level;
end;
$$;

create or replace function public.sync_companion_unlocks(
  p_unlocked_items jsonb,
  p_achievement_keys jsonb,
  p_skill_xp jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.companion_profiles (user_id, unlocked_item_ids, unlocked_achievement_keys, skill_xp)
  values (v_uid, p_unlocked_items, p_achievement_keys, p_skill_xp)
  on conflict (user_id) do update
    set unlocked_item_ids = excluded.unlocked_item_ids,
        unlocked_achievement_keys = excluded.unlocked_achievement_keys,
        skill_xp = excluded.skill_xp,
        updated_at = now();
end;
$$;

create or replace function public.ensure_user_wallet_and_starter_inventory()
returns table (
  coin_balance integer,
  lifetime_earned integer,
  lifetime_spent integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_legacy_unlocks jsonb;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.user_wallets (user_id, coin_balance, lifetime_earned, lifetime_spent)
  values (v_user_id, 0, 0, 0)
  on conflict (user_id) do nothing;

  insert into public.user_inventory (user_id, item_id, equipped, acquired_via)
  select v_user_id, sc.id, sc.id in ('purple-oversized-hoodie', 'short-bob', 'hairpins', 'pet-acc-coral-bell'), 'starter'
  from public.shop_catalog sc
  where sc.starter_owned = true
  on conflict (user_id, item_id) do nothing;

  select cp.unlocked_item_ids
  into v_legacy_unlocks
  from public.companion_profiles cp
  where cp.user_id = v_user_id;

  if v_legacy_unlocks is not null and jsonb_typeof(v_legacy_unlocks) = 'array' then
    if v_legacy_unlocks ? 'item-lamp' then
      insert into public.user_inventory (user_id, item_id, equipped, acquired_via)
      values (v_user_id, 'lighting-moon-lamp', true, 'migration')
      on conflict (user_id, item_id) do nothing;
    end if;
    if v_legacy_unlocks ? 'item-bookshelf' then
      insert into public.user_inventory (user_id, item_id, equipped, acquired_via)
      values (v_user_id, 'furniture-bookshelf-upgrade', false, 'migration')
      on conflict (user_id, item_id) do nothing;
    end if;
    if v_legacy_unlocks ? 'item-workbench' then
      insert into public.user_inventory (user_id, item_id, equipped, acquired_via)
      values (v_user_id, 'furniture-workbench-upgrade', false, 'migration')
      on conflict (user_id, item_id) do nothing;
    end if;
    if v_legacy_unlocks ? 'item-fairy-lights' then
      insert into public.user_inventory (user_id, item_id, equipped, acquired_via)
      values (v_user_id, 'item-fairy-lights', false, 'migration')
      on conflict (user_id, item_id) do nothing;
    end if;
    if v_legacy_unlocks ? 'item-succulent' then
      insert into public.user_inventory (user_id, item_id, equipped, acquired_via)
      values (v_user_id, 'item-succulent', false, 'migration')
      on conflict (user_id, item_id) do nothing;
    end if;
    if v_legacy_unlocks ? 'starlight-cardigan' then
      insert into public.user_inventory (user_id, item_id, equipped, acquired_via)
      values (v_user_id, 'coral-cardigan', false, 'migration')
      on conflict (user_id, item_id) do nothing;
    end if;
    if v_legacy_unlocks ? 'winter-hearth-scarf' then
      insert into public.user_inventory (user_id, item_id, equipped, acquired_via)
      values (v_user_id, 'winter-sweater', false, 'migration')
      on conflict (user_id, item_id) do nothing;
    end if;
  end if;

  return query
  select uw.coin_balance, uw.lifetime_earned, uw.lifetime_spent
  from public.user_wallets uw
  where uw.user_id = v_user_id;
end;
$$;

revoke all on function public.ensure_user_wallet_and_starter_inventory() from public;
grant execute on function public.ensure_user_wallet_and_starter_inventory() to authenticated;

create or replace function public.award_bloom_coins(
  p_source_type text,
  p_source_key text,
  p_description text default ''
)
returns table (
  awarded_now boolean,
  coin_delta integer,
  coin_balance integer,
  lifetime_earned integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_amount integer;
  v_existing public.coin_transactions%rowtype;
  v_wallet public.user_wallets%rowtype;
  v_new_balance integer;
  v_re_award integer;
  v_habit_uuid uuid;
  v_split_date text;
  v_clean_key text := trim(coalesce(p_source_key, ''));
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  if char_length(v_clean_key) = 0 or char_length(v_clean_key) > 180 then
    raise exception 'Invalid source_key';
  end if;

  v_amount := case p_source_type
    when 'habit_completion' then 5
    when 'focus_session' then 15
    when 'journal_entry' then 10
    when 'milestone_completion' then 50
    when 'goal_completion' then 150
    else null
  end;

  if v_amount is null then
    raise exception 'Invalid coin source_type: %', p_source_type;
  end if;

  if p_source_type = 'habit_completion' then
    v_split_date := split_part(v_clean_key, ':', 2);
    begin
      v_habit_uuid := split_part(v_clean_key, ':', 1)::uuid;
    exception when others then
      raise exception 'Invalid habit_completion source_key';
    end;
    if not exists (
      select 1
      from public.habit_completions hc
      join public.habits h on h.id = hc.habit_id
      where hc.habit_id = v_habit_uuid
        and hc.user_id = v_user_id
        and h.user_id = v_user_id
        and hc.completion_date::text = v_split_date
    ) then
      raise exception 'Habit completion activity not verified on server';
    end if;
  elsif p_source_type = 'focus_session' then
    if not exists (
      select 1
      from public.focus_sessions fs
      where fs.id::text = v_clean_key
        and fs.user_id = v_user_id
        and fs.phase = 'focus'
    ) then
      raise exception 'Focus session activity not verified on server';
    end if;
  elsif p_source_type = 'journal_entry' then
    if not exists (
      select 1
      from public.journal_entries je
      where je.user_id = v_user_id
        and je.entry_date::text = v_clean_key
    ) then
      raise exception 'Journal entry activity not verified on server';
    end if;
  elsif p_source_type = 'milestone_completion' then
    if not exists (
      select 1
      from public.goal_milestones gm
      where gm.id::text = v_clean_key
        and gm.user_id = v_user_id
        and gm.completed = true
    ) then
      raise exception 'Completed milestone activity not verified on server';
    end if;
  elsif p_source_type = 'goal_completion' then
    if not exists (
      select 1
      from public.goals g
      where g.id::text = v_clean_key
        and g.user_id = v_user_id
        and g.status = 'completed'
    ) then
      raise exception 'Completed goal activity not verified on server';
    end if;
  end if;

  insert into public.user_wallets (user_id, coin_balance, lifetime_earned, lifetime_spent)
  values (v_user_id, 0, 0, 0)
  on conflict (user_id) do nothing;

  select *
  into v_wallet
  from public.user_wallets
  where user_id = v_user_id
  for update;

  select *
  into v_existing
  from public.coin_transactions
  where user_id = v_user_id
    and source_type = p_source_type
    and source_key = v_clean_key
    and tx_type = 'reward'
  for update;

  if found then
    if not v_existing.revoked then
      return query select false, 0, v_wallet.coin_balance, v_wallet.lifetime_earned;
      return;
    end if;

    v_re_award := least(v_amount, v_existing.reclaimed_amount);
    v_new_balance := v_wallet.coin_balance + v_re_award;

    update public.user_wallets
    set
      coin_balance = v_new_balance,
      lifetime_earned = v_wallet.lifetime_earned + v_re_award,
      updated_at = now()
    where user_id = v_user_id;

    update public.coin_transactions
    set
      revoked = false,
      reclaimed_amount = 0,
      balance_after = v_new_balance
    where id = v_existing.id;

    return query select (v_re_award > 0), v_re_award, v_new_balance, v_wallet.lifetime_earned + v_re_award;
    return;
  end if;

  v_new_balance := v_wallet.coin_balance + v_amount;

  update public.user_wallets
  set
    coin_balance = v_new_balance,
    lifetime_earned = v_wallet.lifetime_earned + v_amount,
    updated_at = now()
  where user_id = v_user_id;

  insert into public.coin_transactions (
    user_id, tx_type, source_type, source_key, amount, reclaimed_amount, balance_after, description, revoked
  ) values (
    v_user_id, 'reward', p_source_type, v_clean_key, v_amount, 0, v_new_balance, left(coalesce(p_description, ''), 200), false
  );

  return query select true, v_amount, v_new_balance, v_wallet.lifetime_earned + v_amount;
end;
$$;

revoke all on function public.award_bloom_coins(text, text, text) from public;
grant execute on function public.award_bloom_coins(text, text, text) to authenticated;

create or replace function public.revoke_bloom_coins(
  p_source_type text,
  p_source_key text
)
returns table (
  revoked_now boolean,
  coin_delta integer,
  coin_balance integer,
  lifetime_earned integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_existing public.coin_transactions%rowtype;
  v_wallet public.user_wallets%rowtype;
  v_deduct integer;
  v_new_balance integer;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.user_wallets (user_id, coin_balance, lifetime_earned, lifetime_spent)
  values (v_user_id, 0, 0, 0)
  on conflict (user_id) do nothing;

  select *
  into v_wallet
  from public.user_wallets
  where user_id = v_user_id
  for update;

  select *
  into v_existing
  from public.coin_transactions
  where user_id = v_user_id
    and source_type = p_source_type
    and source_key = trim(coalesce(p_source_key, ''))
    and tx_type = 'reward'
    and revoked = false
  for update;

  if not found then
    return query select false, 0, v_wallet.coin_balance, v_wallet.lifetime_earned;
    return;
  end if;

  v_deduct := least(v_wallet.coin_balance, v_existing.amount);
  v_new_balance := v_wallet.coin_balance - v_deduct;

  update public.user_wallets
  set
    coin_balance = v_new_balance,
    lifetime_earned = greatest(0, v_wallet.lifetime_earned - v_deduct),
    updated_at = now()
  where user_id = v_user_id;

  update public.coin_transactions
  set
    revoked = true,
    reclaimed_amount = v_deduct,
    balance_after = v_new_balance
  where id = v_existing.id;

  return query select true, -v_deduct, v_new_balance, greatest(0, v_wallet.lifetime_earned - v_deduct);
end;
$$;

revoke all on function public.revoke_bloom_coins(text, text) from public;
grant execute on function public.revoke_bloom_coins(text, text) to authenticated;

create or replace function public.purchase_bloom_shop_item(
  p_item_id text
)
returns table (
  success boolean,
  error_code text,
  coin_balance integer,
  lifetime_spent integer,
  transaction_id uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_item public.shop_catalog%rowtype;
  v_wallet public.user_wallets%rowtype;
  v_new_balance integer;
  v_tx_id uuid;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select *
  into v_item
  from public.shop_catalog
  where id = p_item_id and is_active = true;

  if not found then
    return query select false, 'ITEM_NOT_FOUND'::text, 0, 0, null::uuid;
    return;
  end if;

  insert into public.user_wallets (user_id, coin_balance, lifetime_earned, lifetime_spent)
  values (v_user_id, 0, 0, 0)
  on conflict (user_id) do nothing;

  select *
  into v_wallet
  from public.user_wallets
  where user_id = v_user_id
  for update;

  if not v_item.is_consumable and exists (
    select 1 from public.user_inventory ui
    where ui.user_id = v_user_id and ui.item_id = v_item.id
  ) then
    return query select false, 'ALREADY_OWNED'::text, v_wallet.coin_balance, v_wallet.lifetime_spent, null::uuid;
    return;
  end if;

  if v_wallet.coin_balance < v_item.price_coins then
    return query select false, 'INSUFFICIENT_COINS'::text, v_wallet.coin_balance, v_wallet.lifetime_spent, null::uuid;
    return;
  end if;

  v_new_balance := v_wallet.coin_balance - v_item.price_coins;

  update public.user_wallets
  set
    coin_balance = v_new_balance,
    lifetime_spent = v_wallet.lifetime_spent + v_item.price_coins,
    updated_at = now()
  where user_id = v_user_id;

  if v_item.price_coins > 0 then
    insert into public.coin_transactions (
      user_id, tx_type, source_type, source_key, amount, balance_after, item_id, description
    ) values (
      v_user_id,
      'purchase',
      'shop_purchase',
      'shop:' || v_item.id || ':' || gen_random_uuid()::text,
      -v_item.price_coins,
      v_new_balance,
      v_item.id,
      'Purchased ' || v_item.name
    )
    returning id into v_tx_id;
  end if;

  insert into public.user_inventory (
    user_id, item_id, equipped, acquired_via, purchase_tx_id
  ) values (
    v_user_id,
    v_item.id,
    true,
    case when v_item.starter_owned then 'starter' else 'purchase' end,
    v_tx_id
  )
  on conflict (user_id, item_id) do nothing;

  return query select true, null::text, v_new_balance, v_wallet.lifetime_spent + v_item.price_coins, v_tx_id;
end;
$$;

revoke all on function public.purchase_bloom_shop_item(text) from public;
grant execute on function public.purchase_bloom_shop_item(text) to authenticated;

create or replace function public.toggle_equip_inventory_item(
  p_item_id text,
  p_equipped boolean
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  update public.user_inventory
  set equipped = coalesce(p_equipped, false)
  where user_id = v_user_id and item_id = p_item_id;

  return found;
end;
$$;

revoke all on function public.toggle_equip_inventory_item(text, boolean) from public;
grant execute on function public.toggle_equip_inventory_item(text, boolean) to authenticated;

-- Reload PostgREST schema cache immediately
notify pgrst, 'reload schema';
