import type {
  Habit,
  HabitCompletion,
  ProgressiveRoomStage,
  ProgressiveRoomTheme,
} from '../types';
import { getDateRangeKeys, getTodayKey } from '../utils/date';
import { buildCompletionLookup, getDaySummary } from './analyticsService';

export type ProgressiveRoomHotspotId =
  | 'laptop'
  | 'diary'
  | 'calendar'
  | 'bookshelf'
  | 'window'
  | 'plant'
  | 'character';

export interface ProgressiveRoomHotspot {
  id: ProgressiveRoomHotspotId;
  label: string;
  pillLabel: string;
  description: string;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
  /** Label anchor inside the hotspot for subtle hover/tap display */
  anchorDotPct: { x: number; y: number };
}

export interface RoomStageMetadata {
  stage: ProgressiveRoomStage;
  title: string;
  requirementLabel: string;
  summary: string;
}

export const PROGRESSIVE_ROOM_STAGES: Record<ProgressiveRoomStage, RoomStageMetadata> = {
  1: {
    stage: 1,
    title: 'Getting started',
    requirementLabel: '0–6 successful days',
    summary: 'A quiet study sanctuary and a fresh sprout awaiting daily consistency.',
  },
  2: {
    stage: 2,
    title: 'Finding a rhythm',
    requirementLabel: '7–29 successful days',
    summary: 'Warm desk lamp lighting, growing plants, wall prints, and deeper comfort.',
  },
  3: {
    stage: 3,
    title: 'In bloom',
    requirementLabel: '30+ successful days',
    summary: 'Full sanctuary bloom with fairy lights, flourishing flora, and rich keepsakes.',
  },
};

export interface RoomThemeDefinition {
  id: ProgressiveRoomTheme;
  name: string;
  subtitle: string;
  companionSummary: string;
  stageImages: Record<ProgressiveRoomStage, string>;
}

export const PROGRESSIVE_ROOM_THEMES: Record<ProgressiveRoomTheme, RoomThemeDefinition> = {
  astronomy: {
    id: 'astronomy',
    name: 'Astronomy Sanctuary',
    subtitle: 'Celestial notebooks, starry greenery & stargazing telescope',
    companionSummary: 'Male companion in dark navy hoodie',
    stageImages: {
      1: '/assets/rooms/astronomy-stage-1.jpg',
      2: '/assets/rooms/astronomy-stage-2.jpg',
      3: '/assets/rooms/astronomy-stage-3.jpg',
    },
  },
  floral: {
    id: 'floral',
    name: 'Floral Sanctuary',
    subtitle: 'Pressed-flower diary, sunset vines & blossoming windowsill',
    companionSummary: 'Female companion in plum hoodie',
    stageImages: {
      1: '/assets/rooms/floral-stage-1.jpg',
      2: '/assets/rooms/floral-stage-2.jpg',
      3: '/assets/rooms/floral-stage-3.jpg',
    },
  },
};

