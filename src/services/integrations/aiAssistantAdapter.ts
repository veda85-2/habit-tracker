import type {
  AIAssistantAdapter,
  DailyPlanDraft,
  GoalBreakdownResult,
  NaturalLanguageTaskDraft,
  ScheduleSlotSuggestion,
} from './types';

export type {
  DailyPlanDraft,
  GoalBreakdownResult,
  NaturalLanguageTaskDraft,
  ScheduleSlotSuggestion,
};

/**
 * Modular AI Architecture Seam (Future Phase).
 * Exposes typed interfaces for AI scheduling, natural-language task parsing,
 * goal breakdown, daily planning, personalized recommendations, and smart reminders.
 * Intentionally returns null / empty until a real authenticated backend endpoint is configured.
 */
export const aiAssistantAdapter: AIAssistantAdapter = {
  providerId: 'unconfigured',
  isConfigured: false,

  async suggestFocusPlan(): Promise<string | null> {
    return null;
  },

  async suggestScheduleSlots(): Promise<ScheduleSlotSuggestion[]> {
    return [];
  },

  async parseNaturalLanguageTask(): Promise<NaturalLanguageTaskDraft | null> {
    return null;
  },

  async breakdownGoal(): Promise<GoalBreakdownResult | null> {
    return null;
  },

  async generateDailyPlanDraft(): Promise<DailyPlanDraft | null> {
    return null;
  },

  async composeReminderCopy(): Promise<string | null> {
    return null;
  },
};
