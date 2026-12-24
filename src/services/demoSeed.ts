import { addDays, subDays } from 'date-fns';
import type {
  CalendarEvent,
  CoinTransaction,
  CompanionProgression,
  GameScoreRecord,
  Goal,
  Habit,
  HabitCompletion,
  JournalEntry,
  ShopCatalogItem,
  UserInventoryItem,
  UserProfile,
  UserWallet,
  XpEvent,
} from '../types';
import { getWeekdayIndex, toDateKey } from '../utils/date';
import { evaluateAchievementProgress } from './achievementsCatalog';
import {
  applyCoinLedgerReward,
  applyXpLedgerEvent,
  createEmptyWallet,
  mapCategoryToSkillDomain,
  recomputeXpTotalsFromLedger,
} from './progressionEngine';
import { createDefaultCompanionProgression } from './roomCatalog';
import {
  createStarterInventoryItems,
  DEFAULT_SHOP_CATALOG,
} from './shopCatalog';
import { DEFAULT_WALLPAPER_PREFERENCES } from './wallpaperCatalog';
import { DEFAULT_COMPANION_SETTINGS } from './workspaceDefaults';

export interface DemoWorkspaceSeed {
  profile: UserProfile;
  habits: Habit[];
  completions: HabitCompletion[];
  journalEntries: JournalEntry[];
  calendarEvents: CalendarEvent[];
  goals: Goal[];
  xpEvents: XpEvent[];
  companionProgression: CompanionProgression;
  gameScores: GameScoreRecord[];
  wallet: UserWallet;
  coinTransactions: CoinTransaction[];
  inventory: UserInventoryItem[];
  shopCatalog: ShopCatalogItem[];
}

/**
 * Generates temporary in-memory sample data anchored to the user's current local calendar date.
 * Never used for real Supabase accounts.
 */
