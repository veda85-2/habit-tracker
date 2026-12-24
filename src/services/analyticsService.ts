import { endOfMonth, format, startOfMonth, subDays } from 'date-fns';
import {
  HABIT_CATEGORIES,
  type CategoryBreakdownItem,
  type DaySummary,
  type Habit,
  type HabitAnalyticsItem,
  type HabitCompletion,
} from '../types';
import {
  clampEndDateToToday,
  getDateRangeKeys,
  getEffectiveArchiveCutoff,
  getTodayKey,
  isFutureDateKey,
  isHabitScheduledOnDate,
  isTodayDateKey,
  toDateKey,
} from '../utils/date';

export function buildCompletionLookup(completions: HabitCompletion[]): Set<string> {
  const set = new Set<string>();
  for (const c of completions) {
    set.add(`${c.habitId}::${c.date}`);
  }
  return set;
}

export function isHabitCompletedOnDate(
  lookup: Set<string>,
  habitId: string,
  dateKey: string
): boolean {
  return lookup.has(`${habitId}::${dateKey}`);
}

export function getScheduledHabitsForDate(
  habits: Habit[],
  dateKey: string,
  referenceDate: Date = new Date()
): Habit[] {
  return habits.filter((habit) => isHabitScheduledOnDate(habit, dateKey, referenceDate));
}

/**
 * Returns habits active on `dateKey` plus (for past pre-archival dates only) any habit with a recorded
 * completion on `dateKey` so historical completions before archival remain preserved without ever
 * reintroducing archived habits onto today's calendar, future dates, or post-archival dates.
 */
export function getHabitsForDateWithHistory(
  habits: Habit[],
  lookup: Set<string>,
  dateKey: string,
  referenceDate: Date = new Date()
): Habit[] {
  const isFuture = isFutureDateKey(dateKey, referenceDate);
  const todayKey = getTodayKey(referenceDate);
  return habits.filter((habit) => {
    const archiveCutoff = getEffectiveArchiveCutoff(habit, referenceDate);
    if (archiveCutoff !== null && (dateKey >= archiveCutoff || dateKey >= todayKey)) {
      return false;
    }
    return (
      isHabitScheduledOnDate(habit, dateKey, referenceDate) ||
      (!isFuture && lookup.has(`${habit.id}::${dateKey}`))
    );
  });
}

export function getDaySummary(
  habits: Habit[],
  completions: HabitCompletion[],
  dateKey: string,
  referenceDate: Date = new Date(),
  lookupOverride?: Set<string>
): DaySummary {
  const lookup = lookupOverride ?? buildCompletionLookup(completions);
  const isFuture = isFutureDateKey(dateKey, referenceDate);
  const isToday = isTodayDateKey(dateKey, referenceDate);
  const relevantHabits = getHabitsForDateWithHistory(
    habits,
    lookup,
    dateKey,
    referenceDate
  );

  let completedCount = 0;
  if (!isFuture) {
    for (const habit of relevantHabits) {
      if (lookup.has(`${habit.id}::${dateKey}`)) {
        completedCount += 1;
      }
    }
  }

  const scheduledCount = relevantHabits.length;
  const completionRate =
    isFuture || scheduledCount === 0
      ? 0
      : Math.round((completedCount / scheduledCount) * 100);

  return {
    date: dateKey,
    scheduledCount,
    completedCount,
    completionRate,
    isFuture,
    isToday,
  };
}

/**
 * Calculates current and longest consistency streaks for an individual habit.
 * Scheduled weekdays and startDate are strictly respected; future dates never count as missed.
 */
