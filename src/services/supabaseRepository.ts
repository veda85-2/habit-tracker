import type { PostgrestError, SupabaseClient, User } from '@supabase/supabase-js';
import type { JournalDraft } from './journalService';
import { dedupeHabitsById } from './habitService';
import { DEFAULT_WALLPAPER_PREFERENCES } from './wallpaperCatalog';
import { getTodayKey } from '../utils/date';
import { normalizeHabitTitle } from '../utils/scheduling';
import {
  createEmptyUserProfile,
  DEFAULT_COMPANION_SETTINGS,
  normalizeThemeId,
} from './workspaceDefaults';
import type {
  CalendarEvent,
  CalendarEventColor,
  CalendarEventDraft,
  CalendarItemKind,
  CompanionSettings,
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
  ProfileGender,
  ProgressiveRoomStage,
  ProgressiveRoomTheme,
  ReminderPersonality,
  ThemeId,
  TimeOfDay,
  UserProfile,
  WallpaperPreferences,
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
  profile_gender?: ProfileGender | null;
  room_theme?: ProgressiveRoomTheme | null;
  room_unlocked_stage?: number | null;
  room_successful_days?: number | null;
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
  wallpaper_settings?: Partial<WallpaperPreferences> | null;
  companion_settings?: Partial<CompanionSettings> | null;
}

interface HabitRow {
  id: string;
  user_id: string;
  client_key?: string | null;
  title: string;
  description: string | null;
  category: HabitCategory;
  icon: HabitIconName;
  color: HabitColor;
  frequency: HabitFrequency;
  weekdays: number[];
  time_of_day: TimeOfDay;
  scheduled_time?: string | null;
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
  title?: string | null;
  mood: MoodType;
  reflection: string;
  gratitude: unknown;
  achievements?: unknown;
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

interface CalendarEventRow {
  id: string;
  user_id: string;
  title: string;
  notes: string | null;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  kind: CalendarItemKind;
  color: CalendarEventColor;
  completed: boolean;
  completed_at: string | null;
  linked_habit_id: string | null;
  created_at: string;
  updated_at: string;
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

function isMissingSchemaObjectError(error: PostgrestError | null | undefined): boolean {
  if (!error) return false;
  const code = String(error.code ?? '');
  const msg = `${error.message ?? ''} ${error.details ?? ''} ${error.hint ?? ''}`.toLowerCase();
  return (
    code === '42703' ||
    code === '42P01' ||
    code === '42P10' ||
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    code === '23514' ||
    msg.includes('column') ||
    msg.includes('relation') ||
    msg.includes('schema cache') ||
    msg.includes('on conflict') ||
    msg.includes('client_key') ||
    msg.includes('check constraint')
  );
}

let habitsClientKeyColumnSupported = true;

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

// Local device fallback for optional redesign columns before the additive SQL migration is applied
const EXTRA_PREF_CACHE_PREFIX = 'bloom_extra_prefs_v1_';
const LOCAL_EVENTS_PREFIX = 'bloom_local_calendar_events_v1_';

interface CachedExtraPrefs {
  wallpaper?: WallpaperPreferences;
  companion?: CompanionSettings;
  theme?: ThemeId;
  habitScheduledTimes?: Record<string, string>;
  profileGender?: ProfileGender;
  roomTheme?: ProgressiveRoomTheme;
  roomUnlockedStage?: ProgressiveRoomStage;
  roomSuccessfulDays?: number;
}

function readExtraPrefCache(userId: string): CachedExtraPrefs {
  try {
    const raw = window.localStorage.getItem(`${EXTRA_PREF_CACHE_PREFIX}${userId}`);
    if (!raw) return {};
    return JSON.parse(raw) as CachedExtraPrefs;
  } catch {
    return {};
  }
}

function writeExtraPrefCache(userId: string, patch: Partial<CachedExtraPrefs>): void {
  try {
    const current = readExtraPrefCache(userId);
    window.localStorage.setItem(
      `${EXTRA_PREF_CACHE_PREFIX}${userId}`,
      JSON.stringify({ ...current, ...patch })
    );
  } catch {
    // Ignore storage restriction
  }
}

function readLocalEvents(userId: string): CalendarEvent[] {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_EVENTS_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CalendarEvent[]) : [];
  } catch {
    return [];
  }
}