export const PROGRESSIVE_ROOM_HOTSPOTS: ProgressiveRoomHotspot[] = [
  {
    id: 'bookshelf',
    label: 'Journey & Analytics',
    pillLabel: 'Journey',
    description: 'Open goals, milestones & consistency insights',
    leftPct: 0.5,
    topPct: 16,
    widthPct: 9.2,
    heightPct: 78,
    anchorDotPct: { x: 56, y: 44 },
  },
  {
    id: 'calendar',
    label: 'Calendar',
    pillLabel: 'Calendar',
    description: 'Inspect schedule, heatmaps & timelines',
    leftPct: 9.7,
    topPct: 20,
    widthPct: 11.5,
    heightPct: 36,
    anchorDotPct: { x: 50, y: 48 },
  },
  {
    id: 'character',
    label: 'Companion',
    pillLabel: 'Companion',
    description: 'Hear a personal encouragement note',
    leftPct: 22.5,
    topPct: 28,
    widthPct: 21.5,
    heightPct: 67,
    anchorDotPct: { x: 60, y: 34 },
  },
  {
    id: 'window',
    label: 'Window',
    pillLabel: 'Window',
    description: 'Customize atmospheric wallpaper scenery',
    leftPct: 44,
    topPct: 4,
    widthPct: 33.5,
    heightPct: 34.5,
    anchorDotPct: { x: 43, y: 46 },
  },
  {
    id: 'plant',
    label: 'Growth Progress',
    pillLabel: 'Growth',
    description: 'View successful days & next stage progress',
    leftPct: 66,
    topPct: 38.5,
    widthPct: 15,
    heightPct: 24,
    anchorDotPct: { x: 50, y: 50 },
  },
  {
    id: 'laptop',
    label: 'Focus',
    pillLabel: 'Focus',
    description: 'Start a distraction-free study timer',
    leftPct: 46.5,
    topPct: 57,
    widthPct: 18,
    heightPct: 22.5,
    anchorDotPct: { x: 52, y: 44 },
  },
  {
    id: 'diary',
    label: 'Journal',
    pillLabel: 'Journal',
    description: 'Write today’s reflection & gratitude',
    leftPct: 50,
    topPct: 80,
    widthPct: 24,
    heightPct: 17,
    anchorDotPct: { x: 54, y: 44 },
  },
];

export interface RoomProgressionSummary {
  successfulDays: number;
  earnedStage: ProgressiveRoomStage;
  unlockedStage: ProgressiveRoomStage;
  stageMeta: RoomStageMetadata;
  nextStageTargetDays: number | null;
  daysRemainingToNextStage: number;
  stageProgressPercent: number;
  todayScheduledCount: number;
  todayCompletedCount: number;
  todayCompletionRate: number;
  todayCountsAsSuccessful: boolean;
}

/**
 * Counts cumulative successful habit days (strictly >= 70% of scheduled habits completed),
 * excluding days with 0 scheduled habits and excluding future dates.
 * Monotonically preserves `persistedUnlockedStage` so unlocked stages never downgrade on missed days.
 */
export function calculateRoomProgression(
  habits: Habit[],
  completions: HabitCompletion[],
  persistedUnlockedStage: ProgressiveRoomStage = 1,
  referenceDate: Date = new Date()
): RoomProgressionSummary {
  const todayKey = getTodayKey(referenceDate);
  const lookup = buildCompletionLookup(completions);

  const todaySummary = getDaySummary(habits, completions, todayKey, referenceDate, lookup);
  const todayCountsAsSuccessful =
    todaySummary.scheduledCount > 0 &&
    todaySummary.completedCount * 10 >= todaySummary.scheduledCount * 7;

  if (habits.length === 0) {
    const unlockedStage = Math.max(1, Math.min(3, persistedUnlockedStage)) as ProgressiveRoomStage;
    return {
      successfulDays: 0,
      earnedStage: 1,
      unlockedStage,
      stageMeta: PROGRESSIVE_ROOM_STAGES[unlockedStage],
      nextStageTargetDays: unlockedStage === 1 ? 7 : unlockedStage === 2 ? 30 : null,
      daysRemainingToNextStage: unlockedStage === 1 ? 7 : unlockedStage === 2 ? 30 : 0,
      stageProgressPercent: unlockedStage === 3 ? 100 : 0,
      todayScheduledCount: 0,
      todayCompletedCount: 0,
      todayCompletionRate: 0,
      todayCountsAsSuccessful: false,
    };
  }

  let earliestDate = todayKey;
  for (const habit of habits) {
    if (habit.startDate && habit.startDate < earliestDate) {
      earliestDate = habit.startDate;
    }
  }
  for (const c of completions) {
    if (c.date && c.date < earliestDate) {
      earliestDate = c.date;
    }
  }

  const allDays =
    earliestDate <= todayKey ? getDateRangeKeys(earliestDate, todayKey) : [todayKey];

  let successfulDays = 0;
  for (const dateKey of allDays) {
    const daySummary = getDaySummary(habits, completions, dateKey, referenceDate, lookup);
    if (daySummary.scheduledCount === 0) continue;
    if (daySummary.completedCount * 10 >= daySummary.scheduledCount * 7) {
      successfulDays += 1;
    }
  }

  const earnedStage: ProgressiveRoomStage =
    successfulDays >= 30 ? 3 : successfulDays >= 7 ? 2 : 1;

  const unlockedStage = Math.max(
    persistedUnlockedStage,
    earnedStage
  ) as ProgressiveRoomStage;

  const nextStageTargetDays =
    unlockedStage === 1 ? 7 : unlockedStage === 2 ? 30 : null;
  const daysRemainingToNextStage =
    nextStageTargetDays === null ? 0 : Math.max(0, nextStageTargetDays - successfulDays);

  let stageProgressPercent = 100;
  if (unlockedStage === 1) {
    stageProgressPercent = Math.min(100, Math.round((successfulDays / 7) * 100));
  } else if (unlockedStage === 2) {
    const span = 30 - 7;
    const within = Math.max(0, successfulDays - 7);
    stageProgressPercent = Math.min(100, Math.round((within / span) * 100));
  }

  return {
    successfulDays,
    earnedStage,
    unlockedStage,
    stageMeta: PROGRESSIVE_ROOM_STAGES[unlockedStage],
    nextStageTargetDays,
    daysRemainingToNextStage,
    stageProgressPercent,
    todayScheduledCount: todaySummary.scheduledCount,
    todayCompletedCount: todaySummary.completedCount,
    todayCompletionRate: todaySummary.completionRate,
    todayCountsAsSuccessful,
  };
}

