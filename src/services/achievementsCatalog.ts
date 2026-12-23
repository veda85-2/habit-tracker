import type {
  FocusSessionRecord,
  Goal,
  Habit,
  HabitCompletion,
  JournalEntry,
} from '../types';
import { COMPANION_OUTFIT_CATALOG } from './roomCatalog';

export interface AchievementRuleDefinition {
  key: string;
  title: string;
  description: string;
  thresholdLabel: string;
  thresholdTarget: number;
  rewardItemId: string;
  rewardItemName: string;
  measureProgress: (ctx: AchievementMetricContext) => number;
}

export interface AchievementMetricContext {
  habits: Habit[];
  completions: HabitCompletion[];
  focusSessions: FocusSessionRecord[];
  journalEntries: JournalEntry[];
  goals: Goal[];
}

function countCodingSessionsAndProblems(ctx: AchievementMetricContext): {
  sessionsCount: number;
  problemsCount: number;
} {
  const codingHabitIds = new Set(
    ctx.habits
      .filter((h) => h.category === 'Coding and DSA' || h.category === 'AI Engineering')
      .map((h) => h.id)
  );
  const codingCompletions = ctx.completions.filter((c) => codingHabitIds.has(c.habitId)).length;
  const codingFocusCount = ctx.focusSessions.filter(
    (s) => s.phase === 'focus' && s.habitId && codingHabitIds.has(s.habitId)
  ).length;
  return {
    sessionsCount: codingFocusCount + codingCompletions,
    problemsCount: codingCompletions,
  };
}

function countDistinctFitnessDays(ctx: AchievementMetricContext): number {
  const fitnessHabitIds = new Set(
    ctx.habits.filter((h) => h.category === 'Health and Fitness').map((h) => h.id)
  );
  const uniqueDates = new Set<string>();
  for (const c of ctx.completions) {
    if (fitnessHabitIds.has(c.habitId)) uniqueDates.add(c.date);
  }
  return uniqueDates.size;
}

function countFocusHours(ctx: AchievementMetricContext): number {
  const totalMinutes = ctx.focusSessions
    .filter((s) => s.phase === 'focus')
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  return Math.floor(totalMinutes / 60);
}

/**
 * Configurable real-activity achievement threshold rules.
 * Rewards unlock strictly from recorded user activity or completed goals/milestones.
 */
