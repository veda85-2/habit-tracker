import type { SecurityPreferences } from '../types';

export interface ActiveLockCapabilities {
  hasAppPin: boolean;
  hasJournalPin: boolean;
  hasAnyPin: boolean;
  needsInactivityWatcher: boolean;
  needsBackgroundWatcher: boolean;
}

/**
 * Computes which lock watchers should actually be active from the latest PIN settings.
 */
export function getActiveLockCapabilities(
  security: SecurityPreferences
): ActiveLockCapabilities {
  const hasAppPin = Boolean(security.appPinHash);
  const hasJournalPin = Boolean(security.journalPinHash);
  const hasAnyPin = hasAppPin || hasJournalPin;

  return {
    hasAppPin,
    hasJournalPin,
    hasAnyPin,
    needsInactivityWatcher: hasAnyPin && security.autoLockMinutes > 0,
    needsBackgroundWatcher: hasAnyPin && security.lockOnBackground,
  };
}

export interface LockActionDecision {
  lockApp: boolean;
  lockJournal: boolean;
}

/**
 * Evaluates whether background return (visibilitychange/focus) should lock the app/journal
 * using the latest live SecurityPreferences snapshot.
 */
export function evaluateBackgroundReturnLock(params: {
  security: SecurityPreferences;
  wasHidden: boolean;
  visibilityState: DocumentVisibilityState | string;
}): LockActionDecision {
  if (!params.wasHidden || params.visibilityState !== 'visible') {
    return { lockApp: false, lockJournal: false };
  }
  if (!params.security.lockOnBackground) {
    return { lockApp: false, lockJournal: false };
  }
  return {
    lockApp: Boolean(params.security.appPinHash),
    lockJournal: Boolean(params.security.journalPinHash),
  };
}

/**
 * Evaluates whether an inactivity interval tick should lock the app/journal
 * using the latest live SecurityPreferences snapshot.
 */
export function evaluateInactivityLock(params: {
  security: SecurityPreferences;
  lastActivityAt: number;
  now: number;
  isAppLocked: boolean;
  isJournalUnlocked: boolean;
}): LockActionDecision {
  if (params.security.autoLockMinutes <= 0) {
    return { lockApp: false, lockJournal: false };
  }
  const hasAnyPin = Boolean(params.security.appPinHash || params.security.journalPinHash);
  if (!hasAnyPin) {
    return { lockApp: false, lockJournal: false };
  }
  const idleMs = params.now - params.lastActivityAt;
  if (idleMs < params.security.autoLockMinutes * 60_000) {
    return { lockApp: false, lockJournal: false };
  }
  return {
    lockApp: Boolean(params.security.appPinHash && !params.isAppLocked),
    lockJournal: Boolean(params.security.journalPinHash && params.isJournalUnlocked),
  };
}