/**
 * Generates contextual companion encouragement grounded in actual user stats.
 */
export function buildRoomCompanionMessages(params: {
  preferredName: string;
  companionName: string;
  progression: RoomProgressionSummary;
  currentHour: number;
  currentStreak: number;
}): string[] {
  const { preferredName, progression, currentHour, currentStreak } = params;
  const name = preferredName.trim() || 'Friend';

  const messages: string[] = [];

  if (progression.todayScheduledCount === 0) {
    messages.push(
      `Enjoy a calm, open schedule today, ${name}. Whenever you're ready, add a small habit or open Focus mode.`
    );
  } else if (progression.todayCompletionRate === 100) {
    messages.push(
      `Every single scheduled habit is done today, ${name}! Let yourself rest and soak in the sunset glow.`
    );
  } else if (progression.todayCountsAsSuccessful) {
    messages.push(
      `You cleared ${progression.todayCompletionRate}% today (${progression.todayCompletedCount}/${progression.todayScheduledCount}), counting toward your room's growth!`
    );
  } else {
    messages.push(
      `Reach 70% today to grow your room — you are at ${progression.todayCompletionRate}% (${progression.todayCompletedCount}/${progression.todayScheduledCount} completed). One step at a time, ${name}.`
    );
  }

  if (progression.unlockedStage === 3) {
    messages.push(
      `${progression.successfulDays} successful habit days and counting — your sanctuary is in full bloom!`
    );
  } else if (progression.nextStageTargetDays !== null) {
    messages.push(
      `Stage ${progression.unlockedStage} (${progression.stageMeta.title}): ${progression.daysRemainingToNextStage} more 70%+ day${progression.daysRemainingToNextStage === 1 ? '' : 's'} to unlock Stage ${progression.unlockedStage + 1}.`
    );
  }

  if (currentStreak >= 3) {
    messages.push(
      `Your ${currentStreak}-day consistency rhythm is shining here. Keep your pace gentle and sustainable.`
    );
  } else if (currentHour >= 21) {
    messages.push(
      `The evening sky is settling in, ${name}. Jot down a quick gratitude line in your Journal before resting.`
    );
  } else if (currentHour < 12) {
    messages.push(
      `Good morning, ${name}. Click your Laptop whenever you want a distraction-free study block.`
    );
  } else {
    messages.push(
      `Small steps build warm places, ${name}. Everything on your desk is ready whenever you are.`
    );
  }

  return messages;
}
