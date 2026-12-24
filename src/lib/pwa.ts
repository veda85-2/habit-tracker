import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaState {
  canInstall: boolean;
  isStandalone: boolean;
  needRefresh: boolean;
  offlineReady: boolean;
  updateDismissed: boolean;
}

type Listener = () => void;

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let initialized = false;
const listeners = new Set<Listener>();

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as { standalone?: boolean };
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches || nav.standalone
  );
}

let state: PwaState = {
  canInstall: false,
  isStandalone: detectStandalone(),
  needRefresh: false,
  offlineReady: false,
  updateDismissed: false,
};

function notifyListeners(): void {
  for (const fn of listeners) {
    fn();
  }
}

function setState(patch: Partial<PwaState>): void {
  state = { ...state, ...patch };
  notifyListeners();
}

export function initServiceWorker(onNeedRefresh?: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  if (!initialized) {
    initialized = true;

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      deferredInstallPrompt = event as BeforeInstallPromptEvent;
      setState({ canInstall: true });
    };

    const handleAppInstalled = () => {
      deferredInstallPrompt = null;
      setState({ canInstall: false, isStandalone: true });
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    if ('serviceWorker' in navigator) {
      updateSWFn = registerSW({
        immediate: true,
        onNeedRefresh() {
          setState({ needRefresh: true, updateDismissed: false });
          onNeedRefresh?.();
        },
        onOfflineReady() {
          setState({ offlineReady: true });
        },
      });
    }
  }

  return () => {};
}

export function getPwaSnapshot(): PwaState {
  return state;
}

export function subscribePwaState(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePwa(): PwaState {
  return useSyncExternalStore(subscribePwaState, getPwaSnapshot, getPwaSnapshot);
}

export async function promptInstallApp(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredInstallPrompt) return 'unavailable';
  const promptEvent = deferredInstallPrompt;
  await promptEvent.prompt();
  const choice = await promptEvent.userChoice;
  if (choice.outcome === 'accepted') {
    deferredInstallPrompt = null;
    setState({ canInstall: false, isStandalone: true });
  }
  return choice.outcome;
}

export async function applyAppUpdate(): Promise<void> {
  if (updateSWFn) {
    setState({ needRefresh: false });
    await updateSWFn(true);
    return;
  }
  window.location.reload();
}

export function dismissAppUpdateNotice(): void {
  setState({ updateDismissed: true });
}
