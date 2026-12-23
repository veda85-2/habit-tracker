import type {
  CompanionInteractionFrequency,
  CompanionPersonalityMode,
  MoodType,
} from '../types';

export interface DialogueContext {
  preferredName: string;
  companionName: string;
  personality: CompanionPersonalityMode;
  frequency: CompanionInteractionFrequency;
  hour: number;
  currentTaskTitle?: string;
  upcomingDeadlineTitle?: string;
  justCompletedFocus?: boolean;
  breakMinutesRemaining?: number;
  completedGoalsCount?: number;
  latestMood?: MoodType;
}

/**
 * Deterministic rule-based companion dialogue engine.
 * Responds to real workspace context with encouragement and gentle humor—never guilt or shame.
 */
export function buildCompanionDialogue(ctx: DialogueContext): string {
  const {
    preferredName,
    companionName,
    personality,
    frequency,
    hour,
    currentTaskTitle,
    upcomingDeadlineTitle,
    justCompletedFocus,
    breakMinutesRemaining,
    completedGoalsCount = 0,
    latestMood,
  } = ctx;

  if (frequency === 'quiet' && !justCompletedFocus && !breakMinutesRemaining) {
    return currentTaskTitle
      ? `${currentTaskTitle} is lined up when you're ready.`
      : `${companionName} is keeping quiet study company.`;
  }

  const effectiveStyle: Exclude<CompanionPersonalityMode, 'adaptive'> =
    personality === 'adaptive'
      ? latestMood === 'Tired' || latestMood === 'Overwhelmed'
        ? 'calm-companion'
        : hour >= 9 && hour < 17 && (currentTaskTitle || upcomingDeadlineTitle)
          ? 'strict-mentor'
          : 'best-friend'
      : personality;

  if (justCompletedFocus) {
    if (effectiveStyle === 'strict-mentor') {
      return `Clean focus block, ${preferredName}. Stand up, stretch your shoulders, then decide the next step.`;
    }
    if (effectiveStyle === 'best-friend') {
      return `We actually crushed that block, ${preferredName}! Tea or coffee refill time?`;
    }
    return `Well done finishing that session quietly, ${preferredName}. Let your eyes rest for a minute.`;
  }

  if (breakMinutesRemaining !== undefined && breakMinutesRemaining > 0) {
    if (effectiveStyle === 'strict-mentor') {
      return `${breakMinutesRemaining}m break timer running—unwind completely so you return sharp.`;
    }
    if (effectiveStyle === 'best-friend') {
      return `${breakMinutesRemaining} minutes off the clock! Want a quick color-word round or just daydream?`;
    }
    return `Slow shoulders, soft breathing. You have ${breakMinutesRemaining} calm minutes.`;
  }

  if (latestMood === 'Overwhelmed' || latestMood === 'Tired') {
    return effectiveStyle === 'strict-mentor'
      ? `Trim the list down to one small step today, ${preferredName}. Clarity beats overload.`
      : `Low battery day? Totally allowed. Pick the tiniest task and let's go gently.`;
  }

  if (upcomingDeadlineTitle) {
    if (effectiveStyle === 'strict-mentor') {
      return `Heads up, ${preferredName}: "${upcomingDeadlineTitle}" is coming up. Knock out 15 minutes right now.`;
    }
    if (effectiveStyle === 'best-friend') {
      return `"${upcomingDeadlineTitle}" is peeking on our calendar—start one tiny warm-up block with me?`;
    }
    return `"${upcomingDeadlineTitle}" is ahead on your schedule whenever you want a quiet start.`;
  }

  if (completedGoalsCount > 0 && hour >= 18) {
    return effectiveStyle === 'best-friend'
      ? `${completedGoalsCount} goal milestone${completedGoalsCount > 1 ? 's' : ''} already checked off—not bad at all!`
      : `Look how far you've walked in your Journey already, ${preferredName}.`;
  }

  if (currentTaskTitle) {
    if (effectiveStyle === 'strict-mentor') {
      return `Next priority: ${currentTaskTitle}. Close extra tabs and set a 25-minute timer.`;
    }
    if (effectiveStyle === 'best-friend') {
      return `Ready to tackle "${currentTaskTitle}" together? I brought headphones.`;
    }
    return `Whenever you feel settled, "${currentTaskTitle}" is waiting calmly.`;
  }

  if (hour < 12) {
    return effectiveStyle === 'best-friend'
      ? `Morning, ${preferredName}! One small win before noon makes the whole day lighter.`
      : `Good morning, ${preferredName}. A quiet room awaits your first step.`;
  }
  if (hour < 18) {
    return effectiveStyle === 'strict-mentor'
      ? `Afternoon sprint window open, ${preferredName}. Pick one high-impact target.`
      : `Afternoon check-in: warm tea and steady pacing go a long way.`;
  }
  return `Evening wind-down time, ${preferredName}. Capture a quick reflection or celebrate what got done.`;
}

export interface BreakTriviaItem {
  id: string;
  kind: 'riddle' | 'fact' | 'quip';
  prompt: string;
  answer?: string;
}

export const BREAK_ROOM_CURIOSITIES: BreakTriviaItem[] = [
  {
    id: 'rid-1',
    kind: 'riddle',
    prompt: 'I have keys that open no locks, space without a room, and let you enter without moving. What am I?',
    answer: 'A keyboard!',
  },
  {
    id: 'rid-2',
    kind: 'riddle',
    prompt: 'The more you take away from me, the bigger I grow. What am I?',
    answer: 'A hole (or an empty outline!).',
  },
  {
    id: 'rid-3',
    kind: 'riddle',
    prompt: 'I run all day without legs and ring without fingers. What keeps every Pomodoro honest?',
    answer: 'A clock timer.',
  },
  {
    id: 'fact-1',
    kind: 'fact',
    prompt: 'Research on the Zeigarnik effect shows taking a brief 5-minute break before exhaustion actually helps memory consolidate cleanly.',
  },
  {
    id: 'fact-2',
    kind: 'fact',
    prompt: 'Looking at a point 20+ feet away for 20 seconds relaxes the ciliary focus muscles in your eyes after reading code or circuits.',
  },
  {
    id: 'fact-3',
    kind: 'fact',
    prompt: 'Claude Shannon designed boolean digital relay circuits in his 1937 master’s thesis—now considered one of the most influential theses ever written.',
  },
  {
    id: 'quip-1',
    kind: 'quip',
    prompt: 'Mochi the cat insists stretching your wrists right now improves debugging accuracy by roughly 100%.',
  },
];
