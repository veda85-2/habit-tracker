import { registerSW } from 'virtual:pwa-register';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function initServiceWorker(onNeedRefresh?: () => void): () => void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return () => {};
  }

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      onNeedRefresh?.();
    },
    onOfflineReady() {
      // Static shell assets cached; user data remains exclusively in memory / future backend.
    },
  });

  return () => {
    void updateSW;
  };
}
