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

export type HabitColor =
  | 'violet'
  | 'coral'
  | 'lavender'
  | 'indigo'
  | 'mint'
  | 'sage'
  | 'rose'
  | 'ochre'
  | 'espresso';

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
  clientKey?: string;
  title: string;
  description?: string;
  category: HabitCategory;
  icon: HabitIconName;
  color: HabitColor;
  frequency: HabitFrequency;
  weekdays: Weekday[];
  timeOfDay: TimeOfDay;
  scheduledTime?: string; // Optional HH:mm clock slot for timeline & Next Task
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
  | 'Calm'
  | 'Focused'
  | 'Happy'
  | 'Grateful'
  | 'Reflective'
  | 'Peaceful'
  | 'Energized'
  | 'Tired'
  | 'Overwhelmed';

export const MOOD_OPTIONS: {
  value: MoodType;
  label: string;
  description: string;
  accent: HabitColor;
}[] = [
  { value: 'Calm', label: 'Calm', description: 'Steady, quiet and unhurried', accent: 'violet' },
  { value: 'Focused', label: 'Focused', description: 'Locked in and flowing', accent: 'indigo' },
  { value: 'Happy', label: 'Happy', description: 'Bright and uplifted', accent: 'coral' },
  { value: 'Grateful', label: 'Grateful', description: 'Warm and appreciative', accent: 'lavender' },
  { value: 'Reflective', label: 'Reflective', description: 'Thoughtful and introspective', accent: 'violet' },
  { value: 'Tired', label: 'Tired', description: 'Taking things gently', accent: 'indigo' },
  { value: 'Overwhelmed', label: 'Overwhelmed', description: 'Needing soft pacing', accent: 'coral' },
];

export interface JournalEntry {
  id: string;
  date: string; // yyyy-MM-dd
  title?: string;
  mood: MoodType;
  reflection: string;
  gratitude: string[];
  achievements?: string[];
  createdAt: string;
  updatedAt: string;
}

export type ThemeId = 'violet' | 'indigo' | 'sunset' | 'linen' | 'sage' | 'rose';

export type WallpaperThemeId =
  | 'sunset-dreams'
  | 'rainy-tokyo'
  | 'midnight-galaxy'
  | 'winter-cabin'
  | 'custom';

export type WallpaperAnimationIntensity = 'off' | 'subtle' | 'vivid';
export type WallpaperRotationMode = 'off' | 'hourly' | 'daily';

export interface WallpaperPreferences {
  activeWallpaperId: WallpaperThemeId;
  focusWallpaperId: 'same' | WallpaperThemeId;
  brightness: number; // 0.45 .. 1.25
  blur: number; // 0 .. 16
  animationIntensity: WallpaperAnimationIntensity;
  motionEnabled: boolean;
  autoRotate: WallpaperRotationMode;
  lowPowerMode: boolean;
  customWallpaperName?: string;
  customWallpaperUrl?: string;
}

export type CompanionPosition = 'right' | 'left' | 'floating';

export type CompanionPersonalityMode =
  | 'strict-mentor'
  | 'best-friend'
  | 'calm-companion'
  | 'adaptive';

export type CompanionInteractionFrequency = 'quiet' | 'balanced' | 'lively';

export type CompanionOutfitId =
  | 'purple-oversized-hoodie'
  | 'coral-cardigan'
  | 'lavender-pajamas'
  | 'casual-college'
  | 'formal-internship'
  | 'winter-sweater'
  | 'lavender-hoodie'
  | 'starlight-cardigan'
  | 'neon-cyber-jacket'
  | 'winter-hearth-scarf';

export type CompanionHairstyleId =
  | 'short-bob'
  | 'ponytail'
  | 'long-hair'
  | 'messy-bun'
  | 'braids';

export type CompanionAccessoryId =
  | 'headphones'
  | 'glasses'
  | 'hairpins'
  | 'watches'
  | 'headbands';

export interface CharacterAppearance {
  outfitId: CompanionOutfitId;
  hairstyleId: CompanionHairstyleId;
  accessoryIds: CompanionAccessoryId[];
  personality: CompanionPersonalityMode;
}

export interface CompanionSettings {
  visible: boolean;
  position: CompanionPosition;
  variant: 'aoi-default';
  personality?: CompanionPersonalityMode;
  interactionFrequency?: CompanionInteractionFrequency;
  outfitId?: CompanionOutfitId;
  hairstyleId?: CompanionHairstyleId;
  accessoryIds?: CompanionAccessoryId[];
}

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

export type ProfileGender = 'female' | 'male' | 'unspecified';

export type ProgressiveRoomTheme = 'astronomy' | 'floral';

export type ProgressiveRoomStage = 1 | 2 | 3;

