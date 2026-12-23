import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isSameDay,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
} from 'date-fns';
import type { Habit, Weekday } from '../types';

export function getTodayKey(now: Date = new Date()): string {
  return format(now, 'yyyy-MM-dd');
}

export function toDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function fromDateKey(dateKey: string): Date {
  return startOfDay(parseISO(dateKey));
}

export function isFutureDateKey(dateKey: string, referenceDate: Date = new Date()): boolean {
  const target = fromDateKey(dateKey);
  const today = startOfDay(referenceDate);
  return isAfter(target, today);
}

export function isTodayDateKey(dateKey: string, referenceDate: Date = new Date()): boolean {
  return isSameDay(fromDateKey(dateKey), referenceDate);
}

export function getTimeOfDayGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getWeekDays(referenceDate: Date = new Date()): Date[] {
  const start = startOfWeek(referenceDate, { weekStartsOn: 1 }); // Monday first for planner feel
  const end = endOfWeek(referenceDate, { weekStartsOn: 1 });
  return eachDayOfInterval({ start, end });
}

export function getMonthCalendarGrid(monthDate: Date): Date[] {
  const monthStart = startOfMonth(monthDate);
  const monthEnd = endOfMonth(monthDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  return eachDayOfInterval({ start: gridStart, end: gridEnd });
}

export function getWeekdayIndex(date: Date): Weekday {
  return date.getDay() as Weekday;
}

export const WEEKDAY_SHORT_LABELS: { value: Weekday; short: string; single: string; full: string }[] = [
  { value: 1, short: 'Mon', single: 'M', full: 'Monday' },
  { value: 2, short: 'Tue', single: 'T', full: 'Tuesday' },
  { value: 3, short: 'Wed', single: 'W', full: 'Wednesday' },
  { value: 4, short: 'Thu', single: 'T', full: 'Thursday' },
  { value: 5, short: 'Fri', single: 'F', full: 'Friday' },
  { value: 6, short: 'Sat', single: 'S', full: 'Saturday' },
  { value: 0, short: 'Sun', single: 'S', full: 'Sunday' },
];

/**
 * Determines whether a habit is scheduled on a given yyyy-MM-dd date.
 * Strictly respects startDate and archivedAt so historical and future analytics remain honest.
 */
export function isHabitScheduledOnDate(habit: Habit, dateKey: string): boolean {
  if (dateKey < habit.startDate) {
    return false;
  }
  if (habit.archived && habit.archivedAt && dateKey >= habit.archivedAt) {
    return false;
  }
  if (habit.frequency === 'daily') {
    return true;
  }
  const dayIndex = getWeekdayIndex(fromDateKey(dateKey));
  return habit.weekdays.includes(dayIndex);
}

export function getPastDateKeys(daysCount: number, endDate: Date = new Date()): string[] {
  const end = startOfDay(endDate);
  const start = subDays(end, Math.max(0, daysCount - 1));
  return eachDayOfInterval({ start, end }).map(toDateKey);
}

export function getDateRangeKeys(startDateKey: string, endDateKey: string): string[] {
  const start = fromDateKey(startDateKey);
  const end = fromDateKey(endDateKey);
  if (isAfter(start, end)) return [];
  return eachDayOfInterval({ start, end }).map(toDateKey);
}

export function formatReadableDate(dateKey: string): string {
  return format(fromDateKey(dateKey), 'EEEE, MMMM d');
}

export function formatScheduleSummary(habit: Habit): string {
  if (habit.frequency === 'daily') return 'Every day';
  if (habit.weekdays.length === 0) return 'No days selected';
  const sorted = WEEKDAY_SHORT_LABELS.filter((d) => habit.weekdays.includes(d.value));
  if (sorted.length === 7) return 'Every day';
  if (
    sorted.length === 5 &&
    [1, 2, 3, 4, 5].every((d) => habit.weekdays.includes(d as Weekday))
  ) {
    return 'Weekdays';
  }
  if (sorted.length === 2 && habit.weekdays.includes(0) && habit.weekdays.includes(6)) {
    return 'Weekends';
  }
  return sorted.map((d) => d.short).join(', ');
}

export function clampEndDateToToday(endKey: string, referenceDate: Date = new Date()): string {
  const todayKey = getTodayKey(referenceDate);
  return isBefore(fromDateKey(endKey), fromDateKey(todayKey)) ? endKey : todayKey;
}

export { addDays, subDays, format, parseISO, startOfMonth, endOfMonth };
