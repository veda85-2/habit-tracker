import { subDays } from 'date-fns';
import type { Habit, HabitCompletion, JournalEntry, UserProfile } from '../types';
import { getWeekdayIndex, toDateKey } from '../utils/date';

export interface DemoWorkspaceSeed {
  profile: UserProfile;
  habits: Habit[];
  completions: HabitCompletion[];
  journalEntries: JournalEntry[];
}

/**
 * Generates temporary in-memory sample data anchored to the user's current local calendar date.
 * All analytics, heatmaps, and streaks are calculated strictly from these real records.
 */
export function createDemoSeedData(referenceDate: Date = new Date()): DemoWorkspaceSeed {
  const todayKey = toDateKey(referenceDate);
  const start30 = toDateKey(subDays(referenceDate, 32));
  const start21 = toDateKey(subDays(referenceDate, 21));
  const start14 = toDateKey(subDays(referenceDate, 14));
  const archivedAt = toDateKey(subDays(referenceDate, 7));

  const profile: UserProfile = {
    preferredName: 'Clara',
    email: 'demo@bloom.local',
    bio: 'Building calm consistency across engineering craft, movement, and quiet daily reading.',
    personalGoals: [
      'Practice deep focused technical study before noon',
      'Move gently every day without burnout',
      'Keep an evening gratitude & curiosity log',
    ],
    focusCategories: [
      'Coding and DSA',
      'AI Engineering',
      'Health and Fitness',
      'Personal Development',
      'Daily Curiosity Lab',
    ],
    onboardingCompleted: true,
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

  const habits: Habit[] = [
    {
      id: 'hab-morning-pages',
      title: 'Morning Reflection & Tea',
      description: '10 quiet minutes with warm tea before opening messages.',
      category: 'Personal Development',
      icon: 'Coffee',
      color: 'rose',
      frequency: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      timeOfDay: 'Morning',
      startDate: start30,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 32)).toISOString(),
      reminder: {
        enabled: true,
        time: '08:00',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
      },
    },
    {
      id: 'hab-dsa-practice',
      title: 'Solve 1 Algorithm Problem',
      description: 'Focused whiteboard reasoning and clean TypeScript/Python solution.',
      category: 'Coding and DSA',
      icon: 'Code2',
      color: 'sage',
      frequency: 'weekdays',
      weekdays: [1, 2, 3, 4, 5],
      timeOfDay: 'Morning',
      startDate: start30,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 32)).toISOString(),
      reminder: {
        enabled: true,
        time: '10:00',
        weekdays: [1, 2, 3, 4, 5],
      },
    },
    {
      id: 'hab-ai-papers',
      title: 'AI Engineering Paper Notes',
      description: 'Read 15 pages or summarize one systems architecture note.',
      category: 'AI Engineering',
      icon: 'Sparkles',
      color: 'lavender',
      frequency: 'weekdays',
      weekdays: [1, 3, 5, 6],
      timeOfDay: 'Afternoon',
      startDate: start21,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 21)).toISOString(),
    },
    {
      id: 'hab-pilates-walk',
      title: '30-Min Walk or Pilates',
      description: 'Sunlight walk outdoors or gentle core mobility.',
      category: 'Health and Fitness',
      icon: 'HeartPulse',
      color: 'sage',
      frequency: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      timeOfDay: 'Afternoon',
      startDate: start30,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 32)).toISOString(),
      reminder: {
        enabled: true,
        time: '17:30',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
      },
    },
    {
      id: 'hab-curiosity-lab',
      title: 'Daily Curiosity Sketch',
      description: 'Explore one non-work question, etymology, or design detail.',
      category: 'Daily Curiosity Lab',
      icon: 'Compass',
      color: 'ochre',
      frequency: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      timeOfDay: 'Evening',
      startDate: start14,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 14)).toISOString(),
    },
    {
      id: 'hab-finance-check',
      title: 'Weekly Mindful Ledger Review',
      description: 'Review spending mindfulness and savings goals.',
      category: 'Business and Finance',
      icon: 'Briefcase',
      color: 'ochre',
      frequency: 'weekdays',
      weekdays: [0, 3],
      timeOfDay: 'Evening',
      startDate: start30,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 32)).toISOString(),
    },
    {
      id: 'hab-communication',
      title: 'Thoughtful Check-In Message',
      description: 'Send a sincere note to a mentor, friend, or study peer.',
      category: 'Communication',
      icon: 'MessageCircle',
      color: 'rose',
      frequency: 'weekdays',
      weekdays: [2, 4, 6],
      timeOfDay: 'Anytime',
      startDate: start21,
      archived: false,
      createdAt: new Date(subDays(referenceDate, 21)).toISOString(),
    },
    {
      id: 'hab-archived-vocab',
      title: 'Autumn Academic Reading Sprint',
      description: 'Completed 3-week literature review sprint.',
      category: 'Academics',
      icon: 'BookOpen',
      color: 'lavender',
      frequency: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      timeOfDay: 'Evening',
      startDate: start30,
      archived: true,
      archivedAt,
      createdAt: new Date(subDays(referenceDate, 32)).toISOString(),
    },
  ];

  const completions: HabitCompletion[] = [];

  for (let offset = 32; offset >= 0; offset--) {
    const dateObj = subDays(referenceDate, offset);
    const dateKey = toDateKey(dateObj);
    const weekday = getWeekdayIndex(dateObj);

    for (let hIndex = 0; hIndex < habits.length; hIndex++) {
      const habit = habits[hIndex]!;
      if (dateKey < habit.startDate) continue;
      if (habit.archived && habit.archivedAt && dateKey >= habit.archivedAt) continue;
      if (habit.frequency === 'weekdays' && !habit.weekdays.includes(weekday)) continue;

      if (offset === 12) {
        continue;
      }

      if (offset === 0) {
        if (habit.id === 'hab-morning-pages' || habit.id === 'hab-dsa-practice') {
          completions.push({
            id: `comp-${habit.id}-${dateKey}`,
            habitId: habit.id,
            date: dateKey,
            completedAt: new Date(dateObj).toISOString(),
          });
        }
        continue;
      }

      const score = (offset * 7 + hIndex * 13 + weekday * 3) % 10;
      const threshold =
        habit.id === 'hab-morning-pages'
          ? 1
          : habit.id === 'hab-pilates-walk'
            ? 2
            : habit.id === 'hab-dsa-practice'
              ? 2
              : habit.id === 'hab-ai-papers'
                ? 3
                : offset <= 6
                  ? 2
                  : 4;

      const completed = offset <= 5 && hIndex === 0 ? true : score >= threshold;

      if (completed) {
        completions.push({
          id: `comp-${habit.id}-${dateKey}`,
          habitId: habit.id,
          date: dateKey,
          completedAt: new Date(dateObj).toISOString(),
        });
      }
    }
  }

  const journalEntries: JournalEntry[] = [
    {
      id: 'jour-today',
      date: todayKey,
      mood: 'Peaceful',
      reflection:
        'Started the morning slowly without checking notifications first. Finishing one clean graph problem early gave the rest of the day a calm, unhurried rhythm.',
      gratitude: [
        'Warm morning sunlight across my desk',
        'A steady pace that values clarity over rush',
      ],
      createdAt: new Date(referenceDate).toISOString(),
      updatedAt: new Date(referenceDate).toISOString(),
    },
    {
      id: 'jour-1',
      date: toDateKey(subDays(referenceDate, 1)),
      mood: 'Grateful',
      reflection:
        'Long afternoon walk cleared the mental fog after debugging layout edge cases. Small walks reset focus faster than pushing through tired.',
      gratitude: [
        'Crisp afternoon breeze',
        'Encouraging voice note from an old friend',
        'Fresh chamomile tea before sleep',
      ],
      createdAt: new Date(subDays(referenceDate, 1)).toISOString(),
      updatedAt: new Date(subDays(referenceDate, 1)).toISOString(),
    },
    {
      id: 'jour-3',
      date: toDateKey(subDays(referenceDate, 3)),
      mood: 'Energized',
      reflection:
        'Mapped out notes on attention routing and sketched two clean system diagrams in my notebook. Learning feels joyful when there is space to reflect.',
      gratitude: ['Quiet two-hour deep work block', 'Curiosity notebook almost half full'],
      createdAt: new Date(subDays(referenceDate, 3)).toISOString(),
      updatedAt: new Date(subDays(referenceDate, 3)).toISOString(),
    },
    {
      id: 'jour-6',
      date: toDateKey(subDays(referenceDate, 6)),
      mood: 'Reflective',
      reflection:
        'Archived my autumn academic sprint cleanly so my daily view only holds what matters this month. Less noise makes consistency effortless.',
      gratitude: ['Completing what I started', 'Warm linen notebook aesthetic'],
      createdAt: new Date(subDays(referenceDate, 6)).toISOString(),
      updatedAt: new Date(subDays(referenceDate, 6)).toISOString(),
    },
    {
      id: 'jour-10',
      date: toDateKey(subDays(referenceDate, 10)),
      mood: 'Tired',
      reflection:
        'Kept only the gentle essentials today—tea and a short stretch. Honoring low-energy days kept my streak from feeling like pressure.',
      gratitude: ['Permission to pace gently', 'Early evening rest'],
      createdAt: new Date(subDays(referenceDate, 10)).toISOString(),
      updatedAt: new Date(subDays(referenceDate, 10)).toISOString(),
    },
  ];

  return {
    profile,
    habits,
    completions,
    journalEntries,
  };
}
