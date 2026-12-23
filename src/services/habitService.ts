import type { Habit, HabitCompletion, HabitDraft } from '../types';
import { getTodayKey } from '../utils/date';

export function createHabitEntity(draft: HabitDraft): Habit {
  const id = `hab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const weekdays =
    draft.frequency === 'daily' ? ([0, 1, 2, 3, 4, 5, 6] as Habit['weekdays']) : [...draft.weekdays];
  return {
    id,
    title: draft.title.trim(),
    description: draft.description?.trim() || undefined,
    category: draft.category,
    icon: draft.icon,
    color: draft.color,
    frequency: draft.frequency,
    weekdays,
    timeOfDay: draft.timeOfDay,
    startDate: draft.startDate || getTodayKey(),
    archived: false,
    createdAt: new Date().toISOString(),
    reminder: draft.reminder
      ? {
          enabled: draft.reminder.enabled,
          time: draft.reminder.time,
          weekdays:
            draft.reminder.weekdays.length > 0 ? [...draft.reminder.weekdays] : weekdays,
        }
      : undefined,
  };
}

export function updateHabitEntity(existing: Habit, draft: HabitDraft): Habit {
  const weekdays =
    draft.frequency === 'daily' ? ([0, 1, 2, 3, 4, 5, 6] as Habit['weekdays']) : [...draft.weekdays];
  return {
    ...existing,
    title: draft.title.trim(),
    description: draft.description?.trim() || undefined,
    category: draft.category,
    icon: draft.icon,
    color: draft.color,
    frequency: draft.frequency,
    weekdays,
    timeOfDay: draft.timeOfDay,
    startDate: draft.startDate || existing.startDate,
    reminder: draft.reminder
      ? {
          enabled: draft.reminder.enabled,
          time: draft.reminder.time,
          weekdays:
            draft.reminder.weekdays.length > 0 ? [...draft.reminder.weekdays] : weekdays,
        }
      : undefined,
  };
}

export function archiveHabitEntity(habit: Habit, dateKey: string = getTodayKey()): Habit {
  return {
    ...habit,
    archived: true,
    archivedAt: dateKey,
  };
}

export function restoreHabitEntity(habit: Habit): Habit {
  return {
    ...habit,
    archived: false,
    archivedAt: undefined,
  };
}

export function toggleCompletionRecord(
  completions: HabitCompletion[],
  habitId: string,
  dateKey: string
): { nextCompletions: HabitCompletion[]; completed: boolean } {
  const existingIndex = completions.findIndex(
    (c) => c.habitId === habitId && c.date === dateKey
  );

  if (existingIndex >= 0) {
    const nextCompletions = completions.filter((_, idx) => idx !== existingIndex);
    return { nextCompletions, completed: false };
  }

  const nextRecord: HabitCompletion = {
    id: `comp-${habitId}-${dateKey}-${Date.now()}`,
    habitId,
    date: dateKey,
    completedAt: new Date().toISOString(),
  };

  return {
    nextCompletions: [...completions, nextRecord],
    completed: true,
  };
}
