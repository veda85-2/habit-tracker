-- Bloom Progressive Interactive My Room Migration (Non-Destructive Additive Migration)
-- Run in Supabase SQL Editor after 202612240001_bloom_audit_integrity_calendar.sql
-- Preserves all existing profiles, habits, completions, journal entries, and preferences.

alter table public.profiles
  add column if not exists profile_gender text not null default 'unspecified'
    check (profile_gender in ('female', 'male', 'unspecified')),
  add column if not exists room_theme text not null default 'floral'
    check (room_theme in ('astronomy', 'floral')),
  add column if not exists room_unlocked_stage smallint not null default 1
    check (room_unlocked_stage between 1 and 3),
  add column if not exists room_successful_days integer not null default 0
    check (room_successful_days >= 0);

notify pgrst, 'reload schema';
