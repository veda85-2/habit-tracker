import type { MoodType } from '../types';

export interface JournalMoodVisual {
  imageUrl: string;
  caption: string;
  badgeColor: string;
}

const MOOD_VISUALS: Record<MoodType, JournalMoodVisual> = {
  Calm: {
    imageUrl: '/illustrations/journal-calm.jpg',
    caption: 'Quiet evening pages beside a warm lamp',
    badgeColor: '#762BEE',
  },
  Peaceful: {
    imageUrl: '/illustrations/journal-calm.jpg',
    caption: 'Unhurried evening clarity',
    badgeColor: '#762BEE',
  },
  Focused: {
    imageUrl: '/wallpapers/rainy-tokyo.jpg',
    caption: 'Rain outside, steady clarity inside',
    badgeColor: '#5B1BC4',
  },
  Happy: {
    imageUrl: '/wallpapers/sunset-dreams.jpg',
    caption: 'Warm golden hour glow over the skyline',
    badgeColor: '#FF686B',
  },
  Energized: {
    imageUrl: '/wallpapers/sunset-dreams.jpg',
    caption: 'Golden light and forward momentum',
    badgeColor: '#FF686B',
  },
  Grateful: {
    imageUrl: '/illustrations/journal-calm.jpg',
    caption: 'Collecting small sparks of gratitude',
    badgeColor: '#FF686B',
  },
  Reflective: {
    imageUrl: '/illustrations/journal-reflective.jpg',
    caption: 'Listening quietly to rain and city lights',
    badgeColor: '#762BEE',
  },
  Tired: {
    imageUrl: '/wallpapers/winter-cabin.jpg',
    caption: 'Cozy warmth and permission to rest',
    badgeColor: '#FF9776',
  },
  Overwhelmed: {
    imageUrl: '/wallpapers/midnight-galaxy.jpg',
    caption: 'Breathing space beneath a wide quiet sky',
    badgeColor: '#6D4CD9',
  },
};

export function getJournalMoodVisual(mood: MoodType): JournalMoodVisual {
  return MOOD_VISUALS[mood] ?? MOOD_VISUALS.Calm;
}
