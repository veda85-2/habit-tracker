import { differenceInCalendarDays, startOfDay } from 'date-fns';
import {
  SKILL_DOMAINS,
  type Goal,
  type HabitCategory,
  type SkillDomain,
  type XpEvent,
  type XpSourceType,
} from '../types';
import { fromDateKey } from '../utils/date';

export const XP_AWARD_TABLE: Record<XpSourceType, number> = {
  habit_completion: 10,
  focus_session: 20,
  journal_entry: 10,
  milestone_completion: 50,
  goal_completion: 100,
};

export function createEmptySkillXpMap(): Record<SkillDomain, number> {
  return {
    Academics: 0,
    Engineering: 0,
    Technology: 0,
    Communication: 0,
    Creativity: 0,
    Discipline: 0,
    Wellbeing: 0,
    Entrepreneurship: 0,
  };
}

export function mapCategoryToSkillDomain(category: HabitCategory): SkillDomain {
  switch (category) {
    case 'Academics':
      return 'Academics';
    case 'Coding and DSA':
      return 'Engineering';
    case 'AI Engineering':
      return 'Technology';
    case 'Health and Fitness':
      return 'Wellbeing';
    case 'Business and Finance':
      return 'Entrepreneurship';
    case 'Communication':
      return 'Communication';
    case 'Daily Curiosity Lab':
      return 'Creativity';
    case 'Personal Development':
    case 'Custom':
    default:
      return 'Discipline';
  }
}

export interface LevelProgressInfo {
  level: number;
  totalXp: number;
  currentLevelFloorXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  progressPercent: number;
}

/**
 * Deterministic level curve: advancing from level L to L+1 requires 100 * L XP.
 * Mirrors PostgreSQL `recompute_companion_xp_totals` identically.
 */
export function calculateLevelProgress(totalXpRaw: number): LevelProgressInfo {
  const totalXp = Math.max(0, Math.floor(totalXpRaw));
  let level = 1;
  let floorXp = 0;
  let nextThreshold = 100;

  while (totalXp >= nextThreshold && level < 50) {
    floorXp = nextThreshold;
    level += 1;
    nextThreshold += level * 100;
  }

  const span = Math.max(100, nextThreshold - floorXp);
  const xpIntoLevel = Math.max(0, totalXp - floorXp);
  const progressPercent = Math.min(100, Math.round((xpIntoLevel / span) * 100));

  return {
    level,
    totalXp,
    currentLevelFloorXp: floorXp,
    nextLevelXp: nextThreshold,
    xpIntoLevel,
    xpNeededForNext: Math.max(0, nextThreshold - totalXp),
    progressPercent,
  };
}

export function recomputeXpTotalsFromLedger(events: XpEvent[]): {
  totalXp: number;
  level: number;
  skillXp: Record<SkillDomain, number>;
} {
  let totalXp = 0;
  const skillXp = createEmptySkillXpMap();

  for (const ev of events) {
    if (ev.revoked) continue;
    totalXp += ev.xpAmount;
    const domain = SKILL_DOMAINS.includes(ev.skillDomain)
      ? ev.skillDomain
      : 'Discipline';
    skillXp[domain] += ev.xpAmount;
  }

  const info = calculateLevelProgress(totalXp);
  return {
    totalXp: info.totalXp,
    level: info.level,
    skillXp,
  };
}

/**
 * Idempotently grants an XP event keyed by `(sourceType, sourceKey)`.
 * Repeated clicking/toggling of the same item cannot farm duplicate XP.
 */
export function applyXpLedgerEvent(
  events: XpEvent[],
  sourceType: XpSourceType,
  sourceKey: string,
  skillDomain: SkillDomain
): { nextEvents: XpEvent[]; awardedNow: boolean; xpDelta: number } {
  const existingIdx = events.findIndex(
    (e) => e.sourceType === sourceType && e.sourceKey === sourceKey
  );
  const xpAmount = XP_AWARD_TABLE[sourceType];

  if (existingIdx >= 0) {
    const existing = events[existingIdx]!;
    if (!existing.revoked) {
      return { nextEvents: events, awardedNow: false, xpDelta: 0 };
    }
    const nextEvents = events.map((e, idx) =>
      idx === existingIdx ? { ...e, revoked: false, skillDomain } : e
    );
    return { nextEvents, awardedNow: true, xpDelta: existing.xpAmount };
  }

  const created: XpEvent = {
    id: `xp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sourceType,
    sourceKey,
    xpAmount,
    skillDomain,
    revoked: false,
    createdAt: new Date().toISOString(),
  };

  return {
    nextEvents: [created, ...events],
    awardedNow: true,
    xpDelta: xpAmount,
  };
}

/**
 * Consistently revokes an XP event when a user undoes a completion or milestone.
 */
export function revokeXpLedgerEvent(
  events: XpEvent[],
  sourceType: XpSourceType,
  sourceKey: string
): { nextEvents: XpEvent[]; revokedNow: boolean; xpDeducted: number } {
  const existing = events.find(
    (e) => e.sourceType === sourceType && e.sourceKey === sourceKey && !e.revoked
  );
  if (!existing) {
    return { nextEvents: events, revokedNow: false, xpDeducted: 0 };
  }

  const nextEvents = events.map((e) =>
    e.id === existing.id ? { ...e, revoked: true } : e
  );
  return {
    nextEvents,
    revokedNow: true,
    xpDeducted: existing.xpAmount,
  };
}

export interface GoalMetricsSummary {
  percent: number;
  remainingValue: number;
  milestonesCompleted: number;
  milestonesTotal: number;
  daysLeft: number | null;
  isOverdue: boolean;
  requiredDailyEffort: number | null;
  requiredDailyLabel: string | null;
}

export function calculateGoalProgressStats(
  goal: Goal,
  referenceDate: Date = new Date()
): GoalMetricsSummary {
  const target = Math.max(1, goal.targetValue);
  const current = Math.max(0, Math.min(target, goal.currentValue));
  const percent =
    goal.status === 'completed'
      ? 100
      : Math.min(100, Math.round((current / target) * 100));
  const remainingValue = Math.max(0, Math.round((target - current) * 100) / 100);

  const milestonesTotal = goal.milestones.length;
  const milestonesCompleted = goal.milestones.filter((m) => m.completed).length;

  let daysLeft: number | null = null;
  let isOverdue = false;
  let requiredDailyEffort: number | null = null;
  let requiredDailyLabel: string | null = null;

  if (goal.deadline) {
    const today = startOfDay(referenceDate);
    const due = fromDateKey(goal.deadline);
    daysLeft = differenceInCalendarDays(due, today);
    if (daysLeft < 0 && goal.status !== 'completed') {
      isOverdue = true;
    }

    if (remainingValue > 0 && goal.status === 'active') {
      const divisorDays = Math.max(1, daysLeft + 1);
      requiredDailyEffort = Math.round((remainingValue / divisorDays) * 10) / 10;
      requiredDailyLabel = isOverdue
        ? `${remainingValue} ${goal.unit} remaining`
        : `${requiredDailyEffort} ${goal.unit}/day`;
    }
  }

  return {
    percent,
    remainingValue,
    milestonesCompleted,
    milestonesTotal,
    daysLeft,
    isOverdue,
    requiredDailyEffort,
    requiredDailyLabel,
  };
}