function writeLocalEvents(userId: string, events: CalendarEvent[]): void {
  try {
    window.localStorage.setItem(`${LOCAL_EVENTS_PREFIX}${userId}`, JSON.stringify(events));
  } catch {
    // Ignore
  }
}

function mapHabit(
  row: HabitRow,
  reminder?: ReminderRow,
  fallbackScheduledTime?: string
): Habit {
  return {
    id: row.id,
    clientKey: row.client_key ?? undefined,
    title: row.title,
    description: row.description ?? undefined,
    category: row.category,
    icon: row.icon,
    color: row.color,
    frequency: row.frequency,
    weekdays: toWeekdays(row.weekdays),
    timeOfDay: row.time_of_day,
    scheduledTime: row.scheduled_time?.slice(0, 5) ?? fallbackScheduledTime,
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
    title: row.title ?? '',
    mood: row.mood,
    reflection: row.reflection,
    gratitude: toStringArray(row.gratitude),
    achievements: toStringArray(row.achievements),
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

function mapCalendarEvent(row: CalendarEventRow): CalendarEvent {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes ?? undefined,
    date: row.event_date,
    startTime: row.start_time?.slice(0, 5) ?? undefined,
    endTime: row.end_time?.slice(0, 5) ?? undefined,
    kind: row.kind,
    color: row.color,
    completed: Boolean(row.completed),
    completedAt: row.completed_at ?? undefined,
    linkedHabitId: row.linked_habit_id ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface LoadedWorkspaceData {
  profile: UserProfile;
  habits: Habit[];
  completions: HabitCompletion[];
  journalEntries: JournalEntry[];
  focusSessions: FocusSessionRecord[];
  calendarEvents: CalendarEvent[];
  calendarEventsTableAvailable: boolean;
}

function firstNonEmptyString(...values: unknown[]): string {
  for (const val of values) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
}

function formatNameFromEmail(email: string): string {
  const local = email.split('@')[0]?.trim() ?? '';
  if (!local) return '';
  const token = local.split(/[._+-]/).find((part) => part.trim().length > 0) ?? '';
  if (!token) return '';
  return token.charAt(0).toUpperCase() + token.slice(1);
}

/**
 * Extracts a friendly display name from Supabase/Google OAuth user metadata & identities.
 */
export function resolveAuthenticatedDisplayName(user: {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
  identities?: Array<{ identity_data?: Record<string, unknown> | null }> | null;
}): string {
  const meta = user.user_metadata ?? {};
  const firstIdentity = user.identities?.[0]?.identity_data ?? {};
  const raw = firstNonEmptyString(
    meta.preferred_name,
    meta.full_name,
    meta.name,
    meta.given_name,
    firstIdentity.full_name,
    firstIdentity.name,
    firstIdentity.given_name
  );
  if (raw) return raw.slice(0, 80);
  const email = firstNonEmptyString(user.email, meta.email, firstIdentity.email);
  const derived = email ? formatNameFromEmail(email) : '';
  return (derived || 'Friend').slice(0, 80);
}

/**
 * Extracts the authenticated user's email reliably across email/password and Google OAuth.
 */
export function resolveAuthenticatedEmail(user: {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
  identities?: Array<{ identity_data?: Record<string, unknown> | null }> | null;
}): string {
  const meta = user.user_metadata ?? {};
  const firstIdentity = user.identities?.[0]?.identity_data ?? {};
  return firstNonEmptyString(user.email, meta.email, firstIdentity.email);
}

function computeMetaProfileFields(user: User): { metaName: string; resolvedEmail: string } {
  return {
    metaName: resolveAuthenticatedDisplayName(user),
    resolvedEmail: resolveAuthenticatedEmail(user),
  };
}

function pickInitialProfileName(storedName: string | null | undefined, metaName: string): string {
  const trimmedStored = typeof storedName === 'string' ? storedName.trim() : '';
  if (!trimmedStored || trimmedStored === 'Friend') {
    return metaName || 'Friend';
  }
  return trimmedStored;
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
    eventsRes,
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
    client
      .from('calendar_events')
      .select('*')
      .eq('user_id', user.id)
      .order('event_date', { ascending: true }),
  ]);

  throwIfError(profileRes.error);
  throwIfError(prefRes.error);
  throwIfError(habitsRes.error);
  throwIfError(remindersRes.error);
  throwIfError(completionsRes.error);
  throwIfError(journalRes.error);
  throwIfError(focusRes.error);

  if (eventsRes.error && !isMissingSchemaObjectError(eventsRes.error)) {
    throwIfError(eventsRes.error);
  }

  // Never trust unauthenticated fallback profiles; always scope to verified user
  const { metaName, resolvedEmail } = computeMetaProfileFields(user);

  let profileRow = profileRes.data as ProfileRow | null;
  if (!profileRow) {
    const { data: insertedProfile, error: insProfErr } = await client
      .from('profiles')
      .upsert(
        {
          id: user.id,
          preferred_name: metaName.trim().slice(0, 80) || 'Friend',
          email: resolvedEmail,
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

  const extraCache = readExtraPrefCache(user.id);
  const baseProfile = createEmptyUserProfile(
    profileRow.email?.trim() || resolvedEmail,
    pickInitialProfileName(profileRow.preferred_name, metaName),
    Boolean(profileRow.onboarding_completed)
  );

  const remoteWallpaper = prefRow.wallpaper_settings ?? extraCache.wallpaper;
  const remoteCompanion = prefRow.companion_settings ?? extraCache.companion;

  const rawGender = profileRow.profile_gender ?? extraCache.profileGender ?? 'unspecified';
  const normalizedGender: ProfileGender =
    rawGender === 'male' || rawGender === 'female' ? rawGender : 'unspecified';

  const rawRoomTheme = profileRow.room_theme ?? extraCache.roomTheme;
  const normalizedRoomTheme: ProgressiveRoomTheme =
    rawRoomTheme === 'astronomy' || rawRoomTheme === 'floral'
      ? rawRoomTheme
      : normalizedGender === 'male'
        ? 'astronomy'
        : 'floral';

  const persistedStageNum = Math.max(
    1,
    Math.min(
      3,
      Math.round(Number(profileRow.room_unlocked_stage ?? extraCache.roomUnlockedStage ?? 1)) || 1
    )
  ) as ProgressiveRoomStage;

  const persistedSuccessDays = Math.max(
    0,
    Math.round(Number(profileRow.room_successful_days ?? extraCache.roomSuccessfulDays ?? 0)) || 0
  );

  const profile: UserProfile = {
    ...baseProfile,
    bio: profileRow.bio ?? '',
    personalGoals: toStringArray(profileRow.personal_goals),
    focusCategories: toStringArray(profileRow.focus_categories) as HabitCategory[],
    profileGender: normalizedGender,
    roomTheme: normalizedRoomTheme,
    roomUnlockedStage: persistedStageNum,
    roomSuccessfulDays: persistedSuccessDays,
    theme: normalizeThemeId(extraCache.theme ?? prefRow.theme ?? baseProfile.theme),
    darkMode: Boolean(prefRow.dark_mode),
    companionName: prefRow.companion_name || baseProfile.companionName,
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
    wallpaper: {
      ...DEFAULT_WALLPAPER_PREFERENCES,
      ...(remoteWallpaper ?? {}),
    },
    companion: {
      ...DEFAULT_COMPANION_SETTINGS,
      ...(remoteCompanion ?? {}),
    },
  };

  const reminderByHabitId = new Map<string, ReminderRow>();
  for (const r of (remindersRes.data ?? []) as ReminderRow[]) {
    reminderByHabitId.set(r.habit_id, r);
  }

  const habits = dedupeHabitsById(
    ((habitsRes.data ?? []) as HabitRow[]).map((row) =>
      mapHabit(row, reminderByHabitId.get(row.id), extraCache.habitScheduledTimes?.[row.id])
    )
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
  const calendarEventsTableAvailable = !eventsRes.error;
  const calendarEvents = eventsRes.error
    ? readLocalEvents(user.id)
    : ((eventsRes.data ?? []) as CalendarEventRow[]).map(mapCalendarEvent);

  return {
    profile,
    habits,
    completions,
    journalEntries,
    focusSessions,
    calendarEvents,
    calendarEventsTableAvailable,
  };
}

function toLegacyDbTheme(theme: ThemeId): 'linen' | 'sage' | 'rose' {
  if (theme === 'indigo' || theme === 'sage') return 'sage';
  if (theme === 'sunset' || theme === 'rose') return 'rose';
  return 'linen';
}

function toLegacyHabitColor(color: HabitColor): 'sage' | 'rose' | 'lavender' | 'ochre' | 'espresso' {
  if (color === 'coral' || color === 'rose') return 'rose';
  if (color === 'lavender') return 'lavender';
  if (color === 'indigo' || color === 'espresso') return 'espresso';
  return 'sage';
}

function toLegacyJournalMood(mood: MoodType): MoodType {
  if (mood === 'Calm') return 'Peaceful';
  if (mood === 'Focused') return 'Energized';
  if (mood === 'Happy') return 'Grateful';
  return mood;
}

export async function saveProfileAndPreferences(
  client: SupabaseClient,
  userId: string,
  profile: UserProfile
): Promise<void> {
  // Never store large base64 custom wallpapers inside JSONB column; keep lightweight metadata
  const sanitizedWallpaper: WallpaperPreferences = {
    activeWallpaperId: profile.wallpaper.activeWallpaperId,
    focusWallpaperId: profile.wallpaper.focusWallpaperId,
    brightness: profile.wallpaper.brightness,
    blur: profile.wallpaper.blur,
    animationIntensity: profile.wallpaper.animationIntensity,
    motionEnabled: profile.wallpaper.motionEnabled,
    autoRotate: profile.wallpaper.autoRotate,
    lowPowerMode: profile.wallpaper.lowPowerMode,
    customWallpaperName: profile.wallpaper.customWallpaperName,
  };

  writeExtraPrefCache(userId, {
    wallpaper: sanitizedWallpaper,
    companion: profile.companion,
    theme: profile.theme,
    profileGender: profile.profileGender,
    roomTheme: profile.roomTheme,
    roomUnlockedStage: profile.roomUnlockedStage,
    roomSuccessfulDays: profile.roomSuccessfulDays,
  });

  const profRes = await client.from('profiles').upsert(
    {
      id: userId,
      preferred_name: profile.preferredName.trim().slice(0, 80) || 'Friend',
      email: profile.email,
      bio: profile.bio.slice(0, 500),
      personal_goals: profile.personalGoals,
      focus_categories: profile.focusCategories,
      onboarding_completed: profile.onboardingCompleted,
      profile_gender: profile.profileGender,
      room_theme: profile.roomTheme,
      room_unlocked_stage: profile.roomUnlockedStage,
      room_successful_days: profile.roomSuccessfulDays,
    },
    { onConflict: 'id' }
  );
  if (profRes.error && isMissingSchemaObjectError(profRes.error)) {
    const legacyProfRes = await client.from('profiles').upsert(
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
    );
    throwIfError(legacyProfRes.error);
  } else {
    throwIfError(profRes.error);
  }

  const prefPayload = {
    user_id: userId,
    theme: profile.theme,
    dark_mode: profile.darkMode,
    companion_name: profile.companionName.trim().slice(0, 40) || 'Mira',
    animations_enabled: profile.animationsEnabled,
    reminder_personality: profile.reminderPersonality,
    dashboard_visibility: profile.dashboardVisibility,
    notifications: profile.notifications,
    wallpaper_settings: sanitizedWallpaper,
    companion_settings: profile.companion,
  };

  const { error: prefErr } = await client
    .from('user_preferences')
    .upsert(prefPayload, { onConflict: 'user_id' });

  if (prefErr && isMissingSchemaObjectError(prefErr)) {
    // Graceful compatibility if the additive anime migration has not been applied yet
    const { error: legacyErr } = await client.from('user_preferences').upsert(
      {
        user_id: userId,
        theme: toLegacyDbTheme(profile.theme),
        dark_mode: profile.darkMode,
        companion_name: profile.companionName.trim().slice(0, 40) || 'Mira',
        animations_enabled: profile.animationsEnabled,
        reminder_personality: profile.reminderPersonality,
        dashboard_visibility: profile.dashboardVisibility,
        notifications: profile.notifications,
      },
      { onConflict: 'user_id' }
    );
    throwIfError(legacyErr);
    return;
  }

  throwIfError(prefErr);
}

export async function fetchRemoteOnboardingSnapshot(
  client: SupabaseClient,
  userId: string
): Promise<{ onboardingCompleted: boolean; habits: Habit[] }> {
  const [profRes, habitsRes, remindersRes] = await Promise.all([
    client.from('profiles').select('onboarding_completed').eq('id', userId).maybeSingle(),
    client
      .from('habits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    client.from('reminders').select('*').eq('user_id', userId),
  ]);
  throwIfError(profRes.error);
  throwIfError(habitsRes.error);
  throwIfError(remindersRes.error);

  const extraCache = readExtraPrefCache(userId);
  const reminderByHabitId = new Map<string, ReminderRow>();
  for (const r of (remindersRes.data ?? []) as ReminderRow[]) {
    reminderByHabitId.set(r.habit_id, r);
  }
  const habits = dedupeHabitsById(
    ((habitsRes.data ?? []) as HabitRow[]).map((row) =>
      mapHabit(row, reminderByHabitId.get(row.id), extraCache.habitScheduledTimes?.[row.id])
    )
  );
  return {
    onboardingCompleted: Boolean((profRes.data as { onboarding_completed?: boolean } | null)?.onboarding_completed),
    habits,
  };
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

  const basePayload = {
    user_id: userId,
    title: draft.title.trim().slice(0, 80),
    description: draft.description?.trim().slice(0, 500) || null,
    category: draft.category,
    icon: draft.icon,
    color: draft.color,
    frequency: draft.frequency,
    weekdays,
    time_of_day: draft.timeOfDay,
    scheduled_time: draft.scheduledTime || null,
    start_date: draft.startDate,
    archived: false,
    ...(draft.clientKey ? { client_key: draft.clientKey } : {}),
  };

  let inserted: unknown = null;
  let error: PostgrestError | null = null;

  if (draft.clientKey && habitsClientKeyColumnSupported) {
    // ignoreDuplicates guarantees an already-archived row with the same client_key is never un-archived
    const res = await client
      .from('habits')
      .upsert(basePayload, { onConflict: 'user_id,client_key', ignoreDuplicates: true })
      .select('*')
      .maybeSingle();

    if (res.error) {
      if (isMissingSchemaObjectError(res.error)) {
        habitsClientKeyColumnSupported = false;
      }
      error = res.error;
    } else if (res.data) {
      inserted = res.data;
    } else {
      const { data: existingRows, error: fetchConflictErr } = await client
        .from('habits')
        .select('*')
        .eq('user_id', userId)
        .eq('client_key', draft.clientKey)
        .limit(1);
      throwIfError(fetchConflictErr);
      const winningRow = ((existingRows ?? []) as HabitRow[])[0];
      if (winningRow) {
        return mapHabit(winningRow, undefined, draft.scheduledTime);
      }
    }
  } else {
    const { client_key: _droppedKey, ...payloadWithoutClientKey } = basePayload as typeof basePayload & {
      client_key?: string;
    };
    const res = await client
      .from('habits')
      .insert(payloadWithoutClientKey)
      .select('*')
      .single();
    inserted = res.data;
    error = res.error;
  }

  if (error && isMissingSchemaObjectError(error)) {
    // Graceful fallback before bloom_v1_final.sql (missing client_key or scheduled_time column):
    // When creating onboarding starter habits, avoid recreating either active OR archived habits.
    if (draft.clientKey?.startsWith('onboarding:')) {
      const { data: existingRows } = await client
        .from('habits')
        .select('*')
        .eq('user_id', userId);
      const targetNorm = normalizeHabitTitle(basePayload.title);
      const match = ((existingRows ?? []) as HabitRow[]).find(
        (row) => normalizeHabitTitle(row.title) === targetNorm
      );
      if (match) {
        return mapHabit(match, undefined, draft.scheduledTime);
      }
    }

    const { client_key: _ignoredKey, ...noClientKeyPayload } = basePayload as typeof basePayload & {
      client_key?: string;
    };

    const retryWithoutClientKey = await client
      .from('habits')
      .insert(noClientKeyPayload)
      .select('*')
      .single();

    if (retryWithoutClientKey.error && isMissingSchemaObjectError(retryWithoutClientKey.error)) {
      const legacyPayload = {
        user_id: userId,
        title: basePayload.title,
        description: basePayload.description,
        category: basePayload.category,
        icon: basePayload.icon,
        color: toLegacyHabitColor(draft.color),
        frequency: basePayload.frequency,
        weekdays: basePayload.weekdays,
        time_of_day: basePayload.time_of_day,
        start_date: basePayload.start_date,
        archived: false,
      };

      const fallback = await client
        .from('habits')
        .insert(legacyPayload)
        .select('*')
        .single();
      inserted = fallback.data;
      error = fallback.error;
    } else {
      inserted = retryWithoutClientKey.data;
      error = retryWithoutClientKey.error;
    }
  }

  throwIfError(error);
  const habitRow = inserted as HabitRow;

  if (draft.scheduledTime) {
    const prevTimes = readExtraPrefCache(userId).habitScheduledTimes ?? {};
    writeExtraPrefCache(userId, {
      habitScheduledTimes: { ...prevTimes, [habitRow.id]: draft.scheduledTime },
    });
  }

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

  return mapHabit(habitRow, reminderRow, draft.scheduledTime);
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

  let { data: updated, error } = await client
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
      scheduled_time: draft.scheduledTime || null,
      start_date: draft.startDate,
    })
    .eq('id', habitId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error && isMissingSchemaObjectError(error)) {
    const fallback = await client
      .from('habits')
      .update({
        title: draft.title.trim().slice(0, 80),
        description: draft.description?.trim().slice(0, 500) || null,
        category: draft.category,
        icon: draft.icon,
        color: toLegacyHabitColor(draft.color),
        frequency: draft.frequency,
        weekdays,
        time_of_day: draft.timeOfDay,
        start_date: draft.startDate,
      })
      .eq('id', habitId)
      .eq('user_id', userId)
      .select('*')
      .single();
    updated = fallback.data;
    error = fallback.error;
  }

  throwIfError(error);
  const habitRow = updated as HabitRow;

  const prevTimes = { ...(readExtraPrefCache(userId).habitScheduledTimes ?? {}) };
  if (draft.scheduledTime) {
    prevTimes[habitId] = draft.scheduledTime;
  } else {
    delete prevTimes[habitId];
  }
  writeExtraPrefCache(userId, {
    habitScheduledTimes: prevTimes,
  });

  await upsertHabitReminderRow(client, userId, habitId, draft.reminder);
  const reminderRow: ReminderRow | undefined = draft.reminder
    ? {
        id: habitId,
        user_id: userId,
        habit_id: habitId,
        enabled: draft.reminder.enabled,
        reminder_time: draft.reminder.time,
        weekdays:
          draft.reminder.weekdays.length > 0 ? draft.reminder.weekdays : weekdays,
      }
    : undefined;

  return mapHabit(habitRow, reminderRow, draft.scheduledTime || undefined);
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
): Promise<Habit> {
  const effectiveArchivedAt = archived ? archivedAt ?? getTodayKey() : null;
  const { data, error } = await client
    .from('habits')
    .update({
      archived,
      archived_at: effectiveArchivedAt,
    })
    .eq('id', habitId)
    .eq('user_id', userId)
    .select('*')
    .single();
  throwIfError(error);
  const extraCache = readExtraPrefCache(userId);
  const row = data as HabitRow;
  return mapHabit(row, undefined, extraCache.habitScheduledTimes?.[row.id]);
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
  const cleanedAchievements = (draft.achievements ?? []).map((a) => a.trim()).filter(Boolean);
  const cleanedTitle = (draft.title ?? '').trim().slice(0, 160);

  const extendedPayload = {
    entry_date: draft.date,
    title: cleanedTitle,
    mood: draft.mood,
    reflection: draft.reflection.trim().slice(0, 5000),
    gratitude: cleanedGratitude,
    achievements: cleanedAchievements,
  };

  const legacyPayload = {
    entry_date: draft.date,
    mood: toLegacyJournalMood(draft.mood),
    reflection: draft.reflection.trim().slice(0, 5000),
    gratitude: cleanedGratitude,
  };

  if (editingId) {
    let { data, error } = await client
      .from('journal_entries')
      .update(extendedPayload)
      .eq('id', editingId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error && isMissingSchemaObjectError(error)) {
      const fallback = await client
        .from('journal_entries')
        .update(legacyPayload)
        .eq('id', editingId)
        .eq('user_id', userId)
        .select('*')
        .single();
      data = fallback.data;
      error = fallback.error;
    }

    throwIfError(error);
    return mapJournal(data as JournalRow);
  }

  let { data, error } = await client
    .from('journal_entries')
    .insert({ user_id: userId, ...extendedPayload })
    .select('*')
    .single();

  if (error && isMissingSchemaObjectError(error)) {
    const fallback = await client
      .from('journal_entries')
      .insert({ user_id: userId, ...legacyPayload })
      .select('*')
      .single();
    data = fallback.data;
    error = fallback.error;
  }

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

export async function upsertCalendarEventRow(
  client: SupabaseClient,
  userId: string,
  draft: CalendarEventDraft,
  editingId?: string,
  skipRemote = false
): Promise<CalendarEvent> {
  const payload = {
    user_id: userId,
    title: draft.title.trim().slice(0, 120),
    notes: draft.notes?.trim().slice(0, 1000) || null,
    event_date: draft.date,
    start_time: draft.startTime || null,
    end_time: draft.endTime || null,
    kind: draft.kind,
    color: draft.color,
    linked_habit_id: draft.linkedHabitId || null,
  };

  const persistLocally = (): CalendarEvent => {
    const now = new Date().toISOString();
    const current = readLocalEvents(userId);
    const saved: CalendarEvent = editingId
      ? {
          ...(current.find((e) => e.id === editingId) ?? {
            id: editingId,
            completed: false,
            createdAt: now,
          }),
          title: payload.title,
          notes: payload.notes ?? undefined,
          date: payload.event_date,
          startTime: payload.start_time ?? undefined,
          endTime: payload.end_time ?? undefined,
          kind: payload.kind,
          color: payload.color,
          linkedHabitId: payload.linked_habit_id ?? undefined,
          updatedAt: now,
        }
      : {
          id: `evt-local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: payload.title,
          notes: payload.notes ?? undefined,
          date: payload.event_date,
          startTime: payload.start_time ?? undefined,
          endTime: payload.end_time ?? undefined,
          kind: payload.kind,
          color: payload.color,
          completed: false,
          linkedHabitId: payload.linked_habit_id ?? undefined,
          createdAt: now,
          updatedAt: now,
        };
    const next = editingId
      ? current.map((e) => (e.id === editingId ? saved : e))
      : [...current, saved];
    writeLocalEvents(userId, next);
    return saved;
  };

  if (skipRemote) {
    return persistLocally();
  }

  const query = editingId
    ? client
        .from('calendar_events')
        .update(payload)
        .eq('id', editingId)
        .eq('user_id', userId)
        .select('*')
        .single()
    : client.from('calendar_events').insert(payload).select('*').single();

  const { data, error } = await query;
  if (error && isMissingSchemaObjectError(error)) {
    return persistLocally();
  }

  throwIfError(error);
  return mapCalendarEvent(data as CalendarEventRow);
}

export async function toggleCalendarEventRow(
  client: SupabaseClient,
  userId: string,
  eventId: string,
  completed: boolean,
  skipRemote = false
): Promise<void> {
  const toggleLocally = () => {
    const current = readLocalEvents(userId);
    writeLocalEvents(
      userId,
      current.map((e) =>
        e.id === eventId
          ? { ...e, completed, completedAt: completed ? new Date().toISOString() : undefined }
          : e
      )
    );
  };

  if (skipRemote) {
    toggleLocally();
    return;
  }

  const { error } = await client
    .from('calendar_events')
    .update({
      completed,
      completed_at: completed ? new Date().toISOString() : null,
    })
    .eq('id', eventId)
    .eq('user_id', userId);

  if (error && isMissingSchemaObjectError(error)) {
    toggleLocally();
    return;
  }
  throwIfError(error);
}

export async function deleteCalendarEventRow(
  client: SupabaseClient,
  userId: string,
  eventId: string,
  skipRemote = false
): Promise<void> {
  const deleteLocally = () => {
    const current = readLocalEvents(userId);
    writeLocalEvents(
      userId,
      current.filter((e) => e.id !== eventId)
    );
  };

  if (skipRemote) {
    deleteLocally();
    return;
  }

  const { error } = await client
    .from('calendar_events')
    .delete()
    .eq('id', eventId)
    .eq('user_id', userId);

  if (error && isMissingSchemaObjectError(error)) {
    deleteLocally();
    return;
  }
  throwIfError(error);
}

export async function deleteAllUserWorkspaceRows(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  const [eRes, hRes, jRes, fRes, prefRes, profRes] = await Promise.all([
    client.from('calendar_events').delete().eq('user_id', userId),
    client.from('habits').delete().eq('user_id', userId),
    client.from('journal_entries').delete().eq('user_id', userId),
    client.from('focus_sessions').delete().eq('user_id', userId),
    client.from('user_preferences').delete().eq('user_id', userId),
    client.from('profiles').delete().eq('id', userId),
  ]);

  if (eRes.error && !isMissingSchemaObjectError(eRes.error)) {
    throwIfError(eRes.error);
  }
  throwIfError(hRes.error);
  throwIfError(jRes.error);
  throwIfError(fRes.error);
  throwIfError(prefRes.error);
  throwIfError(profRes.error);

  try {
    window.localStorage.removeItem(`${EXTRA_PREF_CACHE_PREFIX}${userId}`);
    window.localStorage.removeItem(`${LOCAL_EVENTS_PREFIX}${userId}`);
  } catch {
    // Ignore storage cleanup restrictions
  }
}
