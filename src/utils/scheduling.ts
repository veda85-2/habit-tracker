import type { CalendarEvent, Habit, TimeOfDay } from '../types';
import { TIME_OF_DAY_OPTIONS } from '../types';

export function formatClockLabel(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function normalizeHabitTitle(title: string): string {
  return title.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function findDuplicateActiveHabit(
  habits: Habit[],
  title: string,
  ignoreHabitId?: string
): Habit | undefined {
  const target = normalizeHabitTitle(title);
  if (!target) return undefined;
  return habits.find(
    (h) => !h.archived && h.id !== ignoreHabitId && normalizeHabitTitle(h.title) === target
  );
}

/**
 * Default chronological anchor for habits that specify only a preferred time-of-day
 * without a specific clock time, preserving Morning -> Afternoon -> Evening -> Anytime order.
 */
export function getTimeOfDayDefaultClock(timeOfDay: TimeOfDay): string {
  switch (timeOfDay) {
    case 'Morning':
      return '08:30';
    case 'Afternoon':
      return '13:30';
    case 'Evening':
      return '18:30';
    case 'Anytime':
    default:
      return '23:50';
  }
}

export function getHabitChronologicalKey(habit: Habit): string {
  if (habit.scheduledTime) return habit.scheduledTime;
  return getTimeOfDayDefaultClock(habit.timeOfDay);
}

export function compareHabitsChronologically(a: Habit, b: Habit): number {
  const timeCmp = getHabitChronologicalKey(a).localeCompare(getHabitChronologicalKey(b));
  if (timeCmp !== 0) return timeCmp;
  const aTimed = a.scheduledTime ? 0 : 1;
  const bTimed = b.scheduledTime ? 0 : 1;
  if (aTimed !== bTimed) return aTimed - bTimed;
  const slotCmp =
    TIME_OF_DAY_OPTIONS.indexOf(a.timeOfDay) - TIME_OF_DAY_OPTIONS.indexOf(b.timeOfDay);
  if (slotCmp !== 0) return slotCmp;
  return a.title.localeCompare(b.title);
}

export function getCalendarEventSortKey(event: CalendarEvent): string {
  if (event.startTime) return event.startTime;
  return event.kind === 'deadline' ? '23:59' : '08:00';
}

export type TimelinePeriod = 'Morning' | 'Afternoon' | 'Evening' | 'Anytime';

/**
 * Assigns a timeline activity (habit or calendar event) to a clear time-of-day group.
 */
export function getTimelinePeriodBucket(
  sortTime: string,
  timeOfDay?: TimeOfDay,
  isUntimed?: boolean
): TimelinePeriod {
  if (isUntimed) {
    if (timeOfDay === 'Morning' || timeOfDay === 'Afternoon' || timeOfDay === 'Evening') {
      return timeOfDay;
    }
    return 'Anytime';
  }
  if (sortTime < '12:00') return 'Morning';
  if (sortTime < '17:00') return 'Afternoon';
  if (sortTime >= '23:45') return 'Anytime';
  return 'Evening';
}

/**
 * Determines whether an incomplete habit scheduled for today has passed its window
 * according to the user's current local HH:mm time.
 */
export function isHabitOverdueToday(habit: Habit, currentTimeHHmm: string): boolean {
  if (habit.scheduledTime) {
    return habit.scheduledTime < currentTimeHHmm;
  }
  if (habit.timeOfDay === 'Morning') {
    return currentTimeHHmm >= '12:00';
  }
  if (habit.timeOfDay === 'Afternoon') {
    return currentTimeHHmm >= '17:00';
  }
  return false;
}

export function isCalendarEventOverdueToday(
  event: CalendarEvent,
  currentTimeHHmm: string
): boolean {
  if (!event.startTime) return false;
  return event.startTime < currentTimeHHmm;
}

export interface DashboardHighlightTask {
  title: string;
  time: string;
  habitId?: string;
  isOverdue: boolean;
  overdueCount: number;
}

/**
 * Selects the hero focus task from today's incomplete habits & events using live local time.
 * Always prioritizes upcoming items (>= currentTimeHHmm) before falling back to overdue items.
 */
export function selectDashboardHighlightTask(
  pendingHabits: Habit[],
  todayEvents: CalendarEvent[],
  currentTimeHHmm: string
): DashboardHighlightTask | null {
  interface Candidate {
    title: string;
    time: string;
    sortKey: string;
    habitId?: string;
    isOverdue: boolean;
    isAnytime: boolean;
  }

  const habitCandidates: Candidate[] = pendingHabits.map((h) => ({
    title: h.title,
    time: getHabitScheduleLabel(h),
    sortKey: getHabitChronologicalKey(h),
    habitId: h.id,
    isOverdue: isHabitOverdueToday(h, currentTimeHHmm),
    isAnytime: !h.scheduledTime && h.timeOfDay === 'Anytime',
  }));

  const eventCandidates: Candidate[] = todayEvents
    .filter((e) => !e.completed)
    .map((e) => ({
      title: e.title,
      time: e.startTime ? formatClockLabel(e.startTime) : e.kind === 'deadline' ? 'Deadline today' : 'Today',
      sortKey: getCalendarEventSortKey(e),
      habitId: e.linkedHabitId,
      isOverdue: isCalendarEventOverdueToday(e, currentTimeHHmm),
      isAnytime: !e.startTime,
    }));

  const all = [...habitCandidates, ...eventCandidates];
  if (all.length === 0) return null;

  const upcomingTimed = all
    .filter((c) => !c.isOverdue && !c.isAnytime)
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  const upcomingFlexible = all
    .filter((c) => !c.isOverdue && c.isAnytime)
    .sort((a, b) => a.title.localeCompare(b.title));

  const overdueItems = all
    .filter((c) => c.isOverdue)
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  const chosen = upcomingTimed[0] ?? upcomingFlexible[0] ?? overdueItems[0];
  if (!chosen) return null;

  return {
    title: chosen.title,
    time: chosen.time,
    habitId: chosen.habitId,
    isOverdue: chosen.isOverdue,
    overdueCount: overdueItems.length,
  };
}

/**
 * Preferred schedule label (never conflated with reminder bell time).
 */
export function getHabitScheduleLabel(habit: Habit): string {
  if (habit.scheduledTime) {
    return `${formatClockLabel(habit.scheduledTime)} · ${habit.timeOfDay}`;
  }
  return habit.timeOfDay;
}

/**
 * Exact reminder notification time when enabled, distinct from preferred time-of-day.
 */
export function getHabitReminderTimeLabel(habit: Habit): string | null {
  if (!habit.reminder?.enabled || habit.archived) return null;
  return formatClockLabel(habit.reminder.time);
}
