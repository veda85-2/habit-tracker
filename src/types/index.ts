export type HabitCategory =
  | 'Academics'
  | 'Coding and DSA'
  | 'AI Engineering'
  | 'Health and Fitness'
  | 'Personal Development'
  | 'Business and Finance'
  | 'Communication'
  | 'Daily Curiosity Lab'
  | 'Custom';

export const HABIT_CATEGORIES: HabitCategory[] = [
  'Academics',
  'Coding and DSA',
  'AI Engineering',
  'Health and Fitness',
  'Personal Development',
  'Business and Finance',
  'Communication',
  'Daily Curiosity Lab',
  'Custom',
];

export type HabitColor = 'sage' | 'rose' | 'lavender' | 'ochre' | 'espresso';

export type HabitIconName =
  | 'Sprout'
  | 'BookOpen'
  | 'Code2'
  | 'Sparkles'
  | 'HeartPulse'
  | 'Sun'
  | 'Briefcase'
  | 'MessageCircle'
  | 'Compass'
  | 'PenTool'
  | 'Brain'
  | 'Coffee'
  | 'Dumbbell'
  | 'Music'
  | 'Target'
  | 'Leaf';

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening' | 'Anytime';

export const TIME_OF_DAY_OPTIONS: TimeOfDay[] = ['Morning', 'Afternoon', 'Evening', 'Anytime'];

export type HabitFrequency = 'daily' | 'weekdays';

/** 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface HabitReminder {
  enabled: boolean;
  time: string; // HH:mm
  weekdays: Weekday[];
}

export interface Habit {
  id: string;
  title: string;
  description?: string;
  category: HabitCategory;
  icon: HabitIconName;
  color: HabitColor;
  frequency: HabitFrequency;
  weekdays: Weekday[];
  timeOfDay: TimeOfDay;
  startDate: string; // yyyy-MM-dd
  archived: boolean;
  archivedAt?: string; // yyyy-MM-dd
  createdAt: string;
  reminder?: HabitReminder;
}

export interface HabitCompletion {
  id: string;
  habitId: string;
  date: string; // yyyy-MM-dd
  completedAt: string;
}

export type MoodType =
  | 'Peaceful'
  | 'Grateful'
  | 'Energized'
  | 'Reflective'
  | 'Tired'
  | 'Overwhelmed';

export const MOOD_OPTIONS: {
  value: MoodType;
  label: string;
  description: string;
  accent: HabitColor;
}[] = [
  { value: 'Peaceful', label: 'Peaceful', description: 'Grounded and steady', accent: 'sage' },
  { value: 'Grateful', label: 'Grateful', description: 'Warm and appreciative', accent: 'rose' },
  { value: 'Energized', label: 'Energized', description: 'Focused and vibrant', accent: 'ochre' },
  { value: 'Reflective', label: 'Reflective', description: 'Thoughtful and calm', accent: 'lavender' },
  { value: 'Tired', label: 'Tired', description: 'Taking things gently', accent: 'espresso' },
  { value: 'Overwhelmed', label: 'Overwhelmed', description: 'Needing soft pacing', accent: 'rose' },
];

export interface JournalEntry {
  id: string;
  date: string; // yyyy-MM-dd
  mood: MoodType;
  reflection: string;
  gratitude: string[];
  createdAt: string;
  updatedAt: string;
}

export type ThemeId = 'linen' | 'sage' | 'rose';

export type ReminderMode = 'gentle' | 'strict';
export type AlarmSoundId = 'chime' | 'woodblock' | 'harp' | 'silent';
export type ReminderPersonality = 'gentle' | 'encouraging' | 'focused';

export interface QuietHoursConfig {
  enabled: boolean;
  start: string; // HH:mm
  end: string; // HH:mm
}

export interface NotificationPreferences {
  remindersEnabled: boolean;
  mode: ReminderMode;
  sound: AlarmSoundId;
  quietHours: QuietHoursConfig;
  dailyReminderEnabled: boolean;
  dailyReminderTime: string;
  weeklyReviewEnabled: boolean;
  gentleNudgesEnabled: boolean;
}

export interface DashboardVisibility {
  showGreeting: boolean;
  showCompanion: boolean;
  showWeeklyStrip: boolean;
  showProgress: boolean;
}

export interface HashedPinRecord {
  hashHex: string;
  saltHex: string;
}

export type AutoLockMinutes = 0 | 1 | 5 | 15;

export interface SecurityPreferences {
  appPinHash: HashedPinRecord | null;
  journalPinHash: HashedPinRecord | null;
  autoLockMinutes: AutoLockMinutes;
  lockOnBackground: boolean;
  biometricEnabled: boolean;
  biometricCredentialId: string | null;
}

export interface UserProfile {
  preferredName: string;
  email: string;
  bio: string;
  personalGoals: string[];
  focusCategories: HabitCategory[];
  onboardingCompleted: boolean;
  theme: ThemeId;
  darkMode: boolean;
  companionName: string;
  animationsEnabled: boolean;
  reminderPersonality: ReminderPersonality;
  dashboardVisibility: DashboardVisibility;
  notifications: NotificationPreferences;
}

export type CompanionState =
  | 'idle'
  | 'blinking'
  | 'ear-wiggle'
  | 'waving'
  | 'happy-jump'
  | 'flower-celebration'
  | 'sleeping'
  | 'encouraging'
  | 'reading'
  | 'sleepy'
  | 'playful';

export interface ActiveReminderAlert {
  id: string;
  habitId: string;
  habitTitle: string;
  scheduledTime: string;
  mode: ReminderMode;
  firedAt: number;
}

export interface FocusSessionRecord {
  id: string;
  habitId?: string;
  phase: 'focus' | 'short-break' | 'long-break';
  durationMinutes: number;
  startedAt: string;
  completedAt: string;
}

export type AppMode = 'unauthenticated' | 'demo' | 'authenticated';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export type ProfileLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface HabitDraft {
  title: string;
  description?: string;
  category: HabitCategory;
  icon: HabitIconName;
  color: HabitColor;
  frequency: HabitFrequency;
  weekdays: Weekday[];
  timeOfDay: TimeOfDay;
  startDate: string;
  reminder?: HabitReminder;
}

export interface DaySummary {
  date: string; // yyyy-MM-dd
  scheduledCount: number;
  completedCount: number;
  completionRate: number; // 0..100
  isFuture: boolean;
  isToday: boolean;
}

export interface HabitAnalyticsItem {
  habit: Habit;
  scheduledDays: number;
  completedDays: number;
  completionRate: number;
  currentStreak: number;
  longestStreak: number;
}

export interface CategoryBreakdownItem {
  category: HabitCategory;
  habitCount: number;
  scheduledCount: number;
  completedCount: number;
  completionRate: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'sage' | 'rose' | 'neutral';
  actionLabel?: string;
  onAction?: () => void;
}
