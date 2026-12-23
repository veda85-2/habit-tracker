-- Bloom Journey, Interactive Study Room, Companion XP & Break Room Migration
-- Non-destructive additive SQL migration preserving all existing data and authentication.
-- Run in Supabase SQL Editor or via `supabase db push`.

-- 1. Update default companion name for newly created accounts to Mira (preserves existing rows)
alter table public.user_preferences
  alter column companion_name set default 'Mira';

-- 2. GOALS (My Journey)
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

-- 3. GOAL MILESTONES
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

-- 4. COMPANION STATE, ROOM LAYOUT & PET PREFERENCES
-- Progression columns (`total_xp`, `level`, `skill_xp`, `unlocked_item_ids`) are read-only to client direct writes;
-- they are mutated exclusively by transactional RPCs below.
create table if not exists public.companion_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  total_xp integer not null default 0 check (total_xp >= 0),
  level integer not null default 1 check (level >= 1),
  current_outfit_id text not null default 'lavender-hoodie',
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
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_companion_profiles_updated_at on public.companion_profiles;
create trigger trg_companion_profiles_updated_at
  before update on public.companion_profiles
  for each row execute function public.set_updated_at();

alter table public.companion_profiles enable row level security;
revoke all on public.companion_profiles from anon;
revoke all on public.companion_profiles from authenticated;
grant select, insert on public.companion_profiles to authenticated;
-- Only allow direct client UPDATE on non-XP cosmetic layout preferences
grant update (current_outfit_id, current_activity, room_layout, room_lighting, pet_preferences, updated_at)
  on public.companion_profiles to authenticated;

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

-- 5. XP EVENTS LEDGER (Idempotent anti-farming log)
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

-- 6. USER ACHIEVEMENTS (Reward history)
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

-- 7. GAME SCORES (Break Room mini games)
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
-- TRANSACTIONAL SERVER-VERIFIED XP & UNDO RPCs (Anti-farming enforcement)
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

  -- Clean escalating RPG curve: level n requires 100 * n XP to advance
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

  -- Verify underlying activity record actually belongs to the caller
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
