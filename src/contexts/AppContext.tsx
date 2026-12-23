import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { format } from 'date-fns';
import { getSupabaseClient } from '../lib/supabase';
import { createDemoSeedData } from '../services/demoSeed';
import {
  archiveHabitEntity,
  createHabitEntity,
  restoreHabitEntity,
  toggleCompletionRecord,
  updateHabitEntity,
} from '../services/habitService';
import { createOrUpdateJournalEntry, type JournalDraft } from '../services/journalService';
import { isTimeInQuietHours, showBrowserNotification } from '../services/pushService';
import {
  hashPin,
  verifyLocalBiometricUnlock,
  verifyPin,
} from '../services/securityService';
import { playAlarmSound } from '../services/soundService';
import {
  deleteAllUserWorkspaceRows,
  deleteHabitRow,
  deleteJournalEntryRow,
  fetchWorkspaceData,
  insertFocusSessionRow,
  insertHabitRow,
  saveProfileAndPreferences,
  setHabitArchivedRow,
  SupabaseAuthExpiredError,
  toggleHabitCompletionRow,
  updateHabitRow,
  upsertHabitReminderRow,
  upsertJournalEntryRow,
} from '../services/supabaseRepository';
import { createEmptyUserProfile } from '../services/workspaceDefaults';
import type {
  ActiveReminderAlert,
  FocusSessionRecord,
  Habit,
  HabitCompletion,
  HabitDraft,
  HabitReminder,
  JournalEntry,
  MoodType,
  ProfileLoadStatus,
  SecurityPreferences,
  ThemeId,
  ToastMessage,
  UserProfile,
  Weekday,
} from '../types';
import { getTodayKey, isHabitScheduledOnDate } from '../utils/date';
import { useAuth } from './AuthContext';

interface OnboardingCompletionPayload {
  preferredName: string;
  personalGoals: string[];
  focusCategories: UserProfile['focusCategories'];
  initialHabits: HabitDraft[];
  includeSampleHistory: boolean;
}

type CompanionBurst = 'waving' | 'happy-jump' | 'playful' | null;

