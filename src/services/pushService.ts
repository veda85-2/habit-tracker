export type NotificationPermissionState = NotificationPermission | 'unsupported';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.requestPermission();
}

export function showBrowserNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-192x192.png',
    });
  } catch {
    // Some mobile contexts require SW registration.showNotification instead of constructor
  }
}

export interface WebPushReadiness {
  supported: boolean;
  serviceWorkerReady: boolean;
  existingSubscriptionEndpoint: string | null;
  backendConfigured: boolean;
}

/**
 * Phase 2 Web Push integration layer.
 * Inspects browser PushManager capabilities and prepares subscription wiring once
 * a VAPID public key + Supabase Edge Function delivery endpoint are configured.
 */
export async function getWebPushReadiness(): Promise<WebPushReadiness> {
  const supported =
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window;

  if (!supported) {
    return {
      supported: false,
      serviceWorkerReady: false,
      existingSubscriptionEndpoint: null,
      backendConfigured: false,
    };
  }

  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) {
      return {
        supported: true,
        serviceWorkerReady: false,
        existingSubscriptionEndpoint: null,
        backendConfigured: Boolean(import.meta.env.VITE_VAPID_PUBLIC_KEY),
      };
    }
    const sub = await reg.pushManager.getSubscription();
    return {
      supported: true,
      serviceWorkerReady: true,
      existingSubscriptionEndpoint: sub?.endpoint ?? null,
      backendConfigured: Boolean(import.meta.env.VITE_VAPID_PUBLIC_KEY),
    };
  } catch {
    return {
      supported: true,
      serviceWorkerReady: false,
      existingSubscriptionEndpoint: null,
      backendConfigured: false,
    };
  }
}

export async function subscribeToWebPush(): Promise<{
  ok: boolean;
  requiresBackend?: boolean;
  message: string;
}> {
  const vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim();
  if (!vapidKey) {
    return {
      ok: false,
      requiresBackend: true,
      message:
        'Web Push delivery requires Phase 2 VAPID keys and a Supabase Edge Function scheduler. In-app reminders are active while Bloom is open.',
    };
  }

  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { ok: false, message: 'Push notifications are not supported in this browser.' };
  }

  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: vapidKey,
  });

  return {
    ok: true,
    message: `Push subscription registered (${sub.endpoint.slice(0, 32)}...).`,
  };
}

export function isTimeInQuietHours(
  currentHHmm: string,
  quietStart: string,
  quietEnd: string
): boolean {
  if (quietStart === quietEnd) return false;
  if (quietStart < quietEnd) {
    // Same day range e.g. 13:00 to 15:00
    return currentHHmm >= quietStart && currentHHmm < quietEnd;
  }
  // Overnight range e.g. 22:00 to 07:00
  return currentHHmm >= quietStart || currentHHmm < quietEnd;
}
