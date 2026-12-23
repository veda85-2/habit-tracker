import type {
  HabitCategory,
  SkillDomain,
  WallpaperThemeId,
} from '../../types';

export interface MusicTrack {
  id: string;
  title: string;
  moodLabel: string;
  themeHint: WallpaperThemeId;
  bpm: number;
  baseFreqHz: number;
  chordHz: [number, number, number];
  noiseGain: number;
  durationSec: number;
}

export interface ListeningHistoryEntry {
  trackId: string;
  startedAt: string;
  durationSec: number;
  source: 'bloom-ambient' | 'external-future';
}

export interface MusicIntegrationAdapter {
  readonly providerId: string;
  readonly isConnected: boolean;
  listPlaylists: () => Promise<MusicTrack[]>;
  getRecentHistory: () => Promise<ListeningHistoryEntry[]>;
}

export interface AIAssistantMessage {
  id: string;
  role: 'user' | 'companion';
  content: string;
  createdAt: string;
}

export interface ScheduleSlotSuggestion {
  date: string; // yyyy-MM-dd
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  reason: string;
}

export interface NaturalLanguageTaskDraft {
  title: string;
  date?: string;
  startTime?: string;
  category?: HabitCategory;
  kind: 'habit' | 'task' | 'deadline' | 'event';
}

export interface GoalBreakdownResult {
  milestones: Array<{ title: string; targetValue?: number }>;
  suggestedDailyEffort?: string;
}

export interface DailyPlanDraft {
  summary: string;
  prioritizedTitles: string[];
}

export interface AIAssistantAdapter {
  readonly providerId: string;
  readonly isConfigured: boolean;
  suggestFocusPlan: (context: {
    preferredName: string;
    pendingTitles: string[];
  }) => Promise<string | null>;
  suggestScheduleSlots: (context: {
    dateKey: string;
    durationMinutes: number;
  }) => Promise<ScheduleSlotSuggestion[]>;
  parseNaturalLanguageTask: (input: string) => Promise<NaturalLanguageTaskDraft | null>;
  breakdownGoal: (context: {
    title: string;
    targetValue: number;
    unit: string;
    deadline?: string;
    domain: SkillDomain;
  }) => Promise<GoalBreakdownResult | null>;
  generateDailyPlanDraft: (context: {
    preferredName: string;
    pendingTasks: string[];
    activeGoals: string[];
  }) => Promise<DailyPlanDraft | null>;
  composeReminderCopy: (context: {
    preferredName: string;
    taskTitle: string;
    timeLabel: string;
  }) => Promise<string | null>;
}

export interface NativePlatformCapabilities {
  isCapacitorNative: boolean;
  platform: 'web' | 'android' | 'ios';
  screenTimeAvailable: boolean;
  distractionBlockingAvailable: boolean;
  nativeAlarmsAvailable: boolean;
  biometricWebAuthnAvailable: boolean;
}