export function calculateHabitStreaks(
  habit: Habit,
  lookup: Set<string>,
  referenceDate: Date = new Date()
): {
  currentStreak: number;
  longestStreak: number;
  scheduledDays: number;
  completedDays: number;
  completionRate: number;
} {
  const todayKey = getTodayKey(referenceDate);
  if (habit.startDate > todayKey) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      scheduledDays: 0,
      completedDays: 0,
      completionRate: 0,
    };
  }

  const effectiveArchiveDate = getEffectiveArchiveCutoff(habit, referenceDate);
  const endDateKey =
    effectiveArchiveDate && effectiveArchiveDate <= todayKey
      ? toDateKey(subDays(new Date(`${effectiveArchiveDate}T00:00:00`), 1))
      : todayKey;

  if (endDateKey < habit.startDate) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      scheduledDays: 0,
      completedDays: 0,
      completionRate: 0,
    };
  }

  const allKeys = getDateRangeKeys(habit.startDate, endDateKey);
  const scheduledKeys = allKeys.filter((key) => isHabitScheduledOnDate(habit, key));

  let scheduledDays = 0;
  let completedDays = 0;
  let running = 0;
  let longestStreak = 0;

  for (const key of scheduledKeys) {
    scheduledDays += 1;
    const done = lookup.has(`${habit.id}::${key}`);
    if (done) {
      completedDays += 1;
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      // Allow today to still be in progress without breaking yesterday's earned streak
      if (key === todayKey) {
        continue;
      }
      running = 0;
    }
  }

  // Current streak walks backwards from the end of scheduledKeys,
  // giving today a grace window if it is still incomplete.
  let currentStreak = 0;
  for (let i = scheduledKeys.length - 1; i >= 0; i--) {
    const key = scheduledKeys[i]!;
    const done = lookup.has(`${habit.id}::${key}`);
    if (done) {
      currentStreak += 1;
    } else if (key === todayKey) {
      continue;
    } else {
      break;
    }
  }

  const completionRate =
    scheduledDays === 0 ? 0 : Math.round((completedDays / scheduledDays) * 100);

  return {
    currentStreak,
    longestStreak,
    scheduledDays,
    completedDays,
    completionRate,
  };
}

/**
 * Overall daily consistency streak across all scheduled habits:
 * A scheduled day counts if at least one scheduled habit was completed on that date.
 * Unscheduled rest days do not break the streak, and today stays gentle while in progress.
 */