export interface UserProfile {
  preferredName: string;
  email: string;
  bio: string;
  personalGoals: string[];
  focusCategories: HabitCategory[];
  onboardingCompleted: boolean;
  profileGender: ProfileGender;
  roomTheme: ProgressiveRoomTheme;
  roomUnlockedStage: ProgressiveRoomStage;
  roomSuccessfulDays: number;
  theme: ThemeId;
  darkMode: boolean;
  companionName: string;
  animationsEnabled: boolean;
  reminderPersonality: ReminderPersonality;
  dashboardVisibility: DashboardVisibility;
  notifications: NotificationPreferences;
  wallpaper: WallpaperPreferences;
  companion: CompanionSettings;
}

export type CompanionState =
  | 'idle'
  | 'blinking'
  | 'ear-wiggle'
  | 'waving'
  | 'happy-jump'
  | 'flower-celebration'
  | 'celebrating'
  | 'sleeping'
  | 'encouraging'
  | 'reading'
  | 'studying'
  | 'coding'
  | 'journaling'
  | 'writing'
  | 'stretching'
  | 'listening'
  | 'resting'
  | 'playing-with-pet'
  | 'pointing-watch'
  | 'sleepy'
  | 'playful';

export interface ActiveReminderAlert {
  id: string;
  habitId: string;
  habitTitle: string;
  scheduledTime: string;
  mode: ReminderMode;
  firedAt: number;
  category?: HabitCategory;
}

export interface FocusSessionRecord {
  id: string;
  habitId?: string;
  phase: 'focus' | 'short-break' | 'long-break';
  durationMinutes: number;
  startedAt: string;
  completedAt: string;
}

export type CalendarItemKind = 'task' | 'deadline' | 'event';
export type CalendarEventColor = 'violet' | 'coral' | 'lavender' | 'indigo' | 'mint';

