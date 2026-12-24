import type {
  CompanionSettings,
  ProfileGender,
  ProgressiveRoomTheme,
  ThemeId,
  UserProfile,
} from '../types';
import { DEFAULT_WALLPAPER_PREFERENCES } from './wallpaperCatalog';

export function resolveDefaultRoomThemeForGender(
  gender: ProfileGender
): ProgressiveRoomTheme {
  return gender === 'male' ? 'astronomy' : 'floral';
}

export const DEFAULT_COMPANION_SETTINGS: CompanionSettings = {
  visible: true,
  position: 'right',
  variant: 'aoi-default',
  personality: 'adaptive',
  interactionFrequency: 'balanced',
  outfitId: 'lavender-hoodie',
};

export function normalizeThemeId(theme: string | null | undefined): ThemeId {
  if (theme === 'violet' || theme === 'indigo' || theme === 'sunset') return theme;
  if (theme === 'sage') return 'indigo';
  if (theme === 'rose') return 'sunset';
  return 'violet';
}

/**
 * Clean baseline profile for brand-new authenticated accounts (zero sample habits, fake goals, or demo entries).
 */
export function createEmptyUserProfile(
  email = '',
  preferredName = 'Friend',
  onboardingCompleted = false
): UserProfile {
  return {
    preferredName: preferredName.trim() || 'Friend',
    email,
    bio: '',
    personalGoals: [],
    focusCategories: [],
    onboardingCompleted,
    profileGender: 'unspecified',
    roomTheme: 'floral',
    roomUnlockedStage: 1,
    roomSuccessfulDays: 0,
    theme: 'violet',
    darkMode: false,
    companionName: 'Mira',
    animationsEnabled: true,
    reminderPersonality: 'gentle',
    dashboardVisibility: {
      showGreeting: true,
      showCompanion: true,
      showWeeklyStrip: true,
      showProgress: true,
    },
    notifications: {
      remindersEnabled: true,
      mode: 'gentle',
      sound: 'chime',
      quietHours: {
        enabled: true,
        start: '22:00',
        end: '07:00',
      },
      dailyReminderEnabled: true,
      dailyReminderTime: '08:30',
      weeklyReviewEnabled: true,
      gentleNudgesEnabled: false,
    },
    wallpaper: { ...DEFAULT_WALLPAPER_PREFERENCES },
    companion: { ...DEFAULT_COMPANION_SETTINGS },
  };
}
