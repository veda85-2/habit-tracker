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
