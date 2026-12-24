import type { Habit, HabitCompletion, HabitDraft } from '../types';
import { getTodayKey } from '../utils/date';
import { normalizeHabitTitle } from '../utils/scheduling';

export function createHabitClientKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `create:${crypto.randomUUID()}`;
  }
  return `create:${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function buildOnboardingHabitClientKey(title: string): string {
  const normalized = normalizeHabitTitle(title).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `onboarding:${normalized || 'habit'}`;
}

/**
 * Deduplicates habits strictly by database/entity ID.
 * Never merges or hides distinct database rows that happen to share a title.
 */
export function dedupeHabitsById(habits: Habit[]): Habit[] {
  const byId = new Map<string, Habit>();
  for (const habit of habits) {
    if (!habit.id) continue;
    byId.set(habit.id, habit);
  }
  return Array.from(byId.values());
}

export function createHabitEntity(draft: HabitDraft): Habit {
  const id = `hab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const weekdays =
    draft.frequency === 'daily' ? ([0, 1, 2, 3, 4, 5, 6] as Habit['weekdays']) : [...draft.weekdays];
  return {
    id,
    clientKey: draft.clientKey,
    title: draft.title.trim(),
    description: draft.description?.trim() || undefined,
    category: draft.category,
    icon: draft.icon,
    color: draft.color,
    frequency: draft.frequency,
    weekdays,
    timeOfDay: draft.timeOfDay,
    scheduledTime: draft.scheduledTime || undefined,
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
    scheduledTime: draft.scheduledTime || undefined,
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

export function dedupeCompletions(completions: HabitCompletion[]): HabitCompletion[] {
  const byKey = new Map<string, HabitCompletion>();
  for (const record of completions) {
    byKey.set(`${record.habitId}::${record.date}`, record);
  }
  return Array.from(byKey.values());
}

export function toggleCompletionRecord(
  completions: HabitCompletion[],
  habitId: string,
  dateKey: string
): { nextCompletions: HabitCompletion[]; completed: boolean } {
  const exists = completions.some(
    (c) => c.habitId === habitId && c.date === dateKey
  );

  if (exists) {
    const nextCompletions = completions.filter(
      (c) => !(c.habitId === habitId && c.date === dateKey)
    );
    return { nextCompletions, completed: false };
  }

  const nextRecord: HabitCompletion = {
    id: `comp-${habitId}-${dateKey}-${Date.now()}`,
    habitId,
    date: dateKey,
    completedAt: new Date().toISOString(),
  };

  return {
    nextCompletions: dedupeCompletions([...completions, nextRecord]),
    completed: true,
  };
}
