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
import { evaluateAchievementProgress } from '../services/achievementsCatalog';
import { createDemoSeedData } from '../services/demoSeed';
import {
  archiveHabitEntity,
  createHabitEntity,
  restoreHabitEntity,
  toggleCompletionRecord,
  updateHabitEntity,
} from '../services/habitService';
import {
  awardCoinsRpc,
  awardXpRpc,
  deleteAllJourneyAndRoomRows,
  deleteGoalRow,
  fetchJourneyAndRoomData,
  insertGameScoreRow,
  purchaseShopItemRpc,
  revokeCoinsRpc,
  revokeXpRpc,
  saveCompanionRoomVisualsRow,
  syncCompanionUnlocksRpc,
  toggleEquipInventoryItemRpc,
  toggleGoalMilestoneRow,
  updateGoalProgressAndStatusRow,
  upsertGoalWithMilestonesRow,
  writeLocalExtensionCache,
} from '../services/journeyRepository';
import { createOrUpdateJournalEntry, type JournalDraft } from '../services/journalService';
import {
  applyCoinLedgerReward,
  applyXpLedgerEvent,
  createEmptyWallet,
  mapCategoryToSkillDomain,
  purchaseShopItemLocal,
  recomputeXpTotalsFromLedger,
  revokeCoinLedgerReward,
  revokeXpLedgerEvent,
} from '../services/progressionEngine';
import { isTimeInQuietHours, showBrowserNotification } from '../services/pushService';
import { createDefaultCompanionProgression } from '../services/roomCatalog';
import {
  createStarterInventoryItems,
  DEFAULT_SHOP_CATALOG,
  normalizeOutfitId,
} from '../services/shopCatalog';
import {
  clearLocalSecurityPreferences,
  DEFAULT_SECURITY_PREFERENCES,
  hashPin,
  loadLocalSecurityPreferences,
  saveLocalSecurityPreferences,
  verifyLocalBiometricUnlock,
  verifyPin,
} from '../services/securityService';
import { playAlarmSound } from '../services/soundService';
import {
  deleteAllUserWorkspaceRows,
  deleteCalendarEventRow,
  deleteHabitRow,
  deleteJournalEntryRow,
  fetchWorkspaceData,
  insertFocusSessionRow,
  insertHabitRow,
  saveProfileAndPreferences,
  setHabitArchivedRow,
  SupabaseAuthExpiredError,
  toggleCalendarEventRow,
  toggleHabitCompletionRow,
  updateHabitRow,
  upsertCalendarEventRow,
  upsertHabitReminderRow,
  upsertJournalEntryRow,
} from '../services/supabaseRepository';
import {
  loadLocalCustomWallpaper,
  saveLocalCustomWallpaper,
} from '../services/wallpaperCatalog';
import {
  findDuplicateActiveHabit,
  normalizeHabitTitle,
} from '../utils/scheduling';
import { createEmptyUserProfile } from '../services/workspaceDefaults';
import type {
  ActiveReminderAlert,
  CalendarEvent,
  CalendarEventDraft,
  CharacterAppearance,
  CoinTransaction,
  CompanionOutfitId,
  CompanionProgression,
  CompanionSettings,
  CompanionState,
  FocusSessionRecord,
  GameScoreRecord,
  Goal,
  GoalDraft,
  GoalProgressLogEntry,
  GoalStatus,
  Habit,
  HabitCompletion,
  HabitDraft,
  HabitReminder,
  JournalEntry,
  MoodType,
  PlacedRoomItem,
  ProfileLoadStatus,
  RoomConfiguration,
  RoomLightingMode,
  SecurityPreferences,
  ShopCatalogItem,
  SkillDomain,
  ThemeId,
  ToastMessage,
  UserInventoryItem,
  UserProfile,
  UserWallet,
  VirtualPetPreferences,
  WallpaperPreferences,
  Weekday,
  XpEvent,
  XpSourceType,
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

export interface ActiveBreakState {
  active: boolean;
  endAtMs: number;
  totalMs: number;
  phase: 'short-break' | 'long-break';
  habitId?: string;
  taskTitle?: string;
}

type CompanionBurst = 'waving' | 'happy-jump' | 'playful' | 'celebrating' | null;

interface AppContextValue {
  profile: UserProfile;
  habits: Habit[];
  completions: HabitCompletion[];
  journalEntries: JournalEntry[];
  focusSessions: FocusSessionRecord[];
  calendarEvents: CalendarEvent[];
  goals: Goal[];
  xpEvents: XpEvent[];
  companionProgression: CompanionProgression;
  gameScores: GameScoreRecord[];
  wallet: UserWallet;
  coinTransactions: CoinTransaction[];
  inventory: UserInventoryItem[];
  shopCatalog: ShopCatalogItem[];
  activeBreak: ActiveBreakState | null;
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
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  updateWallpaper: (nextWallpaper: WallpaperPreferences) => Promise<void>;
  updateCompanionSettings: (patch: Partial<CompanionSettings>) => Promise<void>;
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
  createCalendarEvent: (draft: CalendarEventDraft) => Promise<CalendarEvent | null>;
  editCalendarEvent: (id: string, draft: CalendarEventDraft) => Promise<void>;
  toggleCalendarEvent: (id: string) => Promise<void>;
  deleteCalendarEvent: (id: string) => Promise<void>;
  createGoal: (draft: GoalDraft) => Promise<Goal | null>;
  editGoal: (id: string, draft: GoalDraft) => Promise<void>;
  logGoalProgress: (id: string, delta: number, note?: string) => Promise<void>;
  setGoalStatus: (id: string, status: GoalStatus) => Promise<void>;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  saveRoomLayout: (layout: PlacedRoomItem[]) => Promise<void>;
  saveRoomConfiguration: (config: RoomConfiguration) => Promise<void>;
  setRoomLighting: (lighting: RoomLightingMode) => Promise<void>;
  setCompanionOutfit: (outfitId: CompanionOutfitId) => Promise<void>;
  saveCharacterAppearance: (appearance: CharacterAppearance) => Promise<void>;
  setCompanionActivity: (activity: CompanionState) => Promise<void>;
  updateVirtualPet: (patch: Partial<VirtualPetPreferences>) => Promise<void>;
  purchaseShopItem: (
    itemId: string
  ) => Promise<{ ok: boolean; errorCode?: string; message?: string }>;
  toggleInventoryEquip: (itemId: string, equipped: boolean) => Promise<void>;
  recordBreakGameScore: (score: Omit<GameScoreRecord, 'id'>) => Promise<void>;
  startPomodoroBreak: (
    minutes: number,
    phase: 'short-break' | 'long-break',
    habitId?: string,
    taskTitle?: string
  ) => void;
  extendPomodoroBreak: (extraMinutes: number) => void;
  clearPomodoroBreak: () => void;
  resetDemoWorkspace: () => void;
  clearWorkspaceToEmpty: () => Promise<boolean>;
  companionBurst: CompanionBurst;
  triggerCompanionBurst: (kind: Exclude<CompanionBurst, null>) => void;
  activeReminderAlert: ActiveReminderAlert | null;
  snoozeActiveAlert: (minutes: 5 | 10 | 15) => void;
  rescheduleActiveAlert: (newTimeHHmm: string) => Promise<void>;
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
  violet: '#762BEE',
  indigo: '#6924DB',
  sunset: '#FF686B',
  linen: '#762BEE',
  sage: '#6924DB',
  rose: '#FF686B',
};

export function AppProvider({ children }: { children: ReactNode }) {
  const { supabaseConfigured, authStatus, mode, user, isLoading: authLoading, exitSession } =
    useAuth();
  const [initialSeed] = useState(() =>
    supabaseConfigured ? null : createDemoSeedData()
  );

  const securityScopeKey = useMemo(() => {
    if (supabaseConfigured && user?.id) return user.id;
    return 'demo-local';
  }, [supabaseConfigured, user?.id]);

  const initialSecurityState = useMemo(() => {
    if (supabaseConfigured) return { ...DEFAULT_SECURITY_PREFERENCES };
    return loadLocalSecurityPreferences('demo-local');
  }, [supabaseConfigured]);

  const [profile, setProfile] = useState<UserProfile>(() => {
    const base = initialSeed ? initialSeed.profile : createEmptyUserProfile();
    if (!supabaseConfigured) {
      const localCustom = loadLocalCustomWallpaper('demo-local');
      if (localCustom.url) {
        return {
          ...base,
          wallpaper: {
            ...base.wallpaper,
            customWallpaperUrl: localCustom.url,
            customWallpaperName: localCustom.name,
          },
        };
      }
    }
    return base;
  });

  const profileRef = useRef<UserProfile>(profile);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const [habits, setHabits] = useState<Habit[]>(() =>
    initialSeed ? initialSeed.habits : []
  );
  const habitsRef = useRef<Habit[]>(habits);
  useEffect(() => {
    habitsRef.current = habits;
  }, [habits]);
  const onboardingInFlightRef = useRef<boolean>(false);
  const creatingHabitKeysRef = useRef<Set<string>>(new Set());
  const [completions, setCompletions] = useState<HabitCompletion[]>(() =>
    initialSeed ? initialSeed.completions : []
  );
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() =>
    initialSeed ? initialSeed.journalEntries : []
  );
  const [focusSessions, setFocusSessions] = useState<FocusSessionRecord[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() =>
    initialSeed ? initialSeed.calendarEvents : []
  );
  const [goals, setGoals] = useState<Goal[]>(() =>
    initialSeed ? initialSeed.goals : []
  );
  const [xpEvents, setXpEvents] = useState<XpEvent[]>(() =>
    initialSeed ? initialSeed.xpEvents : []
  );
  const [companionProgression, setCompanionProgression] = useState<CompanionProgression>(() =>
    initialSeed ? initialSeed.companionProgression : createDefaultCompanionProgression()
  );
  const [gameScores, setGameScores] = useState<GameScoreRecord[]>(() =>
    initialSeed ? initialSeed.gameScores : []
  );
  const [wallet, setWallet] = useState<UserWallet>(() =>
    initialSeed ? initialSeed.wallet : createEmptyWallet()
  );
  const walletRef = useRef<UserWallet>(wallet);
  useEffect(() => {
    walletRef.current = wallet;
  }, [wallet]);

  const [coinTransactions, setCoinTransactions] = useState<CoinTransaction[]>(() =>
    initialSeed ? initialSeed.coinTransactions : []
  );
  const coinTransactionsRef = useRef<CoinTransaction[]>(coinTransactions);
  useEffect(() => {
    coinTransactionsRef.current = coinTransactions;
  }, [coinTransactions]);

  const [inventory, setInventory] = useState<UserInventoryItem[]>(() =>
    initialSeed ? initialSeed.inventory : createStarterInventoryItems()
  );
  const inventoryRef = useRef<UserInventoryItem[]>(inventory);
  useEffect(() => {
    inventoryRef.current = inventory;
  }, [inventory]);

  const [shopCatalog, setShopCatalog] = useState<ShopCatalogItem[]>(() =>
    initialSeed ? initialSeed.shopCatalog : DEFAULT_SHOP_CATALOG
  );
  const [activeBreak, setActiveBreak] = useState<ActiveBreakState | null>(null);

  const [profileStatus, setProfileStatus] = useState<ProfileLoadStatus>(() =>
    supabaseConfigured ? 'loading' : 'ready'
  );
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState<number>(0);
  const extensionTablesAvailableRef = useRef<boolean>(false);
  const economyTablesAvailableRef = useRef<boolean>(false);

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

  const [security, setSecurity] = useState<SecurityPreferences>(initialSecurityState);
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() =>
    Boolean(initialSecurityState.appPinHash)
  );
  const [isJournalUnlocked, setIsJournalUnlocked] = useState<boolean>(
    () => !Boolean(initialSecurityState.journalPinHash)
  );
  const lastActivityRef = useRef<number>(Date.now());
  const wasHiddenRef = useRef<boolean>(false);
  const activeUserIdRef = useRef<string | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const updateAndPersistSecurity = useCallback(
    (updater: (prev: SecurityPreferences) => SecurityPreferences) => {
      setSecurity((prev) => {
        const next = updater(prev);
        saveLocalSecurityPreferences(securityScopeKey, next);
        return next;
      });
    },
    [securityScopeKey]
  );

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
    const empty = createEmptyUserProfile();
    profileRef.current = empty;
    setProfile(empty);
    setHabits([]);
    setCompletions([]);
    setJournalEntries([]);
    setFocusSessions([]);
    setCalendarEvents([]);
    setGoals([]);
    setXpEvents([]);
    setCompanionProgression(createDefaultCompanionProgression());
    setGameScores([]);
    const emptyW = createEmptyWallet();
    walletRef.current = emptyW;
    setWallet(emptyW);
    coinTransactionsRef.current = [];
    setCoinTransactions([]);
    const starterInv = createStarterInventoryItems();
    inventoryRef.current = starterInv;
    setInventory(starterInv);
    setShopCatalog(DEFAULT_SHOP_CATALOG);
    setActiveBreak(null);
    setActiveReminderAlert(null);
    setSecurity({ ...DEFAULT_SECURITY_PREFERENCES });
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
        title: 'Sync issue',
        description: message,
        variant: 'rose',
      });
    },
    [clearInMemoryUserWorkspace, exitSession, showToast]
  );

  const currentUserId = user?.id ?? null;

  useEffect(() => {
    if (!supabaseConfigured) {
      setProfileStatus('ready');
      return;
    }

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
      setLoadedUserId(null);
      clearInMemoryUserWorkspace();
    }

    activeUserIdRef.current = currentUserId;
    lastFetchedKeyRef.current = fetchKey;
    let active = true;
    setProfileStatus('loading');
    setWorkspaceError(null);

    void Promise.all([
      fetchWorkspaceData(client, user),
      fetchJourneyAndRoomData(client, currentUserId),
    ])
      .then(([data, extData]) => {
        if (!active || activeUserIdRef.current !== currentUserId) return;

        const localCustom = loadLocalCustomWallpaper(currentUserId);
        const hydratedProfile: UserProfile = localCustom.url
          ? {
              ...data.profile,
              wallpaper: {
                ...data.profile.wallpaper,
                customWallpaperUrl: localCustom.url,
                customWallpaperName:
                  localCustom.name ?? data.profile.wallpaper.customWallpaperName,
              },
            }
          : data.profile;

        const storedSecurity = loadLocalSecurityPreferences(currentUserId);
        extensionTablesAvailableRef.current = extData.tablesAvailable;
        economyTablesAvailableRef.current = extData.economyTablesAvailable;

        profileRef.current = hydratedProfile;
        setProfile(hydratedProfile);
        setHabits(data.habits);
        setCompletions(data.completions);
        setJournalEntries(data.journalEntries);
        setFocusSessions(data.focusSessions);
        setCalendarEvents(data.calendarEvents);
        setGoals(extData.goals);
        setXpEvents(extData.xpEvents);
        setCompanionProgression(extData.companionProgression);
        setGameScores(extData.gameScores);
        walletRef.current = extData.wallet;
        setWallet(extData.wallet);
        coinTransactionsRef.current = extData.coinTransactions;
        setCoinTransactions(extData.coinTransactions);
        inventoryRef.current = extData.inventory;
        setInventory(extData.inventory);
        setShopCatalog(extData.shopCatalog);
        setSecurity(storedSecurity);
        setIsAppLocked(Boolean(storedSecurity.appPinHash));
        setIsJournalUnlocked(!Boolean(storedSecurity.journalPinHash));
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

  // Persist local extension & economy fallback cache cleanly when authenticated before SQL migrations are applied
  useEffect(() => {
    if (!supabaseConfigured || !currentUserId || profileStatus !== 'ready') return;
    if (!extensionTablesAvailableRef.current || !economyTablesAvailableRef.current) {
      writeLocalExtensionCache(currentUserId, {
        goals,
        xpEvents,
        companionProgression,
        gameScores,
        wallet,
        coinTransactions,
        inventory,
      });
    }
  }, [
    supabaseConfigured,
    currentUserId,
    profileStatus,
    goals,
    xpEvents,
    companionProgression,
    gameScores,
    wallet,
    coinTransactions,
    inventory,
  ]);

  // Re-evaluate achievement unlocks cleanly whenever real activity counts or level changes
  useEffect(() => {
    if (profileStatus !== 'ready') return;
    const result = evaluateAchievementProgress(
      { habits, completions, focusSessions, journalEntries, goals },
      companionProgression.level,
      companionProgression.unlockedAchievementKeys,
      companionProgression.unlockedItemIds
    );

    const sameKeys =
      result.nextUnlockedKeys.length ===
        companionProgression.unlockedAchievementKeys.length &&
      result.nextUnlockedKeys.every((k) =>
        companionProgression.unlockedAchievementKeys.includes(k)
      );
    const sameItems =
      result.nextUnlockedItems.length ===
        companionProgression.unlockedItemIds.length &&
      result.nextUnlockedItems.every((id) =>
        companionProgression.unlockedItemIds.includes(id)
      );

    if (sameKeys && sameItems) return;

    setCompanionProgression((prev) => ({
      ...prev,
      unlockedAchievementKeys: result.nextUnlockedKeys,
      unlockedItemIds: result.nextUnlockedItems,
    }));

    if (result.newlyUnlockedTitles.length > 0) {
      showToast({
        title: 'Room reward unlocked!',
        description: result.newlyUnlockedTitles[0],
        variant: 'sage',
      });
    }

    const client = getSupabaseClient();
    if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
      void syncCompanionUnlocksRpc(
        client,
        result.nextUnlockedItems,
        result.nextUnlockedKeys,
        companionProgression.skillXp
      );
    }
  }, [
    profileStatus,
    habits,
    completions,
    focusSessions,
    journalEntries,
    goals,
    companionProgression.level,
    companionProgression.unlockedAchievementKeys,
    companionProgression.unlockedItemIds,
    companionProgression.skillXp,
    supabaseConfigured,
    user,
    showToast,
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
    }, kind === 'happy-jump' || kind === 'celebrating' ? 2000 : 2300);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', profile.theme);
    document.documentElement.setAttribute('data-dark', String(profile.darkMode));
    document.documentElement.setAttribute(
      'data-low-power',
      String(Boolean(profile.wallpaper.lowPowerMode))
    );
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        profile.darkMode ? '#160D30' : THEME_META_COLORS[profile.theme] ?? '#762BEE'
      );
    }
  }, [profile.theme, profile.darkMode, profile.wallpaper.lowPowerMode]);

  useEffect(() => {
    const touchActivity = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('pointerdown', touchActivity, { passive: true });
    window.addEventListener('keydown', touchActivity, { passive: true });

    const intervalId = window.setInterval(() => {
      const hasAnyLock = Boolean(security.appPinHash || security.journalPinHash);
      if (!hasAnyLock || security.autoLockMinutes === 0) return;
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= security.autoLockMinutes * 60_000) {
        if (security.appPinHash && !isAppLocked) setIsAppLocked(true);
        if (security.journalPinHash && isJournalUnlocked) setIsJournalUnlocked(false);
      }
    }, 5000);

    const handleVisibility = () => {
      const hidden = document.visibilityState === 'hidden';
      document.documentElement.setAttribute('data-tab-hidden', String(hidden));

      if (hidden) {
        wasHiddenRef.current = true;
      } else if (wasHiddenRef.current && security.lockOnBackground) {
        wasHiddenRef.current = false;
        if (security.appPinHash) setIsAppLocked(true);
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
    isJournalUnlocked,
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
        if (!habit.reminder.weekdays.includes(weekday)) continue;
        if (habit.reminder.time !== currentHHmm) continue;

        const alreadyDone = completions.some(
          (c) => c.habitId === habit.id && c.date === todayKey
        );
        if (alreadyDone) continue;

        const key = `${habit.id}-${todayKey}-${currentHHmm}`;
        if (firedMinuteKeysRef.current.has(key)) continue;

        firedMinuteKeysRef.current.add(key);
        playAlarmSound(profile.notifications.sound);
        showBrowserNotification(`${profile.companionName} reminder`, habit.title);
        setActiveReminderAlert({
          id: `rem-${habit.id}-${Date.now()}`,
          habitId: habit.id,
          habitTitle: habit.title,
          scheduledTime: habit.reminder.time,
          mode: profile.notifications.mode,
          firedAt: Date.now(),
          category: habit.category,
        });
        break;
      }
    };

    const interval = window.setInterval(checkReminders, 15_000);
    return () => window.clearInterval(interval);
  }, [habits, completions, profile.notifications, profile.companionName, isAppLocked]);

  // Idempotent XP Award & Undo Revoke Helpers
  const applyLocalAndServerXp = useCallback(
    async (sourceType: XpSourceType, sourceKey: string, skillDomain: SkillDomain) => {
      let didAward = false;
      let delta = 0;

      setXpEvents((prev) => {
        const res = applyXpLedgerEvent(prev, sourceType, sourceKey, skillDomain);
        didAward = res.awardedNow;
        delta = res.xpDelta;
        if (res.awardedNow) {
          const totals = recomputeXpTotalsFromLedger(res.nextEvents);
          setCompanionProgression((cp) => ({
            ...cp,
            totalXp: totals.totalXp,
            level: totals.level,
            skillXp: totals.skillXp,
          }));
        }
        return res.nextEvents;
      });

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        const rpcRes = await awardXpRpc(client, sourceType, sourceKey, skillDomain);
        if (rpcRes) {
          setCompanionProgression((cp) => ({
            ...cp,
            totalXp: rpcRes.totalXp,
            level: rpcRes.level,
          }));
        }
      }

      if (didAward && delta > 0) {
        triggerCompanionBurst('celebrating');
      }

      // Mirror Bloom Coin rewards strictly separately from XP (never derived from totalXp)
      const coinRes = applyCoinLedgerReward(
        walletRef.current,
        coinTransactionsRef.current,
        sourceType,
        sourceKey,
        `${sourceType.replace('_', ' ')}`
      );
      if (coinRes.awardedNow || coinRes.nextTransactions !== coinTransactionsRef.current) {
        walletRef.current = coinRes.nextWallet;
        coinTransactionsRef.current = coinRes.nextTransactions;
        setWallet(coinRes.nextWallet);
        setCoinTransactions(coinRes.nextTransactions);
      }

      if (supabaseConfigured && client && user && economyTablesAvailableRef.current) {
        try {
          const cRpc = await awardCoinsRpc(client, sourceType, sourceKey, sourceType);
          if (cRpc) {
            setWallet((prev) => {
              const next = {
                ...prev,
                coinBalance: cRpc.coinBalance,
                lifetimeEarned: cRpc.lifetimeEarned,
                updatedAt: new Date().toISOString(),
              };
              walletRef.current = next;
              return next;
            });
          }
        } catch {
          // Keep UI resilient if coin activity verification lags briefly
        }
      }
    },
    [supabaseConfigured, user, triggerCompanionBurst]
  );

  const revokeLocalAndServerXp = useCallback(
    async (sourceType: XpSourceType, sourceKey: string) => {
      setXpEvents((prev) => {
        const res = revokeXpLedgerEvent(prev, sourceType, sourceKey);
        if (res.revokedNow) {
          const totals = recomputeXpTotalsFromLedger(res.nextEvents);
          setCompanionProgression((cp) => ({
            ...cp,
            totalXp: totals.totalXp,
            level: totals.level,
            skillXp: totals.skillXp,
          }));
        }
        return res.nextEvents;
      });

      const coinRevoke = revokeCoinLedgerReward(
        walletRef.current,
        coinTransactionsRef.current,
        sourceType,
        sourceKey
      );
      if (coinRevoke.revokedNow) {
        walletRef.current = coinRevoke.nextWallet;
        coinTransactionsRef.current = coinRevoke.nextTransactions;
        setWallet(coinRevoke.nextWallet);
        setCoinTransactions(coinRevoke.nextTransactions);
      }

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        const rpcRes = await revokeXpRpc(client, sourceType, sourceKey);
        if (rpcRes) {
          setCompanionProgression((cp) => ({
            ...cp,
            totalXp: rpcRes.totalXp,
            level: rpcRes.level,
          }));
        }
      }

      if (supabaseConfigured && client && user && economyTablesAvailableRef.current) {
        try {
          const cRpc = await revokeCoinsRpc(client, sourceType, sourceKey);
          if (cRpc) {
            setWallet((prev) => {
              const next = {
                ...prev,
                coinBalance: cRpc.coinBalance,
                lifetimeEarned: cRpc.lifetimeEarned,
                updatedAt: new Date().toISOString(),
              };
              walletRef.current = next;
              return next;
            });
          }
        } catch {
          // Non-fatal fallback
        }
      }
    },
    [supabaseConfigured, user]
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const prev = profileRef.current;
      const next: UserProfile = { ...prev, ...patch };
      profileRef.current = next;
      setProfile(next);

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await saveProfileAndPreferences(client, user.id, next);
        } catch (err) {
          profileRef.current = prev;
          setProfile(prev);
          handleSupabaseFailure(err, 'Could not save preferences.');
        }
      }
    },
    [supabaseConfigured, user, handleSupabaseFailure]
  );

  const updateWallpaper = useCallback(
    async (nextWallpaper: WallpaperPreferences) => {
      const scope = supabaseConfigured && user?.id ? user.id : 'demo-local';
      saveLocalCustomWallpaper(
        scope,
        nextWallpaper.customWallpaperName,
        nextWallpaper.customWallpaperUrl
      );
      await updateProfile({ wallpaper: nextWallpaper });
    },
    [supabaseConfigured, user?.id, updateProfile]
  );

  const updateCompanionSettings = useCallback(
    async (patch: Partial<CompanionSettings>) => {
      await updateProfile({
        companion: {
          ...profileRef.current.companion,
          ...patch,
        },
      });
    },
    [updateProfile]
  );

  const setTheme = useCallback(
    (theme: ThemeId) => {
      void updateProfile({ theme });
    },
    [updateProfile]
  );

  const completeOnboarding = useCallback(
    async (payload: OnboardingCompletionPayload) => {
      if (onboardingInFlightRef.current) return;
      onboardingInFlightRef.current = true;

      try {
        const client = getSupabaseClient();
        const existingTitles = new Set(
          habitsRef.current
            .filter((h) => !h.archived)
            .map((h) => normalizeHabitTitle(h.title))
        );
        const batchSeen = new Set<string>();
        const draftsToCreate = payload.initialHabits.filter((draft) => {
          const normalized = normalizeHabitTitle(draft.title);
          if (!normalized || existingTitles.has(normalized) || batchSeen.has(normalized)) {
            return false;
          }
          batchSeen.add(normalized);
          return true;
        });

        if (supabaseConfigured && client && user) {
          const nextProfile: UserProfile = {
            ...profileRef.current,
            preferredName: payload.preferredName.trim() || 'Friend',
            personalGoals: payload.personalGoals,
            focusCategories: payload.focusCategories,
            onboardingCompleted: true,
          };
          await saveProfileAndPreferences(client, user.id, nextProfile);

          const created: Habit[] = [];
          for (const draft of draftsToCreate) {
            const inserted = await insertHabitRow(client, user.id, draft);
            created.push(inserted);
          }

          profileRef.current = nextProfile;
          setProfile(nextProfile);
          setHabits((prev) => {
            const merged = [...created, ...prev];
            const byId = new Map<string, Habit>();
            for (const h of merged) byId.set(h.id, h);
            return Array.from(byId.values());
          });
          setLoadedUserId(user.id);
          setProfileStatus('ready');
          return;
        }

        const freshSeed = createDemoSeedData();
        const createdHabits = draftsToCreate.map((draft) => createHabitEntity(draft));

        if (payload.includeSampleHistory) {
          setHabits([...createdHabits, ...freshSeed.habits]);
          setCompletions(freshSeed.completions);
          setJournalEntries(freshSeed.journalEntries);
          setCalendarEvents(freshSeed.calendarEvents);
          setGoals(freshSeed.goals);
          setXpEvents(freshSeed.xpEvents);
          setCompanionProgression(freshSeed.companionProgression);
          walletRef.current = freshSeed.wallet;
          setWallet(freshSeed.wallet);
          coinTransactionsRef.current = freshSeed.coinTransactions;
          setCoinTransactions(freshSeed.coinTransactions);
          inventoryRef.current = freshSeed.inventory;
          setInventory(freshSeed.inventory);
        } else {
          setHabits(createdHabits);
          setCompletions([]);
          setJournalEntries([]);
          setCalendarEvents([]);
          setGoals([]);
          setXpEvents([]);
          setCompanionProgression(createDefaultCompanionProgression());
          const cleanWallet = createEmptyWallet();
          walletRef.current = cleanWallet;
          setWallet(cleanWallet);
          coinTransactionsRef.current = [];
          setCoinTransactions([]);
          const cleanInv = createStarterInventoryItems();
          inventoryRef.current = cleanInv;
          setInventory(cleanInv);
        }

        const nextDemoProfile: UserProfile = {
          ...profileRef.current,
          preferredName: payload.preferredName.trim() || 'Friend',
          personalGoals:
            payload.personalGoals.length > 0
              ? payload.personalGoals
              : profileRef.current.personalGoals,
          focusCategories:
            payload.focusCategories.length > 0
              ? payload.focusCategories
              : profileRef.current.focusCategories,
          onboardingCompleted: true,
        };
        profileRef.current = nextDemoProfile;
        setProfile(nextDemoProfile);
      } finally {
        onboardingInFlightRef.current = false;
      }
    },
    [supabaseConfigured, user]
  );

  const createHabit = useCallback(
    async (draft: HabitDraft): Promise<Habit> => {
      const normalizedKey = normalizeHabitTitle(draft.title);
      const duplicate = findDuplicateActiveHabit(habitsRef.current, draft.title);
      if (duplicate) {
        showToast({
          title: 'Habit already exists',
          description: `"${duplicate.title}" is already in your active habits.`,
          variant: 'neutral',
        });
        return duplicate;
      }

      if (normalizedKey && creatingHabitKeysRef.current.has(normalizedKey)) {
        throw new Error('This habit is already being saved.');
      }

      if (normalizedKey) creatingHabitKeysRef.current.add(normalizedKey);
      const client = getSupabaseClient();
      try {
        if (supabaseConfigured && client && user) {
          try {
            const saved = await insertHabitRow(client, user.id, draft);
            setHabits((prev) => (prev.some((h) => h.id === saved.id) ? prev : [saved, ...prev]));
            showToast({
              title: 'Habit added',
              description: `"${saved.title}" saved.`,
              variant: 'sage',
            });
            return saved;
          } catch (err) {
            handleSupabaseFailure(err, 'Could not create habit.');
            throw err;
          }
        }

        const next = createHabitEntity(draft);
        setHabits((prev) => (prev.some((h) => h.id === next.id) ? prev : [next, ...prev]));
        showToast({
          title: 'Habit added',
          description: `"${next.title}" added to today's list.`,
          variant: 'sage',
        });
        return next;
      } finally {
        if (normalizedKey) creatingHabitKeysRef.current.delete(normalizedKey);
      }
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
            description: `Saved "${updated.title}".`,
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
        description: `Saved "${draft.title.trim()}".`,
        variant: 'sage',
      });
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const updateHabitReminder = useCallback(
    async (id: string, reminder: HabitReminder | undefined) => {
      let rollbackHabit: Habit | undefined;
      setHabits((prev) => {
        rollbackHabit = prev.find((h) => h.id === id);
        return prev.map((h) => (h.id === id ? { ...h, reminder } : h));
      });

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await upsertHabitReminderRow(client, user.id, id, reminder);
        } catch (err) {
          if (rollbackHabit) {
            const restored = rollbackHabit;
            setHabits((prev) => prev.map((h) => (h.id === id ? restored : h)));
          }
          handleSupabaseFailure(err, 'Could not update reminder.');
        }
      }
    },
    [supabaseConfigured, user, handleSupabaseFailure]
  );

  const deleteHabit = useCallback(
    async (id: string) => {
      let deletedHabit: Habit | undefined;
      let removedCompletions: HabitCompletion[] = [];

      setHabits((prev) => {
        deletedHabit = prev.find((h) => h.id === id);
        return prev.filter((h) => h.id !== id);
      });
      setCompletions((prev) => {
        removedCompletions = prev.filter((c) => c.habitId === id);
        return prev.filter((c) => c.habitId !== id);
      });

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await deleteHabitRow(client, user.id, id);
        } catch (err) {
          if (deletedHabit) {
            const restoreHabitItem = deletedHabit;
            setHabits((prev) => [restoreHabitItem, ...prev]);
          }
          if (removedCompletions.length > 0) {
            setCompletions((prev) => [...prev, ...removedCompletions]);
          }
          handleSupabaseFailure(err, 'Could not delete habit.');
          return;
        }
      }

      if (deletedHabit) {
        showToast({
          title: 'Habit removed',
          description: `"${deletedHabit.title}" deleted.`,
          variant: 'rose',
        });
      }
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const restoreHabit = useCallback(
    async (id: string) => {
      let previousHabit: Habit | undefined;
      setHabits((prev) => {
        previousHabit = prev.find((h) => h.id === id);
        return prev.map((h) => (h.id === id ? restoreHabitEntity(h) : h));
      });

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await setHabitArchivedRow(client, user.id, id, false);
        } catch (err) {
          if (previousHabit) {
            const backup = previousHabit;
            setHabits((prev) => prev.map((h) => (h.id === id ? backup : h)));
          }
          handleSupabaseFailure(err, 'Could not restore habit.');
          return;
        }
      }

      if (previousHabit) {
        showToast({
          title: 'Habit restored',
          description: `"${previousHabit.title}" is active again.`,
          variant: 'sage',
        });
      }
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const archiveHabit = useCallback(
    async (id: string) => {
      const todayKey = getTodayKey();
      let previousHabit: Habit | undefined;
      setHabits((prev) => {
        previousHabit = prev.find((h) => h.id === id);
        return prev.map((h) => (h.id === id ? archiveHabitEntity(h, todayKey) : h));
      });

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await setHabitArchivedRow(client, user.id, id, true, todayKey);
        } catch (err) {
          if (previousHabit) {
            const backup = previousHabit;
            setHabits((prev) => prev.map((h) => (h.id === id ? backup : h)));
          }
          handleSupabaseFailure(err, 'Could not archive habit.');
          return;
        }
      }

      if (previousHabit) {
        showToast({
          title: 'Habit archived',
          description: `"${previousHabit.title}" moved to archive.`,
          variant: 'neutral',
          actionLabel: 'Undo',
          onAction: () => {
            void restoreHabit(id);
          },
        });
      }
    },
    [supabaseConfigured, user, showToast, restoreHabit, handleSupabaseFailure]
  );

  const toggleHabitCompletion = useCallback(
    (habitId: string, dateKey: string): boolean => {
      const alreadyCompleted = completions.some(
        (c) => c.habitId === habitId && c.date === dateKey
      );
      const shouldComplete = !alreadyCompleted;
      const habit = habits.find((h) => h.id === habitId);
      const skillDomain = habit ? mapCategoryToSkillDomain(habit.category) : 'Discipline';
      const xpKey = `${habitId}:${dateKey}`;

      setCompletions((prev) => toggleCompletionRecord(prev, habitId, dateKey).nextCompletions);

      if (shouldComplete) {
        triggerCompanionBurst('celebrating');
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
          .then(async (savedRecord) => {
            if (shouldComplete && savedRecord) {
              setCompletions((curr) =>
                curr.map((c) =>
                  c.habitId === habitId && c.date === dateKey ? savedRecord : c
                )
              );
              await applyLocalAndServerXp('habit_completion', xpKey, skillDomain);
            } else if (!shouldComplete) {
              await revokeLocalAndServerXp('habit_completion', xpKey);
            }
          })
          .catch((err) => {
            setCompletions((curr) =>
              toggleCompletionRecord(curr, habitId, dateKey).nextCompletions
            );
            handleSupabaseFailure(err, 'Could not save habit completion.');
          });
      } else {
        if (shouldComplete) {
          void applyLocalAndServerXp('habit_completion', xpKey, skillDomain);
        } else {
          void revokeLocalAndServerXp('habit_completion', xpKey);
        }
      }

      return shouldComplete;
    },
    [
      completions,
      habits,
      supabaseConfigured,
      user,
      triggerCompanionBurst,
      applyLocalAndServerXp,
      revokeLocalAndServerXp,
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
              achievements:
                draft.achievements && draft.achievements.length > 0
                  ? draft.achievements
                  : sameDate?.achievements ?? [],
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

          await applyLocalAndServerXp('journal_entry', saved.date, 'Creativity');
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
      await applyLocalAndServerXp('journal_entry', draft.date, 'Creativity');
      return saved;
    },
    [supabaseConfigured, user, journalEntries, applyLocalAndServerXp, handleSupabaseFailure]
  );

  const saveMoodForDate = useCallback(
    async (dateKey: string, mood: MoodType) => {
      const existing = journalEntries.find((e) => e.date === dateKey);
      await saveJournalEntry(
        {
          date: dateKey,
          title: existing?.title ?? '',
          mood,
          reflection: existing?.reflection ?? '',
          gratitude: existing?.gratitude ?? [],
          achievements: existing?.achievements ?? [],
        },
        existing?.id
      );
    },
    [journalEntries, saveJournalEntry]
  );

  const deleteJournalEntry = useCallback(
    async (id: string) => {
      let deletedEntry: JournalEntry | undefined;
      setJournalEntries((prev) => {
        deletedEntry = prev.find((e) => e.id === id);
        return prev.filter((e) => e.id !== id);
      });

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await deleteJournalEntryRow(client, user.id, id);
        } catch (err) {
          if (deletedEntry) {
            const backup = deletedEntry;
            setJournalEntries((prev) =>
              [backup, ...prev].sort((a, b) => b.date.localeCompare(a.date))
            );
          }
          handleSupabaseFailure(err, 'Could not delete journal entry.');
          return;
        }
      }
      showToast({ title: 'Journal entry deleted', variant: 'rose' });
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const recordFocusSession = useCallback(
    async (sessionDraft: Omit<FocusSessionRecord, 'id'>) => {
      const linkedHabit = sessionDraft.habitId
        ? habits.find((h) => h.id === sessionDraft.habitId)
        : undefined;
      const domain = linkedHabit ? mapCategoryToSkillDomain(linkedHabit.category) : 'Discipline';

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          const saved = await insertFocusSessionRow(client, user.id, sessionDraft);
          setFocusSessions((prev) => [saved, ...prev]);
          if (saved.phase === 'focus') {
            await applyLocalAndServerXp('focus_session', saved.id, domain);
          }
        } catch (err) {
          handleSupabaseFailure(err, 'Could not save focus session.');
        }
        return;
      }

      const localRecord: FocusSessionRecord = {
        ...sessionDraft,
        id: `focus-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      setFocusSessions((prev) => [localRecord, ...prev]);
      if (localRecord.phase === 'focus') {
        await applyLocalAndServerXp('focus_session', localRecord.id, domain);
      }
    },
    [habits, supabaseConfigured, user, applyLocalAndServerXp, handleSupabaseFailure]
  );

  const createCalendarEvent = useCallback(
    async (draft: CalendarEventDraft): Promise<CalendarEvent | null> => {
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          const saved = await upsertCalendarEventRow(client, user.id, draft);
          setCalendarEvents((prev) => [...prev, saved]);
          showToast({
            title: `${draft.kind === 'deadline' ? 'Deadline' : draft.kind === 'event' ? 'Event' : 'Task'} scheduled`,
            description: saved.title,
            variant: 'sage',
          });
          return saved;
        } catch (err) {
          handleSupabaseFailure(err, 'Could not save schedule item.');
          return null;
        }
      }

      const now = new Date().toISOString();
      const created: CalendarEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: draft.title.trim(),
        notes: draft.notes?.trim() || undefined,
        date: draft.date,
        startTime: draft.startTime || undefined,
        endTime: draft.endTime || undefined,
        kind: draft.kind,
        color: draft.color,
        completed: false,
        linkedHabitId: draft.linkedHabitId,
        createdAt: now,
        updatedAt: now,
      };
      setCalendarEvents((prev) => [...prev, created]);
      showToast({
        title: 'Schedule item added',
        description: created.title,
        variant: 'sage',
      });
      return created;
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const editCalendarEvent = useCallback(
    async (id: string, draft: CalendarEventDraft) => {
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          const updated = await upsertCalendarEventRow(client, user.id, draft, id);
          setCalendarEvents((prev) => prev.map((e) => (e.id === id ? updated : e)));
          showToast({ title: 'Schedule updated', variant: 'sage' });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not update schedule item.');
        }
        return;
      }

      const now = new Date().toISOString();
      setCalendarEvents((prev) =>
        prev.map((e) =>
          e.id === id
            ? {
                ...e,
                title: draft.title.trim(),
                notes: draft.notes?.trim() || undefined,
                date: draft.date,
                startTime: draft.startTime || undefined,
                endTime: draft.endTime || undefined,
                kind: draft.kind,
                color: draft.color,
                linkedHabitId: draft.linkedHabitId,
                updatedAt: now,
              }
            : e
        )
      );
      showToast({ title: 'Schedule updated', variant: 'sage' });
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const toggleCalendarEvent = useCallback(
    async (id: string) => {
      const target = calendarEvents.find((e) => e.id === id);
      if (!target) return;
      const nextDone = !target.completed;

      setCalendarEvents((prev) =>
        prev.map((e) =>
          e.id === id
            ? {
                ...e,
                completed: nextDone,
                completedAt: nextDone ? new Date().toISOString() : undefined,
              }
            : e
        )
      );
      if (nextDone) triggerCompanionBurst('celebrating');

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await toggleCalendarEventRow(client, user.id, id, nextDone);
        } catch (err) {
          setCalendarEvents((prev) => prev.map((e) => (e.id === id ? target : e)));
          handleSupabaseFailure(err, 'Could not update task completion.');
        }
      }
    },
    [calendarEvents, supabaseConfigured, user, triggerCompanionBurst, handleSupabaseFailure]
  );

  const deleteCalendarEvent = useCallback(
    async (id: string) => {
      let backup: CalendarEvent | undefined;
      setCalendarEvents((prev) => {
        backup = prev.find((e) => e.id === id);
        return prev.filter((e) => e.id !== id);
      });

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user) {
        try {
          await deleteCalendarEventRow(client, user.id, id);
        } catch (err) {
          if (backup) {
            const restored = backup;
            setCalendarEvents((prev) => [...prev, restored]);
          }
          handleSupabaseFailure(err, 'Could not delete item.');
          return;
        }
      }
      showToast({ title: 'Schedule item removed', variant: 'rose' });
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  // ============================================================================
  // MY JOURNEY — GOALS & MILESTONES
  // ============================================================================

  const createGoal = useCallback(
    async (draft: GoalDraft): Promise<Goal | null> => {
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          const saved = await upsertGoalWithMilestonesRow(client, user.id, draft);
          setGoals((prev) => [saved, ...prev]);
          showToast({ title: 'Goal created', description: saved.title, variant: 'sage' });
          return saved;
        } catch (err) {
          handleSupabaseFailure(err, 'Could not create goal.');
          return null;
        }
      }

      const now = new Date().toISOString();
      const goalId = `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const created: Goal = {
        id: goalId,
        title: draft.title.trim(),
        description: draft.description?.trim() || undefined,
        horizon: draft.horizon,
        category: draft.category,
        skillDomain: draft.skillDomain,
        priority: draft.priority,
        status: 'active',
        deadline: draft.deadline || undefined,
        targetValue: Math.max(1, draft.targetValue),
        currentValue: Math.max(0, draft.currentValue),
        unit: draft.unit.trim() || '%',
        personalReward: draft.personalReward?.trim() || undefined,
        linkedHabitIds: draft.linkedHabitIds,
        milestones: draft.milestones.map((m, idx) => ({
          id: m.id ?? `local-ms-${Date.now()}-${idx}`,
          goalId,
          title: m.title.trim(),
          targetValue: m.targetValue,
          completed: Boolean(m.completed),
          completedAt: m.completed ? now : undefined,
          sortOrder: idx,
        })),
        progressHistory: [],
        createdAt: now,
        updatedAt: now,
      };
      setGoals((prev) => [created, ...prev]);
      showToast({ title: 'Goal created', description: created.title, variant: 'sage' });
      return created;
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const editGoal = useCallback(
    async (id: string, draft: GoalDraft) => {
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          const updated = await upsertGoalWithMilestonesRow(client, user.id, draft, id);
          setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
          showToast({ title: 'Goal updated', variant: 'sage' });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not update goal.');
        }
        return;
      }

      const now = new Date().toISOString();
      setGoals((prev) =>
        prev.map((g) => {
          if (g.id !== id) return g;
          return {
            ...g,
            title: draft.title.trim(),
            description: draft.description?.trim() || undefined,
            horizon: draft.horizon,
            category: draft.category,
            skillDomain: draft.skillDomain,
            priority: draft.priority,
            deadline: draft.deadline || undefined,
            targetValue: Math.max(1, draft.targetValue),
            currentValue: Math.max(0, draft.currentValue),
            unit: draft.unit.trim() || '%',
            personalReward: draft.personalReward?.trim() || undefined,
            linkedHabitIds: draft.linkedHabitIds,
            milestones: draft.milestones.map((m, idx) => ({
              id: m.id ?? `local-ms-${Date.now()}-${idx}`,
              goalId: id,
              title: m.title.trim(),
              targetValue: m.targetValue,
              completed: Boolean(m.completed),
              completedAt: m.completed ? now : undefined,
              sortOrder: idx,
            })),
            updatedAt: now,
          };
        })
      );
      showToast({ title: 'Goal updated', variant: 'sage' });
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const logGoalProgress = useCallback(
    async (id: string, delta: number, note?: string) => {
      const target = goals.find((g) => g.id === id);
      if (!target) return;
      const nextVal = Math.max(0, Math.round((target.currentValue + delta) * 100) / 100);
      const reachedGoal = nextVal >= target.targetValue && target.status !== 'completed';
      const entry: GoalProgressLogEntry = {
        id: `plog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        date: getTodayKey(),
        delta,
        totalAfter: nextVal,
        note: note?.trim() || undefined,
      };
      const nextHistory = [entry, ...target.progressHistory].slice(0, 40);
      const nextStatus: GoalStatus = reachedGoal ? 'completed' : target.status;
      const completedAt = reachedGoal ? new Date().toISOString() : target.completedAt;

      setGoals((prev) =>
        prev.map((g) =>
          g.id === id
            ? {
                ...g,
                currentValue: nextVal,
                status: nextStatus,
                completedAt,
                progressHistory: nextHistory,
                updatedAt: new Date().toISOString(),
              }
            : g
        )
      );

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          await updateGoalProgressAndStatusRow(client, user.id, id, {
            currentValue: nextVal,
            status: nextStatus,
            completedAt: completedAt ?? null,
            progressHistory: nextHistory,
          });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not save progress update.');
          return;
        }
      }

      if (reachedGoal) {
        await applyLocalAndServerXp('goal_completion', id, target.skillDomain);
        showToast({
          title: 'Goal completed! (+100 XP)',
          description: target.personalReward
            ? `Reward unlocked: ${target.personalReward}`
            : target.title,
          variant: 'sage',
        });
      } else {
        showToast({
          title: `Logged +${delta} ${target.unit}`,
          description: `${nextVal} / ${target.targetValue} ${target.unit}`,
          variant: 'sage',
        });
      }
    },
    [goals, supabaseConfigured, user, applyLocalAndServerXp, handleSupabaseFailure, showToast]
  );

  const setGoalStatus = useCallback(
    async (id: string, status: GoalStatus) => {
      const target = goals.find((g) => g.id === id);
      if (!target) return;
      const wasCompleted = target.status === 'completed';
      const nextCompletedAt =
        status === 'completed' ? new Date().toISOString() : target.completedAt;
      const nextCurrent =
        status === 'completed' ? Math.max(target.currentValue, target.targetValue) : target.currentValue;

      setGoals((prev) =>
        prev.map((g) =>
          g.id === id
            ? {
                ...g,
                status,
                currentValue: nextCurrent,
                completedAt: nextCompletedAt,
                updatedAt: new Date().toISOString(),
              }
            : g
        )
      );

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          await updateGoalProgressAndStatusRow(client, user.id, id, {
            status,
            currentValue: nextCurrent,
            completedAt: nextCompletedAt ?? null,
          });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not update goal status.');
          return;
        }
      }

      if (status === 'completed' && !wasCompleted) {
        await applyLocalAndServerXp('goal_completion', id, target.skillDomain);
        showToast({
          title: 'Major goal completed! (+100 XP)',
          description: target.title,
          variant: 'sage',
        });
      } else if (wasCompleted && status !== 'completed') {
        await revokeLocalAndServerXp('goal_completion', id);
      }
    },
    [goals, supabaseConfigured, user, applyLocalAndServerXp, revokeLocalAndServerXp, handleSupabaseFailure, showToast]
  );

  const toggleGoalMilestone = useCallback(
    async (goalId: string, milestoneId: string) => {
      const goal = goals.find((g) => g.id === goalId);
      const ms = goal?.milestones.find((m) => m.id === milestoneId);
      if (!goal || !ms) return;
      const nextCompleted = !ms.completed;

      setGoals((prev) =>
        prev.map((g) =>
          g.id !== goalId
            ? g
            : {
                ...g,
                milestones: g.milestones.map((m) =>
                  m.id === milestoneId
                    ? {
                        ...m,
                        completed: nextCompleted,
                        completedAt: nextCompleted ? new Date().toISOString() : undefined,
                      }
                    : m
                ),
              }
        )
      );

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          await toggleGoalMilestoneRow(client, user.id, milestoneId, nextCompleted);
        } catch (err) {
          handleSupabaseFailure(err, 'Could not update milestone.');
          return;
        }
      }

      if (nextCompleted) {
        await applyLocalAndServerXp('milestone_completion', milestoneId, goal.skillDomain);
        showToast({ title: 'Milestone reached! (+50 XP)', description: ms.title, variant: 'sage' });
      } else {
        await revokeLocalAndServerXp('milestone_completion', milestoneId);
      }
    },
    [goals, supabaseConfigured, user, applyLocalAndServerXp, revokeLocalAndServerXp, handleSupabaseFailure, showToast]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      let backup: Goal | undefined;
      setGoals((prev) => {
        backup = prev.find((g) => g.id === id);
        return prev.filter((g) => g.id !== id);
      });

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          await deleteGoalRow(client, user.id, id);
        } catch (err) {
          if (backup) {
            const restored = backup;
            setGoals((prev) => [restored, ...prev]);
          }
          handleSupabaseFailure(err, 'Could not delete goal.');
          return;
        }
      }
      showToast({ title: 'Goal removed', variant: 'rose' });
    },
    [supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  // ============================================================================
  // MY ROOM, OUTFIT, ACTIVITY, PET & BREAK ROOM SCORES
  // ============================================================================

  const saveRoomLayout = useCallback(
    async (layout: PlacedRoomItem[]) => {
      setCompanionProgression((cp) => ({ ...cp, roomLayout: layout }));
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          await saveCompanionRoomVisualsRow(client, user.id, { roomLayout: layout });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not save room layout.');
          return;
        }
      }
      showToast({ title: 'Study room saved', variant: 'sage' });
    },
    [supabaseConfigured, user, handleSupabaseFailure, showToast]
  );

  const saveRoomConfiguration = useCallback(
    async (roomConfig: RoomConfiguration) => {
      setCompanionProgression((cp) => ({
        ...cp,
        roomConfig,
        roomLayout: roomConfig.items,
      }));
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          await saveCompanionRoomVisualsRow(client, user.id, {
            roomLayout: roomConfig.items,
            ...(economyTablesAvailableRef.current ? { roomConfig } : {}),
          });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not save room layout.');
          return;
        }
      }
      showToast({ title: 'Study room layout saved', variant: 'sage' });
    },
    [supabaseConfigured, user, handleSupabaseFailure, showToast]
  );

  const setRoomLighting = useCallback(
    async (roomLighting: RoomLightingMode) => {
      setCompanionProgression((cp) => ({ ...cp, roomLighting }));
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          await saveCompanionRoomVisualsRow(client, user.id, { roomLighting });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not update lighting.');
        }
      }
    },
    [supabaseConfigured, user, handleSupabaseFailure]
  );

  const setCompanionOutfit = useCallback(
    async (outfitId: CompanionOutfitId) => {
      const canonical = normalizeOutfitId(outfitId);
      setCompanionProgression((cp) => ({
        ...cp,
        currentOutfitId: canonical,
        appearance: {
          ...cp.appearance,
          outfitId: canonical,
        },
      }));
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          await saveCompanionRoomVisualsRow(client, user.id, {
            currentOutfitId: canonical,
          });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not equip outfit.');
        }
      }
    },
    [supabaseConfigured, user, handleSupabaseFailure]
  );

  const saveCharacterAppearance = useCallback(
    async (appearance: CharacterAppearance) => {
      const canonicalOutfit = normalizeOutfitId(appearance.outfitId);
      const nextAppearance: CharacterAppearance = {
        ...appearance,
        outfitId: canonicalOutfit,
      };
      setCompanionProgression((cp) => ({
        ...cp,
        currentOutfitId: canonicalOutfit,
        appearance: nextAppearance,
      }));
      await updateCompanionSettings({
        personality: nextAppearance.personality,
        outfitId: canonicalOutfit,
        hairstyleId: nextAppearance.hairstyleId,
        accessoryIds: nextAppearance.accessoryIds,
      });

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          await saveCompanionRoomVisualsRow(client, user.id, {
            currentOutfitId: canonicalOutfit,
            ...(economyTablesAvailableRef.current ? { appearance: nextAppearance } : {}),
          });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not save wardrobe appearance.');
          return;
        }
      }
      showToast({
        title: `${profileRef.current.companionName}'s look saved`,
        variant: 'sage',
      });
    },
    [updateCompanionSettings, supabaseConfigured, user, handleSupabaseFailure, showToast]
  );

  const setCompanionActivity = useCallback(
    async (activity: CompanionState) => {
      setCompanionProgression((cp) => ({ ...cp, currentActivity: activity }));
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          await saveCompanionRoomVisualsRow(client, user.id, { currentActivity: activity });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not save activity.');
        }
      }
    },
    [supabaseConfigured, user, handleSupabaseFailure]
  );

  const updateVirtualPet = useCallback(
    async (patch: Partial<VirtualPetPreferences>) => {
      let nextPet!: VirtualPetPreferences;
      setCompanionProgression((cp) => {
        nextPet = { ...cp.pet, ...patch };
        return { ...cp, pet: nextPet };
      });
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          await saveCompanionRoomVisualsRow(client, user.id, { pet: nextPet });
        } catch (err) {
          handleSupabaseFailure(err, 'Could not save pet preferences.');
        }
      }
    },
    [supabaseConfigured, user, handleSupabaseFailure]
  );

  const toggleInventoryEquip = useCallback(
    async (itemId: string, equipped: boolean) => {
      const nextInv = inventoryRef.current.map((entry) =>
        entry.itemId === itemId ? { ...entry, equipped } : entry
      );
      inventoryRef.current = nextInv;
      setInventory(nextInv);

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && economyTablesAvailableRef.current) {
        try {
          await toggleEquipInventoryItemRpc(client, itemId, equipped);
        } catch (err) {
          handleSupabaseFailure(err, 'Could not update equipped item.');
        }
      }
    },
    [supabaseConfigured, user, handleSupabaseFailure]
  );

  const purchaseShopItem = useCallback(
    async (
      itemId: string
    ): Promise<{ ok: boolean; errorCode?: string; message?: string }> => {
      const item = shopCatalog.find((c) => c.id === itemId);
      if (!item) {
        return { ok: false, errorCode: 'ITEM_NOT_FOUND', message: 'Item not found.' };
      }

      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && economyTablesAvailableRef.current) {
        try {
          const res = await purchaseShopItemRpc(client, itemId);
          if (!res) {
            return { ok: false, errorCode: 'RPC_UNAVAILABLE', message: 'Shop tables unavailable.' };
          }
          if (!res.success) {
            const msg =
              res.errorCode === 'ALREADY_OWNED'
                ? 'You already own this item.'
                : res.errorCode === 'INSUFFICIENT_COINS'
                  ? `You need ${item.priceCoins} Bloom Coins (${res.coinBalance} available).`
                  : 'Purchase could not be completed.';
            return { ok: false, errorCode: res.errorCode ?? 'FAILED', message: msg };
          }

          // Re-sync wallet, transactions & inventory from authoritative server state
          const fresh = await fetchJourneyAndRoomData(client, user.id);
          walletRef.current = fresh.wallet;
          setWallet(fresh.wallet);
          coinTransactionsRef.current = fresh.coinTransactions;
          setCoinTransactions(fresh.coinTransactions);
          inventoryRef.current = fresh.inventory;
          setInventory(fresh.inventory);
          showToast({
            title: `Purchased ${item.name}!`,
            description: `-${item.priceCoins} Bloom Coins`,
            variant: 'sage',
          });
          return { ok: true };
        } catch (err) {
          handleSupabaseFailure(err, 'Could not complete shop purchase.');
          return { ok: false, errorCode: 'SERVER_ERROR', message: 'Purchase failed.' };
        }
      }

      const localRes = purchaseShopItemLocal(
        walletRef.current,
        coinTransactionsRef.current,
        inventoryRef.current,
        item
      );
      if (!localRes.ok) {
        return {
          ok: false,
          errorCode: localRes.errorCode,
          message:
            localRes.errorCode === 'ALREADY_OWNED'
              ? 'You already own this item.'
              : `Need ${item.priceCoins} Bloom Coins (${walletRef.current.coinBalance} available).`,
        };
      }

      walletRef.current = localRes.nextWallet;
      setWallet(localRes.nextWallet);
      coinTransactionsRef.current = localRes.nextTransactions;
      setCoinTransactions(localRes.nextTransactions);
      inventoryRef.current = localRes.nextInventory;
      setInventory(localRes.nextInventory);
      showToast({
        title: `Purchased ${item.name}!`,
        description: `-${item.priceCoins} Bloom Coins`,
        variant: 'sage',
      });
      return { ok: true };
    },
    [shopCatalog, supabaseConfigured, user, showToast, handleSupabaseFailure]
  );

  const recordBreakGameScore = useCallback(
    async (scoreDraft: Omit<GameScoreRecord, 'id'>) => {
      const client = getSupabaseClient();
      if (supabaseConfigured && client && user && extensionTablesAvailableRef.current) {
        try {
          const saved = await insertGameScoreRow(client, user.id, scoreDraft);
          if (saved) {
            setGameScores((prev) => [saved, ...prev].slice(0, 50));
            return;
          }
        } catch (err) {
          handleSupabaseFailure(err, 'Could not record game score.');
          return;
        }
      }

      const local: GameScoreRecord = {
        ...scoreDraft,
        id: `score-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      };
      setGameScores((prev) => [local, ...prev].slice(0, 50));
    },
    [supabaseConfigured, user, handleSupabaseFailure]
  );

  const startPomodoroBreak = useCallback(
    (
      minutes: number,
      phase: 'short-break' | 'long-break',
      habitId?: string,
      taskTitle?: string
    ) => {
      const totalMs = Math.max(1, minutes) * 60_000;
      setActiveBreak({
        active: true,
        endAtMs: Date.now() + totalMs,
        totalMs,
        phase,
        habitId,
        taskTitle,
      });
    },
    []
  );

  const extendPomodoroBreak = useCallback((extraMinutes: number) => {
    setActiveBreak((prev) => {
      if (!prev) return null;
      const base = Math.max(Date.now(), prev.endAtMs);
      return {
        ...prev,
        active: true,
        endAtMs: base + Math.max(1, extraMinutes) * 60_000,
      };
    });
  }, []);

  const clearPomodoroBreak = useCallback(() => {
    setActiveBreak(null);
  }, []);

  const resetDemoWorkspace = useCallback(() => {
    if (supabaseConfigured) return;
    const fresh = createDemoSeedData();
    profileRef.current = fresh.profile;
    setProfile(fresh.profile);
    setHabits(fresh.habits);
    setCompletions(fresh.completions);
    setJournalEntries(fresh.journalEntries);
    setCalendarEvents(fresh.calendarEvents);
    setGoals(fresh.goals);
    setXpEvents(fresh.xpEvents);
    setCompanionProgression(fresh.companionProgression);
    setGameScores([]);
    walletRef.current = fresh.wallet;
    setWallet(fresh.wallet);
    coinTransactionsRef.current = fresh.coinTransactions;
    setCoinTransactions(fresh.coinTransactions);
    inventoryRef.current = fresh.inventory;
    setInventory(fresh.inventory);
    setFocusSessions([]);
    showToast({
      title: 'Demo workspace restored',
      description: 'Sample goals, habits, streaks, and journal notes reloaded.',
      variant: 'sage',
    });
  }, [supabaseConfigured, showToast]);

  const clearWorkspaceToEmpty = useCallback(async (): Promise<boolean> => {
    const client = getSupabaseClient();
    if (supabaseConfigured && client && user) {
      try {
        await deleteAllUserWorkspaceRows(client, user.id);
        await deleteAllJourneyAndRoomRows(client, user.id);
        clearLocalSecurityPreferences(user.id);
        saveLocalCustomWallpaper(user.id, undefined, undefined);
      } catch (err) {
        handleSupabaseFailure(err, 'Could not delete workspace data.');
        return false;
      }
    } else {
      clearLocalSecurityPreferences('demo-local');
      saveLocalCustomWallpaper('demo-local', undefined, undefined);
    }
    clearInMemoryUserWorkspace();
    showToast({
      title: 'Workspace cleared',
      variant: 'neutral',
    });
    return true;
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
        description: `${profileRef.current.companionName} will remind you about "${title}".`,
        variant: 'neutral',
      });
    },
    [activeReminderAlert, showToast]
  );

  const rescheduleActiveAlert = useCallback(
    async (newTimeHHmm: string) => {
      if (!activeReminderAlert) return;
      const targetHabit = habits.find((h) => h.id === activeReminderAlert.habitId);
      if (targetHabit) {
        await updateHabitReminder(targetHabit.id, {
          enabled: true,
          time: newTimeHHmm,
          weekdays: targetHabit.reminder?.weekdays ?? targetHabit.weekdays,
        });
      }
      setActiveReminderAlert(null);
      showToast({
        title: `Rescheduled for ${newTimeHHmm}`,
        description: activeReminderAlert.habitTitle,
        variant: 'sage',
      });
    },
    [activeReminderAlert, habits, updateHabitReminder, showToast]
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
      title: 'Checked off',
      description: `"${activeReminderAlert.habitTitle}" completed.`,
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

      const title = target?.title ?? 'Revise Network Analysis';
      const time = target?.reminder?.time ?? target?.scheduledTime ?? '16:00';
      playAlarmSound(profileRef.current.notifications.sound);
      showBrowserNotification(`${profileRef.current.companionName} check-in`, title);
      setActiveReminderAlert({
        id: `rem-preview-${Date.now()}`,
        habitId: target?.id ?? 'preview',
        habitTitle: title,
        scheduledTime: time,
        mode: profileRef.current.notifications.mode,
        firedAt: Date.now(),
        category: target?.category,
      });
    },
    [habits]
  );

  const updateSecurityPreferences = useCallback(
    (patch: Partial<Omit<SecurityPreferences, 'appPinHash' | 'journalPinHash'>>) => {
      updateAndPersistSecurity((prev) => ({ ...prev, ...patch }));
    },
    [updateAndPersistSecurity]
  );

  const setAppPin = useCallback(
    async (pin: string) => {
      const hashed = await hashPin(pin);
      updateAndPersistSecurity((prev) => ({ ...prev, appPinHash: hashed }));
      setIsAppLocked(false);
    },
    [updateAndPersistSecurity]
  );

  const removeAppPin = useCallback(() => {
    updateAndPersistSecurity((prev) => ({
      ...prev,
      appPinHash: null,
      biometricEnabled: false,
      biometricCredentialId: null,
    }));
    setIsAppLocked(false);
  }, [updateAndPersistSecurity]);

  const setJournalPin = useCallback(
    async (pin: string) => {
      const hashed = await hashPin(pin);
      updateAndPersistSecurity((prev) => ({ ...prev, journalPinHash: hashed }));
      setIsJournalUnlocked(true);
    },
    [updateAndPersistSecurity]
  );

  const removeJournalPin = useCallback(() => {
    updateAndPersistSecurity((prev) => ({ ...prev, journalPinHash: null }));
    setIsJournalUnlocked(true);
  }, [updateAndPersistSecurity]);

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
      calendarEvents,
      goals,
      xpEvents,
      companionProgression,
      gameScores,
      wallet,
      coinTransactions,
      inventory,
      shopCatalog,
      activeBreak,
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
      updateWallpaper,
      updateCompanionSettings,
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
      createCalendarEvent,
      editCalendarEvent,
      toggleCalendarEvent,
      deleteCalendarEvent,
      createGoal,
      editGoal,
      logGoalProgress,
      setGoalStatus,
      toggleGoalMilestone,
      deleteGoal,
      saveRoomLayout,
      saveRoomConfiguration,
      setRoomLighting,
      setCompanionOutfit,
      saveCharacterAppearance,
      setCompanionActivity,
      updateVirtualPet,
      purchaseShopItem,
      toggleInventoryEquip,
      recordBreakGameScore,
      startPomodoroBreak,
      extendPomodoroBreak,
      clearPomodoroBreak,
      resetDemoWorkspace,
      clearWorkspaceToEmpty,
      companionBurst,
      triggerCompanionBurst,
      activeReminderAlert,
      snoozeActiveAlert,
      rescheduleActiveAlert,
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
      calendarEvents,
      goals,
      xpEvents,
      companionProgression,
      gameScores,
      wallet,
      coinTransactions,
      inventory,
      shopCatalog,
      activeBreak,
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
      updateWallpaper,
      updateCompanionSettings,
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
      createCalendarEvent,
      editCalendarEvent,
      toggleCalendarEvent,
      deleteCalendarEvent,
      createGoal,
      editGoal,
      logGoalProgress,
      setGoalStatus,
      toggleGoalMilestone,
      deleteGoal,
      saveRoomLayout,
      saveRoomConfiguration,
      setRoomLighting,
      setCompanionOutfit,
      saveCharacterAppearance,
      setCompanionActivity,
      updateVirtualPet,
      purchaseShopItem,
      toggleInventoryEquip,
      recordBreakGameScore,
      startPomodoroBreak,
      extendPomodoroBreak,
      clearPomodoroBreak,
      resetDemoWorkspace,
      clearWorkspaceToEmpty,
      companionBurst,
      triggerCompanionBurst,
      activeReminderAlert,
      snoozeActiveAlert,
      rescheduleActiveAlert,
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