export interface CalendarEvent {
  id: string;
  title: string;
  notes?: string;
  date: string; // yyyy-MM-dd
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  kind: CalendarItemKind;
  color: CalendarEventColor;
  completed: boolean;
  completedAt?: string;
  linkedHabitId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEventDraft {
  title: string;
  notes?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  kind: CalendarItemKind;
  color: CalendarEventColor;
  linkedHabitId?: string;
}

// ============================================================================
// MY JOURNEY — GOALS, MILESTONES & SKILL PROGRESSION
// ============================================================================

export type SkillDomain =
  | 'Academics'
  | 'Engineering'
  | 'Technology'
  | 'Communication'
  | 'Creativity'
  | 'Discipline'
  | 'Wellbeing'
  | 'Entrepreneurship';

export const SKILL_DOMAINS: SkillDomain[] = [
  'Academics',
  'Engineering',
  'Technology',
  'Communication',
  'Creativity',
  'Discipline',
  'Wellbeing',
  'Entrepreneurship',
];

export type GoalHorizon = 'long-term' | 'short-term';
export type GoalPriority = 'high' | 'medium' | 'low';
export type GoalStatus = 'active' | 'paused' | 'completed' | 'archived';

export interface GoalMilestone {
  id: string;
  goalId: string;
  title: string;
  targetValue?: number;
  completed: boolean;
  completedAt?: string;
  sortOrder: number;
}

export interface GoalProgressLogEntry {
  id: string;
  date: string; // yyyy-MM-dd
  delta: number;
  totalAfter: number;
  note?: string;
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  horizon: GoalHorizon;
  category: HabitCategory;
  skillDomain: SkillDomain;
  priority: GoalPriority;
  status: GoalStatus;
  deadline?: string; // yyyy-MM-dd
  targetValue: number;
  currentValue: number;
  unit: string;
  personalReward?: string;
  linkedHabitIds: string[];
  milestones: GoalMilestone[];
  progressHistory: GoalProgressLogEntry[];
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoalDraft {
  title: string;
  description?: string;
  horizon: GoalHorizon;
  category: HabitCategory;
  skillDomain: SkillDomain;
  priority: GoalPriority;
  deadline?: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  personalReward?: string;
  linkedHabitIds: string[];
  milestones: Array<{
    id?: string;
    title: string;
    targetValue?: number;
    completed?: boolean;
  }>;
}

// ============================================================================
// COMPANION PROGRESSION, XP LEDGER, VIRTUAL ROOM, PET & BREAK ROOM GAMES
// ============================================================================

export type XpSourceType =
  | 'habit_completion'
  | 'focus_session'
  | 'journal_entry'
  | 'milestone_completion'
  | 'goal_completion';

export interface XpEvent {
  id: string;
  sourceType: XpSourceType;
  sourceKey: string;
  xpAmount: number;
  skillDomain: SkillDomain;
  revoked: boolean;
  createdAt: string;
}

export type RoomItemCategory =
  | 'desk-tech'
  | 'furniture'
  | 'decor'
  | 'lighting'
  | 'pet'
  | 'outfit';

export interface PlacedRoomItem {
  itemId: string;
  xPct: number; // 4..94
  yPct: number; // 18..90
  scale?: number;
  zIndex?: number;
}

export interface RoomConfiguration {
  items: PlacedRoomItem[];
  activeThemeId: string;
  updatedAt: string | null;
}

export type RoomLightingMode = 'auto' | 'day' | 'night';

export type PetSpeciesId = 'cat' | 'puppy' | 'bunny' | 'hamster';
export type PetCoatId = 'lavender' | 'calico' | 'tuxedo' | 'cream';
export type PetAccessoryId =
  | 'none'
  | 'pet-acc-coral-bell'
  | 'pet-acc-star-ribbon'
  | 'pet-acc-lavender-bandana'
  | 'pet-acc-tiny-beret';
export type PetActivityState = 'sleeping' | 'walking' | 'stretching' | 'playing' | 'sitting';

export interface VirtualPetPreferences {
  enabled: boolean;
  species: PetSpeciesId;
  name: string;
  coat: PetCoatId;
  accessory: PetAccessoryId;
  collarColor: string;
}

export interface CompanionProgression {
  totalXp: number;
  level: number;
  currentOutfitId: CompanionOutfitId;
  currentActivity: CompanionState;
  appearance: CharacterAppearance;
  unlockedItemIds: string[];
  unlockedAchievementKeys: string[];
  skillXp: Record<SkillDomain, number>;
  roomLayout: PlacedRoomItem[];
  roomConfig: RoomConfiguration;
  roomLighting: RoomLightingMode;
  pet: VirtualPetPreferences;
}

// ============================================================================
// BLOOM COINS, WALLET LEDGER, SHOP CATALOG & INVENTORY (STRICTLY SEPARATE FROM XP)
// ============================================================================

export type CoinSourceType =
  | 'habit_completion'
  | 'focus_session'
  | 'journal_entry'
  | 'milestone_completion'
  | 'goal_completion'
  | 'shop_purchase'
  | 'system_migration';

export type CoinTransactionType = 'reward' | 'purchase' | 'refund';

export interface UserWallet {
  coinBalance: number;
  lifetimeEarned: number;
  lifetimeSpent: number;
  updatedAt: string;
}

export interface CoinTransaction {
  id: string;
  txType: CoinTransactionType;
  sourceType: CoinSourceType;
  sourceKey: string;
  amount: number;
  reclaimedAmount: number;
  balanceAfter: number;
  itemId?: string;
  description: string;
  revoked: boolean;
  createdAt: string;
}

export type ShopCategoryId =
  | 'outfits'
  | 'hairstyles'
  | 'accessories'
  | 'furniture'
  | 'lighting'
  | 'decorations'
  | 'pet-accessories'
  | 'room-themes';

export interface ShopCatalogItem {
  id: string;
  name: string;
  category: ShopCategoryId;
  description: string;
  priceCoins: number;
  assetPath?: string | null;
  isConsumable: boolean;
  starterOwned: boolean;
  sortOrder: number;
  roomPlacement?: {
    xPct: number;
    yPct: number;
    scale: number;
    zIndex: number;
    bounds: { minX: number; maxX: number; minY: number; maxY: number };
    mode: 'standalone' | 'upgrade-overlay';
    upgradesTargetLabel?: string;
  };
}

export interface UserInventoryItem {
  itemId: string;
  equipped: boolean;
  acquiredVia: 'starter' | 'purchase' | 'achievement' | 'migration';
  purchasedAt: string;
}

export type BreakGameId = 'memory' | 'stroop' | 'sequence' | 'pattern';
export type BreakGameDifficulty = 'easy' | 'medium' | 'hard';

export interface GameScoreRecord {
  id: string;
  gameId: BreakGameId;
  difficulty: BreakGameDifficulty;
  score: number;
  durationSec: number;
  playedAt: string;
}

export type AppMode = 'unauthenticated' | 'demo' | 'authenticated';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export type ProfileLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface HabitDraft {
  clientKey?: string;
  title: string;
  description?: string;
  category: HabitCategory;
  icon: HabitIconName;
  color: HabitColor;
  frequency: HabitFrequency;
  weekdays: Weekday[];
  timeOfDay: TimeOfDay;
  scheduledTime?: string;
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

export interface MonthStatistics {
  totalScheduled: number;
  totalCompleted: number;
  completionRate: number;
  perfectDays: number;
  activeDaysCount: number;
  bestStreakInMonth: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'sage' | 'rose' | 'neutral';
  actionLabel?: string;
  onAction?: () => void;
}
