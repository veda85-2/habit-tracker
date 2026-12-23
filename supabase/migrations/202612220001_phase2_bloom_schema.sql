-- Bloom Phase 2 Database Schema & Row Level Security Migration
-- Run in Supabase SQL Editor or via Supabase CLI (`supabase db push`)

create extension if not exists "pgcrypto";

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. PROFILES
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 2. USER PREFERENCES
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'linen'
    check (theme in ('linen', 'sage', 'rose')),
  dark_mode boolean not null default false,
  companion_name text not null default 'Miso'
    check (char_length(trim(companion_name)) between 1 and 40),
  animations_enabled boolean not null default true,
  reminder_personality text not null default 'gentle'
    check (reminder_personality in ('gentle', 'encouraging', 'focused')),
  dashboard_visibility jsonb not null default '{"showGreeting":true,"showCompanion":true,"showWeeklyStrip":true,"showProgress":true}'::jsonb
    check (jsonb_typeof(dashboard_visibility) = 'object'),
  notifications jsonb not null default '{"remindersEnabled":true,"mode":"gentle","sound":"chime","quietHours":{"enabled":true,"start":"22:00","end":"07:00"},"dailyReminderEnabled":true,"dailyReminderTime":"08:30","weeklyReviewEnabled":true,"gentleNudgesEnabled":false}'::jsonb
    check (jsonb_typeof(notifications) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- 3. HABITS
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
  color text not null default 'sage'
    check (color in ('sage', 'rose', 'lavender', 'ochre', 'espresso')),
  frequency text not null default 'daily'
    check (frequency in ('daily', 'weekdays')),
  weekdays smallint[] not null default '{0,1,2,3,4,5,6}'
    check (weekdays <@ array[0,1,2,3,4,5,6]::smallint[]),
  time_of_day text not null default 'Morning'
    check (time_of_day in ('Morning', 'Afternoon', 'Evening', 'Anytime')),
  start_date date not null default current_date,
  archived boolean not null default false,
  archived_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not archived or archived_at is not null)
);

create index if not exists idx_habits_user_archived_created
  on public.habits (user_id, archived, created_at desc);

drop trigger if exists trg_habits_updated_at on public.habits;
create trigger trg_habits_updated_at
  before update on public.habits
  for each row execute function public.set_updated_at();

-- 4. HABIT COMPLETIONS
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

-- 5. JOURNAL ENTRIES
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  mood text not null
    check (mood in ('Peaceful', 'Grateful', 'Energized', 'Reflective', 'Tired', 'Overwhelmed')),
  reflection text not null default ''
    check (char_length(reflection) <= 5000),
  gratitude jsonb not null default '[]'::jsonb
    check (jsonb_typeof(gratitude) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_journal_entries_user_date
  on public.journal_entries (user_id, entry_date desc);

drop trigger if exists trg_journal_entries_updated_at on public.journal_entries;
create trigger trg_journal_entries_updated_at
  before update on public.journal_entries
  for each row execute function public.set_updated_at();

-- 6. REMINDERS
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

-- 7. FOCUS SESSIONS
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

-- AUTOMATIC NEW USER BOOTSTRAP (Empty personalized workspace for every new account)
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
-- ROW LEVEL SECURITY (Strict user isolation & cross-table ownership validation)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;
alter table public.journal_entries enable row level security;
alter table public.reminders enable row level security;
alter table public.focus_sessions enable row level security;

-- Revoke anonymous access explicitly
revoke all on public.profiles from anon;
revoke all on public.user_preferences from anon;
revoke all on public.habits from anon;
revoke all on public.habit_completions from anon;
revoke all on public.journal_entries from anon;
revoke all on public.reminders from anon;
revoke all on public.focus_sessions from anon;

-- Grant authenticated users scoped table permissions (enforced by RLS below)
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.user_preferences to authenticated;
grant select, insert, update, delete on public.habits to authenticated;
grant select, insert, update, delete on public.habit_completions to authenticated;
grant select, insert, update, delete on public.journal_entries to authenticated;
grant select, insert, update, delete on public.reminders to authenticated;
grant select, insert, update, delete on public.focus_sessions to authenticated;

-- PROFILES POLICIES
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

-- USER PREFERENCES POLICIES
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

-- HABITS POLICIES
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

-- HABIT COMPLETIONS POLICIES (also validates habit ownership on parent habit_id)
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

-- JOURNAL ENTRIES POLICIES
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

-- REMINDERS POLICIES (also validates habit ownership on parent habit_id)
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

-- FOCUS SESSIONS POLICIES (validates optional habit_id ownership when provided)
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
