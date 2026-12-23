import type { PostgrestError, SupabaseClient, User } from '@supabase/supabase-js';
import type { JournalDraft } from './journalService';
import { createEmptyUserProfile } from './workspaceDefaults';
import type {
  DashboardVisibility,
  FocusSessionRecord,
  Habit,
  HabitCategory,
  HabitColor,
  HabitCompletion,
  HabitDraft,
  HabitFrequency,
  HabitIconName,
  HabitReminder,
  JournalEntry,
  MoodType,
  NotificationPreferences,
  ReminderPersonality,
  ThemeId,
  TimeOfDay,
  UserProfile,
  Weekday,
} from '../types';

interface ProfileRow {
  id: string;
  preferred_name: string;
  email: string;
  bio: string;
  personal_goals: unknown;
  focus_categories: unknown;
  onboarding_completed: boolean;
}

interface PreferencesRow {
  user_id: string;
  theme: ThemeId;
  dark_mode: boolean;
  companion_name: string;
  animations_enabled: boolean;
  reminder_personality: ReminderPersonality;
  dashboard_visibility: Partial<DashboardVisibility> | null;
  notifications: Partial<NotificationPreferences> | null;
}

interface HabitRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: HabitCategory;
  icon: HabitIconName;
  color: HabitColor;
  frequency: HabitFrequency;
  weekdays: number[];
  time_of_day: TimeOfDay;
  start_date: string;
  archived: boolean;
  archived_at: string | null;
  created_at: string;
}

interface ReminderRow {
  id: string;
  user_id: string;
  habit_id: string;
  enabled: boolean;
  reminder_time: string;
  weekdays: number[];
}

interface CompletionRow {
  id: string;
  user_id: string;
  habit_id: string;
  completion_date: string;
  completed_at: string;
}

interface JournalRow {
  id: string;
  user_id: string;
  entry_date: string;
  mood: MoodType;
  reflection: string;
  gratitude: unknown;
  created_at: string;
  updated_at: string;
}

interface FocusSessionRow {
  id: string;
  user_id: string;
  habit_id: string | null;
  phase: 'focus' | 'short-break' | 'long-break';
  duration_minutes: number;
  started_at: string;
  completed_at: string;
}

export class SupabaseAuthExpiredError extends Error {
  constructor(message = 'Your session has expired. Please sign in again.') {
    super(message);
    this.name = 'SupabaseAuthExpiredError';
  }
}

export function isAuthError(error: PostgrestError | Error | null | undefined): boolean {
  if (!error) return false;
  const code = 'code' in error ? String(error.code ?? '') : '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === 'PGRST301' ||
    code === '401' ||
    msg.includes('jwt expired') ||
    msg.includes('invalid jwt') ||
    msg.includes('not authenticated')
  );
}

function throwIfError(error: PostgrestError | null): void {
  if (!error) return;
  if (isAuthError(error)) {
    throw new SupabaseAuthExpiredError();
  }
  throw new Error(error.message);
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function toWeekdays(value: number[] | null | undefined): Weekday[] {
  if (!Array.isArray(value)) return [0, 1, 2, 3, 4, 5, 6];
  return value.filter((n): n is Weekday => Number.isInteger(n) && n >= 0 && n <= 6);
}

function mapHabit(row: HabitRow, reminder?: ReminderRow): Habit {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    category: row.category,
    icon: row.icon,
    color: row.color,
    frequency: row.frequency,
    weekdays: toWeekdays(row.weekdays),
    timeOfDay: row.time_of_day,
    startDate: row.start_date,
    archived: row.archived,
    archivedAt: row.archived_at ?? undefined,
    createdAt: row.created_at,
    reminder: reminder
      ? {
          enabled: reminder.enabled,
          time: reminder.reminder_time.slice(0, 5),
          weekdays: toWeekdays(reminder.weekdays),
        }
      : undefined,
  };
}