export function createDemoSeedData(referenceDate: Date = new Date()): DemoWorkspaceSeed {
  const todayKey = toDateKey(referenceDate);
  const start30 = toDateKey(subDays(referenceDate, 32));
  const start21 = toDateKey(subDays(referenceDate, 21));
  const start14 = toDateKey(subDays(referenceDate, 14));
  const archivedAt = toDateKey(subDays(referenceDate, 7));

  const profile: UserProfile = {
    preferredName: 'Rupali',
    email: 'demo@bloom.local',
    bio: 'Crafting calm deep-work rhythms, curiosity notes, and daily focus.',
    personalGoals: [
      'Practice deep focused study sessions every afternoon',
      'Move gently every day without burnout',
      'Keep an evening reflection & wins diary',
    ],
    focusCategories: [
      'Academics',
      'Coding and DSA',
      'AI Engineering',
      'Health and Fitness',
      'Personal Development',
    ],
    onboardingCompleted: true,
    profileGender: 'female',
    roomTheme: 'floral',
    roomUnlockedStage: 2,
    roomSuccessfulDays: 14,
    theme: 'violet',
    darkMode: false,
    companionName: 'Mira',
    animationsEnabled: true,
    reminderPersonality: 'gentle',
    dashboardVisibility: {
      showGreeting: true,
      showCompanion: true,
      showWeeklyStrip: true,
      showProgress: true,
    },
    notifications: {
      remindersEnabled: true,
      mode: 'gentle',
      sound: 'chime',
      quietHours: {
        enabled: true,
        start: '22:00',
        end: '07:00',
      },
      dailyReminderEnabled: true,
      dailyReminderTime: '08:30',
      weeklyReviewEnabled: true,
      gentleNudgesEnabled: false,
    },
    wallpaper: { ...DEFAULT_WALLPAPER_PREFERENCES },
    companion: { ...DEFAULT_COMPANION_SETTINGS },
  };

  const habits: Habit[] = [
    {
      id: 'hab-morning-pages',
      title: 'Morning Reflection & Tea',
      description: '10 quiet minutes before messages arrive.',
      category: 'Personal Development',
      icon: 'Coffee',
      color: 'coral',
      frequency: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      timeOfDay: 'Morning',
      scheduledTime: '08:00',
      startDate: start30,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 32)).toISOString(),
      reminder: {
        enabled: true,
        time: '08:00',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
      },
    },
    {
      id: 'hab-dsa-practice',
      title: 'Network Analysis Revision',
      description: 'Solve circuit theorems and steady-state exercises.',
      category: 'Coding and DSA',
      icon: 'Brain',
      color: 'violet',
      frequency: 'weekdays',
      weekdays: [1, 2, 3, 4, 5],
      timeOfDay: 'Afternoon',
      scheduledTime: '16:00',
      startDate: start30,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 32)).toISOString(),
      reminder: {
        enabled: true,
        time: '16:00',
        weekdays: [1, 2, 3, 4, 5],
      },
    },
    {
      id: 'hab-ai-papers',
      title: 'AI Engineering Study Sprint',
      description: 'Read 15 pages or implement a clean architecture note.',
      category: 'AI Engineering',
      icon: 'Sparkles',
      color: 'lavender',
      frequency: 'weekdays',
      weekdays: [1, 3, 5, 6],
      timeOfDay: 'Afternoon',
      scheduledTime: '18:00',
      startDate: start21,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 21)).toISOString(),
    },
    {
      id: 'hab-pilates-walk',
      title: '30-Min Evening Walk',
      description: 'Step outside for sunlight and stretch gently.',
      category: 'Health and Fitness',
      icon: 'HeartPulse',
      color: 'coral',
      frequency: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      timeOfDay: 'Evening',
      scheduledTime: '19:15',
      startDate: start30,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 32)).toISOString(),
      reminder: {
        enabled: true,
        time: '19:15',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
      },
    },
    {
      id: 'hab-curiosity-lab',
      title: 'Evening Journal & Wins',
      description: 'Write a quick highlight and one thing that felt meaningful.',
      category: 'Daily Curiosity Lab',
      icon: 'PenTool',
      color: 'violet',
      frequency: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      timeOfDay: 'Evening',
      scheduledTime: '21:30',
      startDate: start14,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 14)).toISOString(),
    },
    {
      id: 'hab-finance-check',
      title: 'Weekly Mindful Ledger Review',
      description: 'Review weekly goals and savings targets.',
      category: 'Business and Finance',
      icon: 'Briefcase',
      color: 'indigo',
      frequency: 'weekdays',
      weekdays: [0, 3],
      timeOfDay: 'Evening',
      startDate: start30,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 32)).toISOString(),
    },
    {
      id: 'hab-communication',
      title: 'Peer Check-In Note',
      description: 'Share study notes or send a kind check-in.',
      category: 'Communication',
      icon: 'MessageCircle',
      color: 'coral',
      frequency: 'weekdays',
      weekdays: [2, 4, 6],
      timeOfDay: 'Anytime',
      startDate: start21,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 21)).toISOString(),
    },
    {
      id: 'hab-archived-vocab',
      title: 'Autumn Reading Sprint',
      description: 'Completed 3-week technical reading challenge.',
      category: 'Academics',
      icon: 'BookOpen',
      color: 'lavender',
      frequency: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      timeOfDay: 'Evening',
      startDate: start30,
      archived: true,
      archivedAt,
      createdAt: new Date(subDays(referenceDate, 32)).toISOString(),
    },
  ];

  const completions: HabitCompletion[] = [];

  for (let offset = 32; offset >= 0; offset--) {
    const dateObj = subDays(referenceDate, offset);
    const dateKey = toDateKey(dateObj);
    const weekday = getWeekdayIndex(dateObj);

    for (let hIndex = 0; hIndex < habits.length; hIndex++) {
      const habit = habits[hIndex]!;
      if (dateKey < habit.startDate) continue;
      if (habit.archived && habit.archivedAt && dateKey >= habit.archivedAt) continue;
      if (habit.frequency === 'weekdays' && !habit.weekdays.includes(weekday)) continue;

      if (offset === 12) {
        continue;
      }

      if (offset === 0) {
        if (habit.id === 'hab-morning-pages' || habit.id === 'hab-dsa-practice') {
          completions.push({
            id: `comp-${habit.id}-${dateKey}`,
            habitId: habit.id,
            date: dateKey,
            completedAt: new Date(dateObj).toISOString(),
          });
        }
        continue;
      }

      const score = (offset * 7 + hIndex * 13 + weekday * 3) % 10;
      const threshold =
        habit.id === 'hab-morning-pages'
          ? 1
          : habit.id === 'hab-pilates-walk'
            ? 2
            : habit.id === 'hab-dsa-practice'
              ? 2
              : habit.id === 'hab-ai-papers'
                ? 3
                : offset <= 6
                  ? 2
                  : 4;

      const completed = offset <= 5 && hIndex === 0 ? true : score >= threshold;

      if (completed) {
        completions.push({
          id: `comp-${habit.id}-${dateKey}`,
          habitId: habit.id,
          date: dateKey,
          completedAt: new Date(dateObj).toISOString(),
        });
      }
    }
  }

  const journalEntries: JournalEntry[] = [
    {
      id: 'jour-today',
      date: todayKey,
      title: 'A little win',
      mood: 'Calm',
      reflection:
        "I finally explained Thevenin's theorem without looking at my notes. Breaking big topics into calm 25-minute blocks makes everything click.",
      gratitude: [
        'Warm violet sunset light across my desk',
        'A steady study pace without rushing',
      ],
      achievements: [
        'Solved two equivalent-circuit proofs independently',
        'Completed morning reflection without checking notifications',
      ],
      createdAt: new Date(referenceDate).toISOString(),
      updatedAt: new Date(referenceDate).toISOString(),
    },
    {
      id: 'jour-1',
      date: toDateKey(subDays(referenceDate, 1)),
      title: 'Clearing afternoon fog',
      mood: 'Grateful',
      reflection:
        'A 30-minute walk cleared the mental fog after debugging tricky state logic. Stepping away resets focus faster than pushing tired.',
      gratitude: [
        'Cool evening breeze',
        'Kind voice note from a close friend',
        'Hot herbal tea before bed',
      ],
      achievements: ['Wrapped up weekly DSA notes cleanly'],
      createdAt: new Date(subDays(referenceDate, 1)).toISOString(),
      updatedAt: new Date(subDays(referenceDate, 1)).toISOString(),
    },
    {
      id: 'jour-3',
      date: toDateKey(subDays(referenceDate, 3)),
      title: 'Systems architecture flow',
      mood: 'Focused',
      reflection:
        'Mapped out notes on attention routing and sketched two clean circuit diagrams in my notebook.',
      gratitude: ['Quiet two-hour deep work block', 'Curiosity notebook almost half full'],
      achievements: ['Finished reading 15 paper pages in one sitting'],
      createdAt: new Date(subDays(referenceDate, 3)).toISOString(),
      updatedAt: new Date(subDays(referenceDate, 3)).toISOString(),
    },
    {
      id: 'jour-6',
      date: toDateKey(subDays(referenceDate, 6)),
      title: 'Resetting my weekly slate',
      mood: 'Reflective',
      reflection:
        'Archived completed study sprints so my daily view only holds what matters this week.',
      gratitude: ['Completing what I started', 'Peaceful late-night rain'],
      achievements: ['Hit 6 consecutive active days'],
      createdAt: new Date(subDays(referenceDate, 6)).toISOString(),
      updatedAt: new Date(subDays(referenceDate, 6)).toISOString(),
    },
    {
      id: 'jour-10',
      date: toDateKey(subDays(referenceDate, 10)),
      title: 'Gentle low-energy day',
      mood: 'Tired',
      reflection:
        'Kept only the soft essentials today—tea and a short stretch. Honoring low-energy days kept consistency sustainable.',
      gratitude: ['Permission to rest early'],
      achievements: ['Protected sleep schedule'],
      createdAt: new Date(subDays(referenceDate, 10)).toISOString(),
      updatedAt: new Date(subDays(referenceDate, 10)).toISOString(),
    },
  ];

  const yesterdayKey = toDateKey(subDays(referenceDate, 1));
  const tomorrowKey = toDateKey(addDays(referenceDate, 1));

  const calendarEvents: CalendarEvent[] = [
    {
      id: 'evt-overdue-1',
      title: 'Submit Lab Signal Report draft',
      notes: 'Double check Bode plot labels before upload.',
      date: yesterdayKey,
      startTime: '17:00',
      kind: 'deadline',
      color: 'coral',
      completed: false,
      createdAt: new Date(subDays(referenceDate, 2)).toISOString(),
      updatedAt: new Date(subDays(referenceDate, 2)).toISOString(),
    },
    {
      id: 'evt-today-1',
      title: 'Teach students',
      notes: 'Walk through nodal analysis worked examples.',
      date: todayKey,
      startTime: '18:00',
      endTime: '19:00',
      kind: 'event',
      color: 'lavender',
      completed: false,
      createdAt: new Date(referenceDate).toISOString(),
      updatedAt: new Date(referenceDate).toISOString(),
    },
    {
      id: 'evt-tomorrow-1',
      title: 'Algorithm mock quiz deadline',
      notes: 'Timed 45-minute graph traversal set.',
      date: tomorrowKey,
      startTime: '11:00',
      kind: 'deadline',
      color: 'violet',
      completed: false,
      createdAt: new Date(referenceDate).toISOString(),
      updatedAt: new Date(referenceDate).toISOString(),
    },
  ];

  const goals: Goal[] = [
    {
      id: 'goal-circuits-mastery',
      title: 'Master Network Analysis & Transient Circuits',
      description: 'Build rock-solid intuition across Thevenin, Norton, and Laplace transforms.',
      horizon: 'short-term',
      category: 'Academics',
      skillDomain: 'Engineering',
      priority: 'high',
      status: 'active',
      deadline: toDateKey(addDays(referenceDate, 14)),
      targetValue: 20,
      currentValue: 11,
      unit: 'problem sets',
      personalReward: 'Evening ramen & cozy anime movie marathon',
      linkedHabitIds: ['hab-dsa-practice'],
      milestones: [
        {
          id: 'ms-circ-1',
          goalId: 'goal-circuits-mastery',
          title: 'Thevenin & Norton equivalent proofs',
          targetValue: 6,
          completed: true,
          completedAt: new Date(subDays(referenceDate, 5)).toISOString(),
          sortOrder: 0,
        },
        {
          id: 'ms-circ-2',
          goalId: 'goal-circuits-mastery',
          title: 'First-order RC / RL transient problems',
          targetValue: 12,
          completed: false,
          sortOrder: 1,
        },
        {
          id: 'ms-circ-3',
          goalId: 'goal-circuits-mastery',
          title: 'Full mock exam under timed conditions',
          targetValue: 20,
          completed: false,
          sortOrder: 2,
        },
      ],
      progressHistory: [
        {
          id: 'plog-1',
          date: toDateKey(subDays(referenceDate, 8)),
          delta: 6,
          totalAfter: 6,
          note: 'Completed DC theorems workbook',
        },
        {
          id: 'plog-2',
          date: toDateKey(subDays(referenceDate, 2)),
          delta: 5,
          totalAfter: 11,
          note: 'Worked through sinusoidal phasor problems',
        },
      ],
      createdAt: new Date(subDays(referenceDate, 10)).toISOString(),
      updatedAt: new Date(subDays(referenceDate, 2)).toISOString(),
    },
    {
      id: 'goal-dsa-sprint',
      title: 'Solve 50 Graph & DP Interview Problems',
      description: 'Steady daily coding clarity across trees, shortest paths, and memoization.',
      horizon: 'long-term',
      category: 'Coding and DSA',
      skillDomain: 'Technology',
      priority: 'medium',
      status: 'active',
      deadline: toDateKey(addDays(referenceDate, 35)),
      targetValue: 50,
      currentValue: 18,
      unit: 'problems',
      personalReward: 'Upgrade desk setup with violet keycaps',
      linkedHabitIds: ['hab-dsa-practice', 'hab-ai-papers'],
      milestones: [
        {
          id: 'ms-dsa-1',
          goalId: 'goal-dsa-sprint',
          title: 'Trees & BFS/DFS fundamentals',
          targetValue: 15,
          completed: true,
          completedAt: new Date(subDays(referenceDate, 4)).toISOString(),
          sortOrder: 0,
        },
        {
          id: 'ms-dsa-2',
          goalId: 'goal-dsa-sprint',
          title: 'Shortest paths & union-find suite',
          targetValue: 30,
          completed: false,
          sortOrder: 1,
        },
      ],
      progressHistory: [
        {
          id: 'plog-dsa-1',
          date: toDateKey(subDays(referenceDate, 4)),
          delta: 18,
          totalAfter: 18,
          note: 'Completed recursion & tree traversal block',
        },
      ],
      createdAt: new Date(subDays(referenceDate, 18)).toISOString(),
      updatedAt: new Date(subDays(referenceDate, 4)).toISOString(),
    },
  ];

  // Derive authentic XP, Bloom Coin ledger, & achievement rewards cleanly from sample records
  let xpEvents: XpEvent[] = [];
  let wallet = createEmptyWallet();
  let coinTransactions: CoinTransaction[] = [];
  const habitById = new Map(habits.map((h) => [h.id, h]));

  for (const c of completions) {
    const h = habitById.get(c.habitId);
    if (!h) continue;
    xpEvents = applyXpLedgerEvent(
      xpEvents,
      'habit_completion',
      `${c.habitId}:${c.date}`,
      mapCategoryToSkillDomain(h.category)
    ).nextEvents;
    const cRes = applyCoinLedgerReward(
      wallet,
      coinTransactions,
      'habit_completion',
      `${c.habitId}:${c.date}`,
      h.title
    );
    wallet = cRes.nextWallet;
    coinTransactions = cRes.nextTransactions;
  }

  for (const j of journalEntries) {
    xpEvents = applyXpLedgerEvent(
      xpEvents,
      'journal_entry',
      j.date,
      'Creativity'
    ).nextEvents;
    const cRes = applyCoinLedgerReward(
      wallet,
      coinTransactions,
      'journal_entry',
      j.date,
      j.title || 'Journal entry'
    );
    wallet = cRes.nextWallet;
    coinTransactions = cRes.nextTransactions;
  }

  for (const g of goals) {
    for (const ms of g.milestones) {
      if (ms.completed) {
        xpEvents = applyXpLedgerEvent(
          xpEvents,
          'milestone_completion',
          ms.id,
          g.skillDomain
        ).nextEvents;
        const cRes = applyCoinLedgerReward(
          wallet,
          coinTransactions,
          'milestone_completion',
          ms.id,
          ms.title
        );
        wallet = cRes.nextWallet;
        coinTransactions = cRes.nextTransactions;
      }
    }
  }

  const totals = recomputeXpTotalsFromLedger(xpEvents);
  const baseProg = createDefaultCompanionProgression();
  const evalRes = evaluateAchievementProgress(
    {
      habits,
      completions,
      focusSessions: [],
      journalEntries,
      goals,
    },
    totals.level,
    baseProg.unlockedAchievementKeys,
    baseProg.unlockedItemIds
  );

  const companionProgression: CompanionProgression = {
    ...baseProg,
    totalXp: totals.totalXp,
    level: totals.level,
    skillXp: totals.skillXp,
    unlockedAchievementKeys: evalRes.nextUnlockedKeys,
    unlockedItemIds: evalRes.nextUnlockedItems,
  };

  const inventory = createStarterInventoryItems(companionProgression.unlockedItemIds);

  return {
    profile,
    habits,
    completions,
    journalEntries,
    calendarEvents,
    goals,
    xpEvents,
    companionProgression,
    gameScores: [],
    wallet,
    coinTransactions,
    inventory,
    shopCatalog: DEFAULT_SHOP_CATALOG,
  };
}