export function calculateOverallStreaks(
  habits: Habit[],
  completions: HabitCompletion[],
  referenceDate: Date = new Date()
): { currentStreak: number; longestStreak: number; perfectDays: number } {
  if (habits.length === 0) {
    return { currentStreak: 0, longestStreak: 0, perfectDays: 0 };
  }

  const todayKey = getTodayKey(referenceDate);
  const earliestStart = habits.reduce(
    (min, h) => (h.startDate < min ? h.startDate : min),
    todayKey
  );

  if (earliestStart > todayKey) {
    return { currentStreak: 0, longestStreak: 0, perfectDays: 0 };
  }

  const lookup = buildCompletionLookup(completions);
  const dateKeys = getDateRangeKeys(earliestStart, todayKey);

  const scheduledDayFlags: { date: string; hasCompletion: boolean; isPerfect: boolean }[] = [];
  let perfectDays = 0;

  for (const key of dateKeys) {
    const summary = getDaySummary(habits, completions, key, referenceDate, lookup);
    if (summary.scheduledCount === 0) continue;
    const isPerfect = summary.completedCount === summary.scheduledCount;
    if (isPerfect) perfectDays += 1;
    scheduledDayFlags.push({
      date: key,
      hasCompletion: summary.completedCount > 0,
      isPerfect,
    });
  }

  let longestStreak = 0;
  let run = 0;
  for (const day of scheduledDayFlags) {
    if (day.hasCompletion) {
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else if (day.date === todayKey) {
      continue;
    } else {
      run = 0;
    }
  }

  let currentStreak = 0;
  for (let i = scheduledDayFlags.length - 1; i >= 0; i--) {
    const day = scheduledDayFlags[i]!;
    if (day.hasCompletion) {
      currentStreak += 1;
    } else if (day.date === todayKey) {
      continue;
    } else {
      break;
    }
  }

  return { currentStreak, longestStreak, perfectDays };
}

export function getWeeklyTrendData(
  habits: Habit[],
  completions: HabitCompletion[],
  weekDates: Date[],
  referenceDate: Date = new Date()
): Array<{
  date: string;
  label: string;
  fullDate: string;
  completionRate: number;
  completedCount: number;
  scheduledCount: number;
  isFuture: boolean;
}> {
  const lookup = buildCompletionLookup(completions);
  return weekDates.map((d) => {
    const key = toDateKey(d);
    const summary = getDaySummary(habits, completions, key, referenceDate, lookup);
    return {
      date: key,
      label: format(d, 'EEE'),
      fullDate: format(d, 'MMM d'),
      completionRate: summary.completionRate,
      completedCount: summary.completedCount,
      scheduledCount: summary.scheduledCount,
      isFuture: summary.isFuture,
    };
  });
}

export function getRecentDaysTrend(
  habits: Habit[],
  completions: HabitCompletion[],
  daysCount: number,
  referenceDate: Date = new Date()
): Array<{
  date: string;
  label: string;
  completionRate: number;
  completedCount: number;
  scheduledCount: number;
}> {
  const lookup = buildCompletionLookup(completions);
  const todayKey = getTodayKey(referenceDate);
  const startKey = toDateKey(subDays(referenceDate, daysCount - 1));
  const keys = getDateRangeKeys(startKey, todayKey);

  return keys.map((key) => {
    const summary = getDaySummary(habits, completions, key, referenceDate, lookup);
    return {
      date: key,
      label: format(new Date(`${key}T00:00:00`), 'MMM d'),
      completionRate: summary.completionRate,
      completedCount: summary.completedCount,
      scheduledCount: summary.scheduledCount,
    };
  });
}

export function getMonthStatistics(
  habits: Habit[],
  completions: HabitCompletion[],
  monthDate: Date,
  referenceDate: Date = new Date()
): {
  totalScheduled: number;
  totalCompleted: number;
  completionRate: number;
  perfectDays: number;
  activeDaysCount: number;
  bestStreakInMonth: number;
} {
  const lookup = buildCompletionLookup(completions);
  const monthStartKey = toDateKey(startOfMonth(monthDate));
  const monthEndKey = clampEndDateToToday(toDateKey(endOfMonth(monthDate)), referenceDate);

  if (monthEndKey < monthStartKey) {
    return {
      totalScheduled: 0,
      totalCompleted: 0,
      completionRate: 0,
      perfectDays: 0,
      activeDaysCount: 0,
      bestStreakInMonth: 0,
    };
  }

  const keys = getDateRangeKeys(monthStartKey, monthEndKey);
  let totalScheduled = 0;
  let totalCompleted = 0;
  let perfectDays = 0;
  let activeDaysCount = 0;
  let bestStreakInMonth = 0;
  let run = 0;

  for (const key of keys) {
    const summary = getDaySummary(habits, completions, key, referenceDate, lookup);
    if (summary.scheduledCount === 0) continue;
    totalScheduled += summary.scheduledCount;
    totalCompleted += summary.completedCount;
    if (summary.completedCount > 0) {
      activeDaysCount += 1;
      run += 1;
      if (run > bestStreakInMonth) bestStreakInMonth = run;
    } else {
      run = 0;
    }
    if (summary.completedCount === summary.scheduledCount) {
      perfectDays += 1;
    }
  }

  const completionRate =
    totalScheduled === 0 ? 0 : Math.round((totalCompleted / totalScheduled) * 100);

  return {
    totalScheduled,
    totalCompleted,
    completionRate,
    perfectDays,
    activeDaysCount,
    bestStreakInMonth,
  };
}

export function getHabitAnalyticsList(
  habits: Habit[],
  completions: HabitCompletion[],
  referenceDate: Date = new Date()
): HabitAnalyticsItem[] {
  const lookup = buildCompletionLookup(completions);
  return habits
    .map((habit) => {
      const stats = calculateHabitStreaks(habit, lookup, referenceDate);
      return {
        habit,
        ...stats,
      };
    })
    .sort((a, b) => b.completionRate - a.completionRate || b.completedDays - a.completedDays);
}

export function getCategoryBreakdown(
  habits: Habit[],
  completions: HabitCompletion[],
  referenceDate: Date = new Date()
): CategoryBreakdownItem[] {
  const lookup = buildCompletionLookup(completions);
  const items: CategoryBreakdownItem[] = [];

  for (const category of HABIT_CATEGORIES) {
    const catHabits = habits.filter((h) => h.category === category);
    if (catHabits.length === 0) continue;

    let scheduledCount = 0;
    let completedCount = 0;

    for (const habit of catHabits) {
      const stats = calculateHabitStreaks(habit, lookup, referenceDate);
      scheduledCount += stats.scheduledDays;
      completedCount += stats.completedDays;
    }

    items.push({
      category,
      habitCount: catHabits.length,
      scheduledCount,
      completedCount,
      completionRate:
        scheduledCount === 0 ? 0 : Math.round((completedCount / scheduledCount) * 100),
    });
  }

  return items.sort((a, b) => b.completionRate - a.completionRate);
}