interface AppContextValue {
  profile: UserProfile;
  habits: Habit[];
  completions: HabitCompletion[];
  journalEntries: JournalEntry[];
  focusSessions: FocusSessionRecord[];
  profileStatus: ProfileLoadStatus;
  loadedUserId: string | null;
  isWorkspaceLoading: boolean;
  workspaceError: string | null;
  retryWorkspaceLoad: () => void;
  toasts: ToastMessage[];
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  setTheme: (theme: ThemeId) => void;
  completeOnboarding: (payload: OnboardingCompletionPayload) => Promise<void>;
  createHabit: (draft: HabitDraft) => Promise<Habit>;
  editHabit: (id: string, draft: HabitDraft) => Promise<void>;
  updateHabitReminder: (id: string, reminder: HabitReminder | undefined) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  archiveHabit: (id: string) => Promise<void>;
  restoreHabit: (id: string) => Promise<void>;
  toggleHabitCompletion: (habitId: string, dateKey: string) => boolean;
  saveMoodForDate: (dateKey: string, mood: MoodType) => Promise<void>;
  saveJournalEntry: (draft: JournalDraft, editingId?: string) => Promise<JournalEntry | null>;
  deleteJournalEntry: (id: string) => Promise<void>;
  recordFocusSession: (session: Omit<FocusSessionRecord, 'id'>) => Promise<void>;
  resetDemoWorkspace: () => void;
  clearWorkspaceToEmpty: () => Promise<void>;
  companionBurst: CompanionBurst;
  triggerCompanionBurst: (kind: Exclude<CompanionBurst, null>) => void;
  activeReminderAlert: ActiveReminderAlert | null;
  snoozeActiveAlert: (minutes: 5 | 10 | 15) => void;
  dismissActiveAlert: () => void;
  completeFromReminder: () => void;
  triggerSampleReminder: (habitId?: string) => void;
  security: SecurityPreferences;
  isAppLocked: boolean;
  isJournalUnlocked: boolean;
  updateSecurityPreferences: (
    patch: Partial<Omit<SecurityPreferences, 'appPinHash' | 'journalPinHash'>>
  ) => void;
  setAppPin: (pin: string) => Promise<void>;
  removeAppPin: () => void;
  setJournalPin: (pin: string) => Promise<void>;
  removeJournalPin: () => void;
  lockAppNow: () => void;
  lockJournalNow: () => void;
  unlockAppWithPin: (pin: string) => Promise<boolean>;
  unlockAppWithBiometric: () => Promise<{ ok: boolean; message: string }>;
  unlockJournalWithPin: (pin: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_META_COLORS: Record<ThemeId, string> = {
  linen: '#F8F5EF',
  sage: '#F3F6F1',
  rose: '#F9F3F0',
};

const INITIAL_SECURITY: SecurityPreferences = {
  appPinHash: null,
  journalPinHash: null,
  autoLockMinutes: 5,
  lockOnBackground: true,
  biometricEnabled: false,
  biometricCredentialId: null,
};

export function AppProvider({ children }: { children: ReactNode }) {
  const { supabaseConfigured, authStatus, mode, user, isLoading: authLoading, exitSession } =
    useAuth();
  const [initialSeed] = useState(() =>
    supabaseConfigured ? null : createDemoSeedData()
  );

  const [profile, setProfile] = useState<UserProfile>(() =>
    initialSeed ? initialSeed.profile : createEmptyUserProfile()
  );
  const [habits, setHabits] = useState<Habit[]>(() =>
    initialSeed ? initialSeed.habits : []
  );
  const [completions, setCompletions] = useState<HabitCompletion[]>(() =>
    initialSeed ? initialSeed.completions : []
  );
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() =>
    initialSeed ? initialSeed.journalEntries : []
  );
  const [focusSessions, setFocusSessions] = useState<FocusSessionRecord[]>([]);
  const [profileStatus, setProfileStatus] = useState<ProfileLoadStatus>(() =>
    supabaseConfigured ? 'loading' : 'ready'
  );
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState<number>(0);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  const [companionBurst, setCompanionBurst] = useState<CompanionBurst>('waving');
  const burstTimerRef = useRef<number | null>(null);

  const [activeReminderAlert, setActiveReminderAlert] =
    useState<ActiveReminderAlert | null>(null);
  const firedMinuteKeysRef = useRef<Set<string>>(new Set());
  const snoozedRemindersRef = useRef<
    Array<{ habitId: string; habitTitle: string; scheduledTime: string; wakeAt: number }>
  >([]);

  const [security, setSecurity] = useState<SecurityPreferences>(INITIAL_SECURITY);
  const [isAppLocked, setIsAppLocked] = useState<boolean>(false);
  const [isJournalUnlocked, setIsJournalUnlocked] = useState<boolean>(true);
  const lastActivityRef = useRef<number>(Date.now());
  const wasHiddenRef = useRef<boolean>(false);
  const activeUserIdRef = useRef<string | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const retryWorkspaceLoad = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setWorkspaceError(null);
    setProfileStatus('loading');
    setLoadAttempt((n) => n + 1);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const clearInMemoryUserWorkspace = useCallback(() => {
    setProfile(createEmptyUserProfile());
    setHabits([]);
    setCompletions([]);
    setJournalEntries([]);
    setFocusSessions([]);
    setActiveReminderAlert(null);
    setSecurity(INITIAL_SECURITY);
    setIsAppLocked(false);
    setIsJournalUnlocked(true);
    firedMinuteKeysRef.current.clear();
    snoozedRemindersRef.current = [];
  }, []);

  const handleSupabaseFailure = useCallback(
    (err: unknown, fallbackMessage: string) => {
      if (err instanceof SupabaseAuthExpiredError) {
        clearInMemoryUserWorkspace();
        void exitSession(err.message);
        showToast({
          title: 'Session expired',
          description: err.message,
          variant: 'rose',
        });
        return;
      }
      const message = err instanceof Error ? err.message : fallbackMessage;
      showToast({
        title: 'Sync error',
        description: message,
        variant: 'rose',
      });
    },
    [clearInMemoryUserWorkspace, exitSession, showToast]
  );

  // Hydrate user data from Supabase & enforce strict isolation on logout / account switch
  const currentUserId = user?.id ?? null;

  useEffect(() => {
    if (!supabaseConfigured) {
      setProfileStatus('ready');
      return;
    }

    // Do not conclude unauthenticated or empty profile until initial session restoration settles
    if (authLoading || authStatus === 'loading') {
      setProfileStatus('loading');
      return;
    }

    const client = getSupabaseClient();
    if (!client || mode !== 'authenticated' || !user || !currentUserId) {
      activeUserIdRef.current = null;
      lastFetchedKeyRef.current = null;
      setLoadedUserId(null);
      clearInMemoryUserWorkspace();
      setWorkspaceError(null);
      setProfileStatus('idle');
      return;
    }

    const fetchKey = `${currentUserId}:${loadAttempt}`;
    if (lastFetchedKeyRef.current === fetchKey) {
      return;
    }

    if (activeUserIdRef.current !== currentUserId) {
      // Clear previous user's cached state synchronously before loading next user
      setLoadedUserId(null);
      clearInMemoryUserWorkspace();
    }

    activeUserIdRef.current = currentUserId;
    lastFetchedKeyRef.current = fetchKey;
    let active = true;
    setProfileStatus('loading');
    setWorkspaceError(null);

    void fetchWorkspaceData(client, user)
      .then((data) => {
        if (!active || activeUserIdRef.current !== currentUserId) return;
        setProfile(data.profile);
        setHabits(data.habits);
        setCompletions(data.completions);
        setJournalEntries(data.journalEntries);
        setFocusSessions(data.focusSessions);
        setLoadedUserId(currentUserId);
        setProfileStatus('ready');
      })
      .catch((err) => {
        if (!active || activeUserIdRef.current !== currentUserId) return;
        lastFetchedKeyRef.current = null;
        if (err instanceof SupabaseAuthExpiredError) {
          setLoadedUserId(null);
          clearInMemoryUserWorkspace();
          setProfileStatus('idle');
          void exitSession(err.message);
        } else {
          setWorkspaceError(
            err instanceof Error ? err.message : 'Unable to load your workspace.'
          );
          setProfileStatus('error');
        }
      });

    return () => {
      active = false;
    };
  }, [
    supabaseConfigured,
    authLoading,
    authStatus,
    mode,
    currentUserId,
    loadAttempt,
    clearInMemoryUserWorkspace,
    exitSession,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCompanionBurst((prev) => (prev === 'waving' ? null : prev));
    }, 2600);
    return () => window.clearTimeout(timer);
  }, []);

  const triggerCompanionBurst = useCallback((kind: Exclude<CompanionBurst, null>) => {
    if (burstTimerRef.current) {
      window.clearTimeout(burstTimerRef.current);
    }
    setCompanionBurst(kind);
    burstTimerRef.current = window.setTimeout(() => {
      setCompanionBurst(null);
    }, kind === 'happy-jump' ? 1800 : 2200);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', profile.theme);
    document.documentElement.setAttribute('data-dark', String(profile.darkMode));
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        profile.darkMode ? '#221D1A' : THEME_META_COLORS[profile.theme]
      );
    }
  }, [profile.theme, profile.darkMode]);

  useEffect(() => {
    const touchActivity = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('pointerdown', touchActivity, { passive: true });
    window.addEventListener('keydown', touchActivity, { passive: true });

    const intervalId = window.setInterval(() => {
      if (!security.appPinHash || security.autoLockMinutes === 0 || isAppLocked) return;
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= security.autoLockMinutes * 60_000) {
        setIsAppLocked(true);
        if (security.journalPinHash) setIsJournalUnlocked(false);
      }
    }, 5000);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        wasHiddenRef.current = true;
      } else if (
        document.visibilityState === 'visible' &&
        wasHiddenRef.current &&
        security.appPinHash &&
        security.lockOnBackground
      ) {
        wasHiddenRef.current = false;
        setIsAppLocked(true);
        if (security.journalPinHash) setIsJournalUnlocked(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerdown', touchActivity);
      window.removeEventListener('keydown', touchActivity);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    security.appPinHash,
    security.journalPinHash,
    security.autoLockMinutes,
    security.lockOnBackground,
    isAppLocked,
  ]);

  useEffect(() => {
    const checkReminders = () => {
      if (!profile.notifications.remindersEnabled || isAppLocked) return;

      const now = new Date();
      const todayKey = getTodayKey(now);
      const currentHHmm = format(now, 'HH:mm');
      const weekday = now.getDay() as Weekday;

      if (
        profile.notifications.quietHours.enabled &&
        isTimeInQuietHours(
          currentHHmm,
          profile.notifications.quietHours.start,
          profile.notifications.quietHours.end
        )
      ) {
        return;
      }

      const dueSnoozeIdx = snoozedRemindersRef.current.findIndex(
        (s) => Date.now() >= s.wakeAt
      );
      if (dueSnoozeIdx >= 0) {
        const snoozed = snoozedRemindersRef.current[dueSnoozeIdx]!;
        snoozedRemindersRef.current = snoozedRemindersRef.current.filter(
          (_, i) => i !== dueSnoozeIdx
        );
        const alreadyDone = completions.some(
          (c) => c.habitId === snoozed.habitId && c.date === todayKey
        );
        if (!alreadyDone) {
          playAlarmSound(profile.notifications.sound);
          showBrowserNotification(
            `${profile.companionName} reminder`,
            `Snoozed check-in: ${snoozed.habitTitle}`
          );
          setActiveReminderAlert({
            id: `rem-snooze-${Date.now()}`,
            habitId: snoozed.habitId,
            habitTitle: snoozed.habitTitle,
            scheduledTime: snoozed.scheduledTime,
            mode: profile.notifications.mode,
            firedAt: Date.now(),
          });
          return;
        }
      }

      for (const habit of habits) {
        if (habit.archived || !habit.reminder?.enabled) continue;
        if (!isHabitScheduledOnDate(habit, todayKey)) continue;
        const reminderDays =
          habit.reminder.weekdays.length > 0 ? habit.reminder.weekdays : habit.weekdays;
        if (!reminderDays.includes(weekday)) continue;
        if (habit.reminder.time !== currentHHmm) continue;

        const dedupeKey = `${habit.id}::${todayKey}::${currentHHmm}`;
        if (firedMinuteKeysRef.current.has(dedupeKey)) continue;

        const alreadyDone = completions.some(
          (c) => c.habitId === habit.id && c.date === todayKey
        );
        if (alreadyDone) continue;

        firedMinuteKeysRef.current.add(dedupeKey);
        playAlarmSound(profile.notifications.sound);
        showBrowserNotification(
          `${profile.companionName} gentle reminder`,
          `Time for "${habit.title}" (${habit.reminder.time})`
        );
        setActiveReminderAlert({
          id: `rem-${habit.id}-${Date.now()}`,
          habitId: habit.id,
          habitTitle: habit.title,
          scheduledTime: habit.reminder.time,
          mode: profile.notifications.mode,
          firedAt: Date.now(),
        });
        break;
      }
    };

    const interval = window.setInterval(checkReminders, 15_000);
    return () => window.clearInterval(interval);
  }, [habits, completions, profile.notifications, profile.companionName, isAppLocked]);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      let nextProfileSnapshot: UserProfile | null = null;
      setProfile((prev) => {
        nextProfileSnapshot = { ...prev, ...patch };
        return nextProfileSnapshot;
      });

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && nextProfileSnapshot) {
        void saveProfileAndPreferences(client, user.id, nextProfileSnapshot).catch((err) => {
          handleSupabaseFailure(err, 'Could not save preferences.');
        });
      }
    },
    [supabaseConfigured, user, handleSupabaseFailure]
  );

  const setTheme = useCallback(
    (theme: ThemeId) => {
      updateProfile({ theme });
    },
    [updateProfile]
  );

  const completeOnboarding = useCallback(
    async (payload: OnboardingCompletionPayload) => {
      const client = getSupabaseClient();

      if (supabaseConfigured && client && user) {
        const nextProfile: UserProfile = {
          ...profile,
          preferredName: payload.preferredName.trim() || 'Friend',
          personalGoals: payload.personalGoals,
          focusCategories: payload.focusCategories,
          onboardingCompleted: true,
        };
        await saveProfileAndPreferences(client, user.id, nextProfile);

        const created: Habit[] = [];
        for (const draft of payload.initialHabits) {
          const inserted = await insertHabitRow(client, user.id, draft);
          created.push(inserted);
        }

        setProfile(nextProfile);
        setHabits((prev) => [...created, ...prev]);
        setLoadedUserId(user.id);
        setProfileStatus('ready');
        return;
      }

      // Demo Mode path (only when Supabase is not configured)
      const freshSeed = createDemoSeedData();
      const createdHabits = payload.initialHabits.map((draft) => createHabitEntity(draft));

      if (payload.includeSampleHistory) {
        setHabits([...createdHabits, ...freshSeed.habits]);
        setCompletions(freshSeed.completions);
        setJournalEntries(freshSeed.journalEntries);
      } else {
        setHabits(createdHabits);
        setCompletions([]);
        setJournalEntries([]);
      }

      setProfile((prev) => ({
        ...prev,
        preferredName: payload.preferredName.trim() || 'Friend',
        personalGoals:
          payload.personalGoals.length > 0 ? payload.personalGoals : prev.personalGoals,
        focusCategories:
          payload.focusCategories.length > 0
            ? payload.focusCategories
            : prev.focusCategories,
        onboardingCompleted: true,
      }));
    },
    [supabaseConfigured, user, profile]
  );

  const createHabit = useCallback(
    async (draft: HabitDraft): Promise<Habit> => {
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          const saved = await insertHabitRow(client, user.id, draft);
          setHabits((prev) => [saved, ...prev]);
          showToast({
            title: 'Habit planted',
            description: `"${saved.title}" saved to your account.`,
            variant: 'sage',
          });
          return saved;
        } catch (err) {
          handleSupabaseFailure(err, 'Could not create habit.');
          throw err;
        }
      }

      const next = createHabitEntity(draft);
      setHabits((prev) => [next, ...prev]);
      showToast({
        title: 'Habit planted',
        description: `"${next.title}" added to your planner.`,
        variant: 'sage',
      });
      return next;
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const editHabit = useCallback(
    async (id: string, draft: HabitDraft) => {
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          const updated = await updateHabitRow(client, user.id, id, draft);
          setHabits((prev) => prev.map((h) => (h.id === id ? updated : h)));
          showToast({
            title: 'Habit updated',
            description: `Saved changes to "${updated.title}".`,
            variant: 'sage',
          });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not update habit.');
        }
        return;
      }

      setHabits((prev) =>
        prev.map((h) => (h.id === id ? updateHabitEntity(h, draft) : h))
      );
      showToast({
        title: 'Habit updated',
        description: `Saved changes to "${draft.title.trim()}".`,
        variant: 'sage',
      });
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const updateHabitReminder = useCallback(
    async (id: string, reminder: HabitReminder | undefined) => {
      const prevHabits = habits;
      setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, reminder } : h)));

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await upsertHabitReminderRow(client, user.id, id, reminder);
        } catch (err) {
          setHabits(prevHabits);
          handleSupabaseFailure(err, 'Could not update reminder.');
        }
      }
    },
    [habits, supabaseConfigured, user, handleSupabaseFailure]
  );

  const deleteHabit = useCallback(
    async (id: string) => {
      const target = habits.find((h) => h.id === id);
      const prevHabits = habits;
      const prevCompletions = completions;

      setHabits((prev) => prev.filter((h) => h.id !== id));
      setCompletions((prev) => prev.filter((c) => c.habitId !== id));

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await deleteHabitRow(client, user.id, id);
        } catch (err) {
          setHabits(prevHabits);
          setCompletions(prevCompletions);
          handleSupabaseFailure(err, 'Could not delete habit.');
          return;
        }
      }

      if (target) {
        showToast({
          title: 'Habit removed',
          description: `"${target.title}" deleted.`,
          variant: 'rose',
        });
      }
    },
    [habits, completions, supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const restoreHabit = useCallback(
    async (id: string) => {
      const target = habits.find((h) => h.id === id);
      const prevHabits = habits;
      setHabits((prev) => prev.map((h) => (h.id === id ? restoreHabitEntity(h) : h)));

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await setHabitArchivedRow(client, user.id, id, false);
        } catch (err) {
          setHabits(prevHabits);
          handleSupabaseFailure(err, 'Could not restore habit.');
          return;
        }
      }

      if (target) {
        showToast({
          title: 'Habit restored',
          description: `"${target.title}" is active again.`,
          variant: 'sage',
        });
      }
    },
    [habits, supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const archiveHabit = useCallback(
    async (id: string) => {
      const todayKey = getTodayKey();
      const target = habits.find((h) => h.id === id);
      const prevHabits = habits;
      setHabits((prev) =>
        prev.map((h) => (h.id === id ? archiveHabitEntity(h, todayKey) : h))
      );

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await setHabitArchivedRow(client, user.id, id, true, todayKey);
        } catch (err) {
          setHabits(prevHabits);
          handleSupabaseFailure(err, 'Could not archive habit.');
          return;
        }
      }

      if (target) {
        showToast({
          title: 'Habit archived',
          description: `"${target.title}" moved to archive; analytics preserved.`,
          variant: 'neutral',
          actionLabel: 'Undo',
          onAction: () => {
            void restoreHabit(id);
          },
        });
      }
    },
    [habits, supabaseConfigured, user, showToast, restoreHabit, handleSupabaseFailure]
  );

  const toggleHabitCompletion = useCallback(
    (habitId: string, dateKey: string): boolean => {
      const alreadyCompleted = completions.some(
        (c) => c.habitId === habitId && c.date === dateKey
      );
      const shouldComplete = !alreadyCompleted;
      const prevCompletions = completions;

      const { nextCompletions } = toggleCompletionRecord(completions, habitId, dateKey);
      setCompletions(nextCompletions);

      if (shouldComplete) {
        triggerCompanionBurst('happy-jump');
      }

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        void toggleHabitCompletionRow(
          client,
          user.id,
          habitId,
          dateKey,
          shouldComplete
        )
          .then((savedRecord) => {
            if (shouldComplete && savedRecord) {
              setCompletions((curr) =>
                curr.map((c) =>
                  c.habitId === habitId && c.date === dateKey ? savedRecord : c
                )
              );
            }
          })
          .catch((err) => {
            setCompletions(prevCompletions);
            handleSupabaseFailure(err, 'Could not save habit completion.');
          });
      }

      return shouldComplete;
    },
    [
      completions,
      supabaseConfigured,
      user,
      triggerCompanionBurst,
      handleSupabaseFailure,
    ]
  );

  const saveJournalEntry = useCallback(
    async (draft: JournalDraft, editingId?: string): Promise<JournalEntry | null> => {
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          const sameDate = !editingId
            ? journalEntries.find((e) => e.date === draft.date)
            : undefined;
          const targetEditId = editingId ?? sameDate?.id;
          const saved = await upsertJournalEntryRow(
            client,
            user.id,
            {
              ...draft,
              gratitude:
                draft.gratitude.length > 0
                  ? draft.gratitude
                  : sameDate?.gratitude ?? [],
            },
            targetEditId
          );

          setJournalEntries((prev) => {
            const exists = prev.some((e) => e.id === saved.id);
            const next = exists
              ? prev.map((e) => (e.id === saved.id ? saved : e))
              : [saved, ...prev];
            return next.sort((a, b) => b.date.localeCompare(a.date));
          });

          showToast({
            title: targetEditId ? 'Reflection updated' : 'Journal entry saved',
            variant: 'sage',
          });
          return saved;
        } catch (err) {
          handleSupabaseFailure(err, 'Could not save journal entry.');
          return null;
        }
      }

      let saved!: JournalEntry;
      setJournalEntries((prev) => {
        const result = createOrUpdateJournalEntry(prev, draft, editingId);
        saved = result.savedEntry;
        return result.nextEntries;
      });
      showToast({
        title: editingId ? 'Reflection updated' : 'Journal entry saved',
        description: 'Held safely in your in-memory demo journal.',
        variant: 'sage',
      });
      return saved;
    },
    [supabaseConfigured, user, journalEntries, showToast, handleSupabaseFailure]
  );

  const saveMoodForDate = useCallback(
    async (dateKey: string, mood: MoodType) => {
      const existing = journalEntries.find((e) => e.date === dateKey);
      await saveJournalEntry(
        {
          date: dateKey,
          mood,
          reflection: existing?.reflection ?? '',
          gratitude: existing?.gratitude ?? [],
        },
        existing?.id
      );
    },
    [journalEntries, saveJournalEntry]
  );

  const deleteJournalEntry = useCallback(
    async (id: string) => {
      const prevEntries = journalEntries;
      setJournalEntries((prev) => prev.filter((e) => e.id !== id));

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await deleteJournalEntryRow(client, user.id, id);
        } catch (err) {
          setJournalEntries(prevEntries);
          handleSupabaseFailure(err, 'Could not delete journal entry.');
          return;
        }
      }
      showToast({ title: 'Entry deleted', variant: 'rose' });
    },
    [journalEntries, supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const recordFocusSession = useCallback(
    async (sessionDraft: Omit<FocusSessionRecord, 'id'>) => {
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          const saved = await insertFocusSessionRow(client, user.id, sessionDraft);
          setFocusSessions((prev) => [saved, ...prev]);
        } catch (err) {
          handleSupabaseFailure(err, 'Could not save focus session.');
        }
        return;
      }

      const localRecord: FocusSessionRecord = {
        ...sessionDraft,
        id: `focus-${Date.now()}`,
      };
      setFocusSessions((prev) => [localRecord, ...prev]);
    },
    [supabaseConfigured, user, handleSupabaseFailure]
  );

  const resetDemoWorkspace = useCallback(() => {
    if (supabaseConfigured) return;
    const fresh = createDemoSeedData();
    setProfile(fresh.profile);
    setHabits(fresh.habits);
    setCompletions(fresh.completions);
    setJournalEntries(fresh.journalEntries);
    setFocusSessions([]);
    showToast({
      title: 'Demo workspace reset',
      description: 'Restored sample habits, streaks, and journal entries.',
      variant: 'sage',
    });
  }, [supabaseConfigured, showToast]);

  const clearWorkspaceToEmpty = useCallback(async () => {
    const client = getSupabaseClient();
    if (supabaseConfigured && client && user) {
      try {
        await deleteAllUserWorkspaceRows(client, user.id);
      } catch (err) {
        handleSupabaseFailure(err, 'Could not clear server workspace.');
        return;
      }
    }
    clearInMemoryUserWorkspace();
    showToast({
      title: 'Workspace cleared',
      variant: 'neutral',
    });
  }, [
    supabaseConfigured,
    user,
    clearInMemoryUserWorkspace,
    handleSupabaseFailure,
    showToast,
  ]);

  const snoozeActiveAlert = useCallback(
    (minutes: 5 | 10 | 15) => {
      if (!activeReminderAlert) return;
      snoozedRemindersRef.current.push({
        habitId: activeReminderAlert.habitId,
        habitTitle: activeReminderAlert.habitTitle,
        scheduledTime: activeReminderAlert.scheduledTime,
        wakeAt: Date.now() + minutes * 60_000,
      });
      const title = activeReminderAlert.habitTitle;
      setActiveReminderAlert(null);
      showToast({
        title: `Snoozed for ${minutes} min`,
        description: `${profile.companionName} will remind you about "${title}" shortly.`,
        variant: 'neutral',
      });
    },
    [activeReminderAlert, profile.companionName, showToast]
  );

  const dismissActiveAlert = useCallback(() => {
    setActiveReminderAlert(null);
  }, []);

  const completeFromReminder = useCallback(() => {
    if (!activeReminderAlert) return;
    const todayKey = getTodayKey();
    const alreadyDone = completions.some(
      (c) => c.habitId === activeReminderAlert.habitId && c.date === todayKey
    );
    if (!alreadyDone) {
      toggleHabitCompletion(activeReminderAlert.habitId, todayKey);
    }
    showToast({
      title: 'Completed from reminder',
      description: `"${activeReminderAlert.habitTitle}" checked off.`,
      variant: 'sage',
    });
    setActiveReminderAlert(null);
  }, [activeReminderAlert, completions, toggleHabitCompletion, showToast]);

  const triggerSampleReminder = useCallback(
    (habitId?: string) => {
      const target =
        habits.find((h) => h.id === habitId && !h.archived) ??
        habits.find((h) => !h.archived && h.reminder?.enabled) ??
        habits.find((h) => !h.archived);

      const title = target?.title ?? 'Morning Reflection & Tea';
      const time = target?.reminder?.time ?? format(new Date(), 'HH:mm');
      playAlarmSound(profile.notifications.sound);
      showBrowserNotification(`${profile.companionName} check-in`, title);
      setActiveReminderAlert({
        id: `rem-preview-${Date.now()}`,
        habitId: target?.id ?? 'preview',
        habitTitle: title,
        scheduledTime: time,
        mode: profile.notifications.mode,
        firedAt: Date.now(),
      });
    },
    [habits, profile.notifications.sound, profile.notifications.mode, profile.companionName]
  );

  const updateSecurityPreferences = useCallback(
    (patch: Partial<Omit<SecurityPreferences, 'appPinHash' | 'journalPinHash'>>) => {
      setSecurity((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const setAppPin = useCallback(async (pin: string) => {
    const hashed = await hashPin(pin);
    setSecurity((prev) => ({ ...prev, appPinHash: hashed }));
    setIsAppLocked(false);
  }, []);

  const removeAppPin = useCallback(() => {
    setSecurity((prev) => ({
      ...prev,
      appPinHash: null,
      biometricEnabled: false,
      biometricCredentialId: null,
    }));
    setIsAppLocked(false);
  }, []);

  const setJournalPin = useCallback(async (pin: string) => {
    const hashed = await hashPin(pin);
    setSecurity((prev) => ({ ...prev, journalPinHash: hashed }));
    setIsJournalUnlocked(true);
  }, []);

  const removeJournalPin = useCallback(() => {
    setSecurity((prev) => ({ ...prev, journalPinHash: null }));
    setIsJournalUnlocked(true);
  }, []);

  const lockAppNow = useCallback(() => {
    if (!security.appPinHash) return;
    setIsAppLocked(true);
    if (security.journalPinHash) {
      setIsJournalUnlocked(false);
    }
  }, [security.appPinHash, security.journalPinHash]);

  const lockJournalNow = useCallback(() => {
    if (!security.journalPinHash) return;
    setIsJournalUnlocked(false);
  }, [security.journalPinHash]);

  const unlockAppWithPin = useCallback(
    async (pin: string): Promise<boolean> => {
      if (!security.appPinHash) {
        setIsAppLocked(false);
        return true;
      }
      const valid = await verifyPin(pin, security.appPinHash);
      if (valid) {
        lastActivityRef.current = Date.now();
        setIsAppLocked(false);
      }
      return valid;
    },
    [security.appPinHash]
  );

  const unlockAppWithBiometric = useCallback(async () => {
    if (!security.biometricEnabled || !security.biometricCredentialId) {
      return { ok: false, message: 'Biometric unlock is not configured on this device.' };
    }
    const res = await verifyLocalBiometricUnlock(security.biometricCredentialId);
    if (res.ok) {
      lastActivityRef.current = Date.now();
      setIsAppLocked(false);
    }
    return res;
  }, [security.biometricEnabled, security.biometricCredentialId]);

  const unlockJournalWithPin = useCallback(
    async (pin: string): Promise<boolean> => {
      if (!security.journalPinHash) {
        setIsJournalUnlocked(true);
        return true;
      }
      const valid = await verifyPin(pin, security.journalPinHash);
      if (valid) {
        setIsJournalUnlocked(true);
      }
      return valid;
    },
    [security.journalPinHash]
  );

  const isWorkspaceLoading = profileStatus === 'loading';

  const value = useMemo<AppContextValue>(
    () => ({
      profile,
      habits,
      completions,
      journalEntries,
      focusSessions,
      profileStatus,
      loadedUserId,
      isWorkspaceLoading,
      workspaceError,
      retryWorkspaceLoad,
      toasts,
      sidebarCollapsed,
      setSidebarCollapsed,
      showToast,
      dismissToast,
      updateProfile,
      setTheme,
      completeOnboarding,
      createHabit,
      editHabit,
      updateHabitReminder,
      deleteHabit,
      archiveHabit,
      restoreHabit,
      toggleHabitCompletion,
      saveMoodForDate,
      saveJournalEntry,
      deleteJournalEntry,
      recordFocusSession,
      resetDemoWorkspace,
      clearWorkspaceToEmpty,
      companionBurst,
      triggerCompanionBurst,
      activeReminderAlert,
      snoozeActiveAlert,
      dismissActiveAlert,
      completeFromReminder,
      triggerSampleReminder,
      security,
      isAppLocked,
      isJournalUnlocked,
      updateSecurityPreferences,
      setAppPin,
      removeAppPin,
      setJournalPin,
      removeJournalPin,
      lockAppNow,
      lockJournalNow,
      unlockAppWithPin,
      unlockAppWithBiometric,
      unlockJournalWithPin,
    }),
    [
      profile,
      habits,
      completions,
      journalEntries,
      focusSessions,
      profileStatus,
      loadedUserId,
      isWorkspaceLoading,
      workspaceError,
      retryWorkspaceLoad,
      toasts,
      sidebarCollapsed,
      showToast,
      dismissToast,
      updateProfile,
      setTheme,
      completeOnboarding,
      createHabit,
      editHabit,
      updateHabitReminder,
      deleteHabit,
      archiveHabit,
      restoreHabit,
      toggleHabitCompletion,
      saveMoodForDate,
      saveJournalEntry,
      deleteJournalEntry,
      recordFocusSession,
      resetDemoWorkspace,
      clearWorkspaceToEmpty,
      companionBurst,
      triggerCompanionBurst,
      activeReminderAlert,
      snoozeActiveAlert,
      dismissActiveAlert,
      completeFromReminder,
      triggerSampleReminder,
      security,
      isAppLocked,
      isJournalUnlocked,
      updateSecurityPreferences,
      setAppPin,
      removeAppPin,
      setJournalPin,
      removeJournalPin,
      lockAppNow,
      lockJournalNow,
      unlockAppWithPin,
      unlockAppWithBiometric,
      unlockJournalWithPin,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
