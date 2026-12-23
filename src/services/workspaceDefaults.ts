import type { UserProfile } from '../types';

/**
 * Clean baseline profile for brand-new authenticated accounts (zero sample habits or demo entries).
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
    theme: 'linen',
    darkMode: false,
    companionName: 'Miso',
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
  };
}