function mapJournal(row: JournalRow): JournalEntry {
  return {
    id: row.id,
    date: row.entry_date,
    mood: row.mood,
    reflection: row.reflection,
    gratitude: toStringArray(row.gratitude),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapFocusSession(row: FocusSessionRow): FocusSessionRecord {
  return {
    id: row.id,
    habitId: row.habit_id ?? undefined,
    phase: row.phase,
    durationMinutes: row.duration_minutes,
    startedAt: row.started_at,
    completedAt: row.completed_at,
  };
}

export interface LoadedWorkspaceData {
  profile: UserProfile;
  habits: Habit[];
  completions: HabitCompletion[];
  journalEntries: JournalEntry[];
  focusSessions: FocusSessionRecord[];
}

export async function fetchWorkspaceData(
  client: SupabaseClient,
  user: User
): Promise<LoadedWorkspaceData> {
  const [
    profileRes,
    prefRes,
    habitsRes,
    remindersRes,
    completionsRes,
    journalRes,
    focusRes,
  ] = await Promise.all([
    client.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    client.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle(),
    client
      .from('habits')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    client.from('reminders').select('*').eq('user_id', user.id),
    client
      .from('habit_completions')
      .select('*')
      .eq('user_id', user.id)
      .order('completion_date', { ascending: false }),
    client
      .from('journal_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('entry_date', { ascending: false }),
    client
      .from('focus_sessions')
      .select('*')
      .eq('user_id', user.id)
      .order('completed_at', { ascending: false })
      .limit(100),
  ]);

  throwIfError(profileRes.error);
  throwIfError(prefRes.error);
  throwIfError(habitsRes.error);
  throwIfError(remindersRes.error);
  throwIfError(completionsRes.error);
  throwIfError(journalRes.error);
  throwIfError(focusRes.error);

  const metaName =
    typeof user.user_metadata?.preferred_name === 'string'
      ? user.user_metadata.preferred_name
      : typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : 'Friend';

  let profileRow = profileRes.data as ProfileRow | null;
  if (!profileRow) {
    const { data: insertedProfile, error: insProfErr } = await client
      .from('profiles')
      .upsert(
        {
          id: user.id,
          preferred_name: metaName.trim().slice(0, 80) || 'Friend',
          email: user.email ?? '',
          onboarding_completed: false,
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();
    throwIfError(insProfErr);
    profileRow = insertedProfile as ProfileRow;
  }

  let prefRow = prefRes.data as PreferencesRow | null;
  if (!prefRow) {
    const { data: insertedPref, error: insPrefErr } = await client
      .from('user_preferences')
      .upsert({ user_id: user.id }, { onConflict: 'user_id' })
      .select('*')
      .single();
    throwIfError(insPrefErr);
    prefRow = insertedPref as PreferencesRow;
  }

  const baseProfile = createEmptyUserProfile(
    profileRow.email || user.email || '',
    profileRow.preferred_name || metaName,
    Boolean(profileRow.onboarding_completed)
  );

  const profile: UserProfile = {
    ...baseProfile,
    bio: profileRow.bio ?? '',
    personalGoals: toStringArray(profileRow.personal_goals),
    focusCategories: toStringArray(profileRow.focus_categories) as HabitCategory[],
    theme: prefRow.theme ?? baseProfile.theme,
    darkMode: Boolean(prefRow.dark_mode),
    companionName: prefRow.companion_name || 'Miso',
    animationsEnabled: prefRow.animations_enabled ?? true,
    reminderPersonality: prefRow.reminder_personality ?? 'gentle',
    dashboardVisibility: {
      ...baseProfile.dashboardVisibility,
      ...(prefRow.dashboard_visibility ?? {}),
    },
    notifications: {
      ...baseProfile.notifications,
      ...(prefRow.notifications ?? {}),
      quietHours: {
        ...baseProfile.notifications.quietHours,
        ...(prefRow.notifications?.quietHours ?? {}),
      },
    },
  };

  const reminderByHabitId = new Map<string, ReminderRow>();
  for (const r of (remindersRes.data ?? []) as ReminderRow[]) {
    reminderByHabitId.set(r.habit_id, r);
  }

  const habits = ((habitsRes.data ?? []) as HabitRow[]).map((row) =>
    mapHabit(row, reminderByHabitId.get(row.id))
  );

  const completions: HabitCompletion[] = (
    (completionsRes.data ?? []) as CompletionRow[]
  ).map((c) => ({
    id: c.id,
    habitId: c.habit_id,
    date: c.completion_date,
    completedAt: c.completed_at,
  }));

  const journalEntries = ((journalRes.data ?? []) as JournalRow[]).map(mapJournal);
  const focusSessions = ((focusRes.data ?? []) as FocusSessionRow[]).map(mapFocusSession);

  return {
    profile,
    habits,
    completions,
    journalEntries,
    focusSessions,
  };
}

export async function saveProfileAndPreferences(
  client: SupabaseClient,
  userId: string,
  profile: UserProfile
): Promise<void> {
  const [profRes, prefRes] = await Promise.all([
    client
      .from('profiles')
      .upsert(
        {
          id: userId,
          preferred_name: profile.preferredName.trim().slice(0, 80) || 'Friend',
          email: profile.email,
          bio: profile.bio.slice(0, 500),
          personal_goals: profile.personalGoals,
          focus_categories: profile.focusCategories,
          onboarding_completed: profile.onboardingCompleted,
        },
        { onConflict: 'id' }
      ),
    client
      .from('user_preferences')
      .upsert(
        {
          user_id: userId,
          theme: profile.theme,
          dark_mode: profile.darkMode,
          companion_name: profile.companionName.trim().slice(0, 40) || 'Miso',
          animations_enabled: profile.animationsEnabled,
          reminder_personality: profile.reminderPersonality,
          dashboard_visibility: profile.dashboardVisibility,
          notifications: profile.notifications,
        },
        { onConflict: 'user_id' }
      ),
  ]);

  throwIfError(profRes.error);
  throwIfError(prefRes.error);
}

export async function insertHabitRow(
  client: SupabaseClient,
  userId: string,
  draft: HabitDraft
): Promise<Habit> {
  const weekdays =
    draft.frequency === 'daily'
      ? ([0, 1, 2, 3, 4, 5, 6] as Weekday[])
      : [...draft.weekdays];

  const { data: inserted, error } = await client
    .from('habits')
    .insert({
      user_id: userId,
      title: draft.title.trim().slice(0, 80),
      description: draft.description?.trim().slice(0, 500) || null,
      category: draft.category,
      icon: draft.icon,
      color: draft.color,
      frequency: draft.frequency,
      weekdays,
      time_of_day: draft.timeOfDay,
      start_date: draft.startDate,
      archived: false,
    })
    .select('*')
    .single();

  throwIfError(error);
  const habitRow = inserted as HabitRow;

  let reminderRow: ReminderRow | undefined;
  if (draft.reminder) {
    const { data: remData, error: remErr } = await client
      .from('reminders')
      .upsert(
        {
          user_id: userId,
          habit_id: habitRow.id,
          enabled: draft.reminder.enabled,
          reminder_time: draft.reminder.time,
          weekdays:
            draft.reminder.weekdays.length > 0 ? draft.reminder.weekdays : weekdays,
        },
        { onConflict: 'habit_id' }
      )
      .select('*')
      .single();
    throwIfError(remErr);
    reminderRow = remData as ReminderRow;
  }

  return mapHabit(habitRow, reminderRow);
}

export async function updateHabitRow(
  client: SupabaseClient,
  userId: string,
  habitId: string,
  draft: HabitDraft
): Promise<Habit> {
  const weekdays =
    draft.frequency === 'daily'
      ? ([0, 1, 2, 3, 4, 5, 6] as Weekday[])
      : [...draft.weekdays];

  const { data: updated, error } = await client
    .from('habits')
    .update({
      title: draft.title.trim().slice(0, 80),
      description: draft.description?.trim().slice(0, 500) || null,
      category: draft.category,
      icon: draft.icon,
      color: draft.color,
      frequency: draft.frequency,
      weekdays,
      time_of_day: draft.timeOfDay,
      start_date: draft.startDate,
    })
    .eq('id', habitId)
    .eq('user_id', userId)
    .select('*')
    .single();

  throwIfError(error);
  const habitRow = updated as HabitRow;

  let reminderRow: ReminderRow | undefined;
  if (draft.reminder) {
    const { data: remData, error: remErr } = await client
      .from('reminders')
      .upsert(
        {
          user_id: userId,
          habit_id: habitId,
          enabled: draft.reminder.enabled,
          reminder_time: draft.reminder.time,
          weekdays:
            draft.reminder.weekdays.length > 0 ? draft.reminder.weekdays : weekdays,
        },
        { onConflict: 'habit_id' }
      )
      .select('*')
      .single();
    throwIfError(remErr);
    reminderRow = remData as ReminderRow;
  }

  return mapHabit(habitRow, reminderRow);
}

export async function upsertHabitReminderRow(
  client: SupabaseClient,
  userId: string,
  habitId: string,
  reminder: HabitReminder | undefined
): Promise<void> {
  if (!reminder) {
    const { error } = await client
      .from('reminders')
      .delete()
      .eq('habit_id', habitId)
      .eq('user_id', userId);
    throwIfError(error);
    return;
  }

  const { error } = await client.from('reminders').upsert(
    {
      user_id: userId,
      habit_id: habitId,
      enabled: reminder.enabled,
      reminder_time: reminder.time,
      weekdays: reminder.weekdays,
    },
    { onConflict: 'habit_id' }
  );
  throwIfError(error);
}

export async function setHabitArchivedRow(
  client: SupabaseClient,
  userId: string,
  habitId: string,
  archived: boolean,
  archivedAt?: string
): Promise<void> {
  const { error } = await client
    .from('habits')
    .update({
      archived,
      archived_at: archived ? archivedAt ?? null : null,
    })
    .eq('id', habitId)
    .eq('user_id', userId);
  throwIfError(error);
}

export async function deleteHabitRow(
  client: SupabaseClient,
  userId: string,
  habitId: string
): Promise<void> {
  const { error } = await client
    .from('habits')
    .delete()
    .eq('id', habitId)
    .eq('user_id', userId);
  throwIfError(error);
}

export async function toggleHabitCompletionRow(
  client: SupabaseClient,
  userId: string,
  habitId: string,
  dateKey: string,
  shouldComplete: boolean
): Promise<HabitCompletion | null> {
  if (shouldComplete) {
    // Upsert/ignoreDuplicates prevents duplicate completion errors while honoring UNIQUE(habit_id, completion_date)
    const { data, error } = await client
      .from('habit_completions')
      .upsert(
        {
          user_id: userId,
          habit_id: habitId,
          completion_date: dateKey,
        },
        { onConflict: 'habit_id,completion_date' }
      )
      .select('*')
      .single();
    throwIfError(error);
    const row = data as CompletionRow;
    return {
      id: row.id,
      habitId: row.habit_id,
      date: row.completion_date,
      completedAt: row.completed_at,
    };
  }

  const { error } = await client
    .from('habit_completions')
    .delete()
    .eq('user_id', userId)
    .eq('habit_id', habitId)
    .eq('completion_date', dateKey);
  throwIfError(error);
  return null;
}

export async function upsertJournalEntryRow(
  client: SupabaseClient,
  userId: string,
  draft: JournalDraft,
  editingId?: string
): Promise<JournalEntry> {
  const cleanedGratitude = draft.gratitude.map((g) => g.trim()).filter(Boolean);

  if (editingId) {
    const { data, error } = await client
      .from('journal_entries')
      .update({
        entry_date: draft.date,
        mood: draft.mood,
        reflection: draft.reflection.trim().slice(0, 5000),
        gratitude: cleanedGratitude,
      })
      .eq('id', editingId)
      .eq('user_id', userId)
      .select('*')
      .single();
    throwIfError(error);
    return mapJournal(data as JournalRow);
  }

  const { data, error } = await client
    .from('journal_entries')
    .insert({
      user_id: userId,
      entry_date: draft.date,
      mood: draft.mood,
      reflection: draft.reflection.trim().slice(0, 5000),
      gratitude: cleanedGratitude,
    })
    .select('*')
    .single();
  throwIfError(error);
  return mapJournal(data as JournalRow);
}

export async function deleteJournalEntryRow(
  client: SupabaseClient,
  userId: string,
  entryId: string
): Promise<void> {
  const { error } = await client
    .from('journal_entries')
    .delete()
    .eq('id', entryId)
    .eq('user_id', userId);
  throwIfError(error);
}

export async function insertFocusSessionRow(
  client: SupabaseClient,
  userId: string,
  session: Omit<FocusSessionRecord, 'id'>
): Promise<FocusSessionRecord> {
  const { data, error } = await client
    .from('focus_sessions')
    .insert({
      user_id: userId,
      habit_id: session.habitId ?? null,
      phase: session.phase,
      duration_minutes: session.durationMinutes,
      started_at: session.startedAt,
      completed_at: session.completedAt,
    })
    .select('*')
    .single();
  throwIfError(error);
  return mapFocusSession(data as FocusSessionRow);
}

export async function deleteAllUserWorkspaceRows(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  const [hRes, jRes, fRes, prefRes, profRes] = await Promise.all([
    client.from('habits').delete().eq('user_id', userId),
    client.from('journal_entries').delete().eq('user_id', userId),
    client.from('focus_sessions').delete().eq('user_id', userId),
    client.from('user_preferences').delete().eq('user_id', userId),
    client.from('profiles').delete().eq('id', userId),
  ]);

  throwIfError(hRes.error);
  throwIfError(jRes.error);
  throwIfError(fRes.error);
  throwIfError(prefRes.error);
  throwIfError(profRes.error);
}
