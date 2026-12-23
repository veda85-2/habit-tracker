-- Bloom Anime Redesign Migration (Non-Destructive Additive Migration)
-- Run in Supabase SQL Editor or via `supabase db push`
-- Preserves all existing profiles, habits, completions, journal entries, reminders, and focus sessions.

-- 1. Extend USER PREFERENCES with Anime Surface Themes, Wallpaper Settings & Companion Settings
alter table public.user_preferences
  drop constraint if exists user_preferences_theme_check;

alter table public.user_preferences
  add constraint user_preferences_theme_check
  check (theme in ('violet', 'indigo', 'sunset', 'linen', 'sage', 'rose'));

alter table public.user_preferences
  add column if not exists wallpaper_settings jsonb not null
    default '{"activeWallpaperId":"sunset-dreams","focusWallpaperId":"same","brightness":0.95,"blur":0,"animationIntensity":"subtle","motionEnabled":true,"autoRotate":"off","lowPowerMode":false}'::jsonb;

alter table public.user_preferences
  add constraint user_preferences_wallpaper_settings_object_check
  check (jsonb_typeof(wallpaper_settings) = 'object');

alter table public.user_preferences
  add column if not exists companion_settings jsonb not null
    default '{"visible":true,"position":"right","variant":"aoi-default"}'::jsonb;

alter table public.user_preferences
  add constraint user_preferences_companion_settings_object_check
  check (jsonb_typeof(companion_settings) = 'object');

-- Set default companion name for new rows without overwriting existing user rows
alter table public.user_preferences
  alter column companion_name set default 'Sora';

-- 2. Extend HABITS with optional clock schedule & Anime accent palette colors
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

-- 3. Extend JOURNAL ENTRIES with entry title, achievements & expanded calming diary moods
alter table public.journal_entries
  drop constraint if exists journal_entries_mood_check;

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

alter table public.journal_entries
  add column if not exists title text not null default ''
    check (char_length(title) <= 160);

alter table public.journal_entries
  add column if not exists achievements jsonb not null default '[]'::jsonb
    check (jsonb_typeof(achievements) = 'array');

-- 4. New Table: CALENDAR EVENTS (Tasks, Deadlines, Scheduled Events)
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
