import { useEffect, useState } from 'react';
import type { CompanionState, ReminderPersonality } from '../types';

interface UseCompanionStateParams {
  companionName: string;
  personality: ReminderPersonality;
  scheduledCount: number;
  completedCount: number;
  companionBurst: 'waving' | 'happy-jump' | 'playful' | null;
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
  const isNight = hour >= 21 || hour < 6;

  let state: CompanionState = 'idle';
  if (modeOverride) {
    state = modeOverride;
  } else if (companionBurst) {
    state = companionBurst;
  } else if (isInactive) {
    state = 'sleeping';
  } else if (scheduledCount > 0 && completedCount === scheduledCount) {
    state = 'flower-celebration';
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
    case 'happy-jump':
      return personality === 'focused'
        ? `${name}: Clean check-in.`
        : `${name} did a happy hop!`;
    case 'flower-celebration':
      return `${name} picked a blossom for your finished day.`;
    case 'sleeping':
      return `${name} is resting quietly. Tap to wake.`;
    case 'sleepy':
      return `${name} is winding down for the night.`;
    case 'reading':
      return `${name} is studying quietly beside you.`;
    case 'playful':
      return personality === 'encouraging'
        ? `${name}: One gentle step at a time!`
        : `${name} wiggles an ear playfully.`;
    case 'encouraging':
      if (personality === 'focused') {
        return `${remaining} habit${remaining === 1 ? '' : 's'} remaining today.`;
      }
      if (personality === 'encouraging') {
        return `${name} is cheering you on — ${remaining} step${remaining === 1 ? '' : 's'} left.`;
      }
      return `${remaining} unhurried step${remaining === 1 ? '' : 's'} waiting today.`;
    case 'ear-wiggle':
    case 'blinking':
    case 'idle':
    default:
      return `${name} is keeping you calm company.`;
  }
}
