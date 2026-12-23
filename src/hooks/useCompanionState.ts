import { useEffect, useState } from 'react';
import type { CompanionState, ReminderPersonality } from '../types';

interface UseCompanionStateParams {
  companionName: string;
  personality: ReminderPersonality;
  scheduledCount: number;
  completedCount: number;
  companionBurst: 'waving' | 'happy-jump' | 'playful' | 'celebrating' | null;
  triggerPlayful: () => void;
  modeOverride?: CompanionState;
  inactivityTimeoutMs?: number;
}

export function useCompanionState({
  companionName,
  personality,
  scheduledCount,
  completedCount,
  companionBurst,
  triggerPlayful,
  modeOverride,
  inactivityTimeoutMs = 45_000,
}: UseCompanionStateParams): {
  state: CompanionState;
  caption: string;
  onInteract: () => void;
} {
  const [isInactive, setIsInactive] = useState(false);

  useEffect(() => {
    if (modeOverride) return;
    let timer = window.setTimeout(() => setIsInactive(true), inactivityTimeoutMs);

    const reset = () => {
      setIsInactive(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIsInactive(true), inactivityTimeoutMs);
    };

    window.addEventListener('pointerdown', reset, { passive: true });
    window.addEventListener('keydown', reset, { passive: true });

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', reset);
      window.removeEventListener('keydown', reset);
    };
  }, [inactivityTimeoutMs, modeOverride]);

  const hour = new Date().getHours();
  const isNight = hour >= 22 || hour < 6;

  let state: CompanionState = 'idle';
  if (modeOverride) {
    state = modeOverride;
  } else if (companionBurst) {
    state = companionBurst;
  } else if (isInactive) {
    state = 'sleeping';
  } else if (scheduledCount > 0 && completedCount === scheduledCount) {
    state = 'celebrating';
  } else if (isNight) {
    state = 'sleepy';
  } else if (scheduledCount > 0 && completedCount < scheduledCount) {
    state = 'encouraging';
  }

  const caption = getCompanionCaption(
    state,
    companionName,
    personality,
    scheduledCount - completedCount
  );

  return {
    state,
    caption,
    onInteract: () => {
      setIsInactive(false);
      triggerPlayful();
    },
  };
}

function getCompanionCaption(
  state: CompanionState,
  name: string,
  personality: ReminderPersonality,
  remaining: number
): string {
  switch (state) {
    case 'waving':
      return `${name} is happy to see you.`;
    case 'celebrating':
    case 'happy-jump':
    case 'flower-celebration':
      return personality === 'focused'
        ? `${name}: All clear.`
        : `${name} is celebrating your progress!`;
    case 'sleeping':
      return `${name} is resting quietly. Tap to wake.`;
    case 'sleepy':
      return `${name} is winding down for the evening.`;
    case 'studying':
    case 'reading':
    case 'writing':
      return `${name} is studying alongside you.`;
    case 'listening':
      return `${name} is tuned into your study mix.`;
    case 'pointing-watch':
      return `${name} is nudging you on schedule.`;
    case 'playful':
      return personality === 'encouraging'
        ? `${name}: One small step at a time!`
        : `${name} smiles back at you.`;
    case 'encouraging':
      if (personality === 'focused') {
        return `${remaining} item${remaining === 1 ? '' : 's'} remaining today.`;
      }
      if (personality === 'encouraging') {
        return `${name} is cheering you on — ${remaining} step${remaining === 1 ? '' : 's'} left.`;
      }
      return `${remaining} calm step${remaining === 1 ? '' : 's'} ahead today.`;
    default:
      return `${name} is keeping you calm company.`;
  }
}