export const ACHIEVEMENT_RULES: AchievementRuleDefinition[] = [
  {
    key: 'coding-10-sessions',
    title: 'Keystroke Rhythm',
    description: 'Complete 10 Coding & AI study check-ins or focus sessions.',
    thresholdLabel: '10 sessions',
    thresholdTarget: 10,
    rewardItemId: 'item-mech-keyboard',
    rewardItemName: 'Mechanical Keyboard',
    measureProgress: (ctx) => countCodingSessionsAndProblems(ctx).sessionsCount,
  },
  {
    key: 'coding-50-problems',
    title: 'Algorithm Architect',
    description: 'Complete 50 Coding & AI Engineering check-ins.',
    thresholdLabel: '50 completions',
    thresholdTarget: 50,
    rewardItemId: 'item-dual-monitors',
    rewardItemName: 'Dual-Monitor Battlestation',
    measureProgress: (ctx) => countCodingSessionsAndProblems(ctx).problemsCount,
  },
  {
    key: 'electronics-project',
    title: 'Circuit Builder',
    description: 'Complete an Engineering goal or milestone in My Journey.',
    thresholdLabel: '1 project',
    thresholdTarget: 1,
    rewardItemId: 'item-workbench',
    rewardItemName: 'Electronics Workbench',
    measureProgress: (ctx) =>
      ctx.goals.filter(
        (g) =>
          (g.skillDomain === 'Engineering' || g.category === 'Coding and DSA') &&
          (g.status === 'completed' || g.milestones.some((m) => m.completed))
      ).length,
  },
  {
    key: 'completed-book-goal',
    title: 'Annotated Shelf',
    description: 'Complete an Academics goal or learning milestone.',
    thresholdLabel: '1 goal/milestone',
    thresholdTarget: 1,
    rewardItemId: 'item-bookshelf-decor',
    rewardItemName: 'Botanical Shelf Collection',
    measureProgress: (ctx) =>
      ctx.goals.filter(
        (g) =>
          (g.category === 'Academics' || g.skillDomain === 'Academics') &&
          (g.status === 'completed' || g.milestones.some((m) => m.completed))
      ).length,
  },
  {
    key: 'exercise-7-days',
    title: 'Steady Motion',
    description: 'Record 7 days of Health & Fitness habits.',
    thresholdLabel: '7 days',
    thresholdTarget: 7,
    rewardItemId: 'item-yoga-mat',
    rewardItemName: 'Violet Yoga Mat',
    measureProgress: countDistinctFitnessDays,
  },
  {
    key: 'internship-achievement',
    title: 'Milestone Trophy',
    description: 'Complete a Business, Career, or Entrepreneurship goal or milestone.',
    thresholdLabel: '1 milestone',
    thresholdTarget: 1,
    rewardItemId: 'item-trophy',
    rewardItemName: 'Starlight Award Trophy',
    measureProgress: (ctx) =>
      ctx.goals.filter(
        (g) =>
          (g.category === 'Business and Finance' ||
            g.category === 'Communication' ||
            g.skillDomain === 'Entrepreneurship') &&
          (g.status === 'completed' || g.milestones.some((m) => m.completed))
      ).length,
  },
  {
    key: 'journal-30-entries',
    title: 'Storykeeper',
    description: 'Write 30 personal reflection pages in your Journal.',
    thresholdLabel: '30 entries',
    thresholdTarget: 30,
    rewardItemId: 'item-gilded-diary',
    rewardItemName: 'Keepsake Gilded Diary',
    measureProgress: (ctx) => ctx.journalEntries.length,
  },
  {
    key: 'focus-100-hours',
    title: 'Deep Focus Constellation',
    description: 'Accumulate 100 recorded Focus hours.',
    thresholdLabel: '100 hours',
    thresholdTarget: 100,
    rewardItemId: 'item-starlight-halo',
    rewardItemName: 'Observatory Fairy Lights',
    measureProgress: countFocusHours,
  },
];

export function evaluateAchievementProgress(
  ctx: AchievementMetricContext,
  level: number,
  previouslyUnlockedKeys: string[],
  previouslyUnlockedItems: string[]
): {
  nextUnlockedKeys: string[];
  nextUnlockedItems: string[];
  newlyUnlockedTitles: string[];
  ruleStates: Array<{
    rule: AchievementRuleDefinition;
    current: number;
    unlocked: boolean;
    percent: number;
  }>;
} {
  const keySet = new Set(previouslyUnlockedKeys);
  const itemSet = new Set(previouslyUnlockedItems);
  const newlyUnlockedTitles: string[] = [];

  for (const outfit of COMPANION_OUTFIT_CATALOG) {
    if (level >= outfit.unlockLevel) {
      itemSet.add(outfit.id);
    }
  }

  const ruleStates = ACHIEVEMENT_RULES.map((rule) => {
    const raw = rule.measureProgress(ctx);
    const current = Math.min(rule.thresholdTarget, Math.max(0, raw));
    const earnedNow = raw >= rule.thresholdTarget;
    const unlocked = earnedNow || keySet.has(rule.key);

    if (unlocked) {
      if (!keySet.has(rule.key)) {
        keySet.add(rule.key);
        newlyUnlockedTitles.push(`${rule.title} — ${rule.rewardItemName}`);
      }
      itemSet.add(rule.rewardItemId);
    }

    return {
      rule,
      current,
      unlocked,
      percent: Math.min(100, Math.round((current / rule.thresholdTarget) * 100)),
    };
  });

  return {
    nextUnlockedKeys: Array.from(keySet),
    nextUnlockedItems: Array.from(itemSet),
    newlyUnlockedTitles,
    ruleStates,
  };
}
