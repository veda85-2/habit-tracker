import type { NativePlatformCapabilities } from './types';

/**
 * Modular capability inspection seam for future Capacitor Android packaging
 * (screen-time monitoring, distraction blocking, native alarm scheduling, hardware biometrics).
 */
export function getNativePlatformCapabilities(): NativePlatformCapabilities {
  const cap =
    typeof window !== 'undefined'
      ? (window as unknown as {
          Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
        }).Capacitor
      : undefined;

  const isNative = Boolean(cap?.isNativePlatform?.());
  const rawPlatform = cap?.getPlatform?.();
  const platform: NativePlatformCapabilities['platform'] =
    rawPlatform === 'android' || rawPlatform === 'ios' ? rawPlatform : 'web';

  const webAuthnAvailable =
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    Boolean(navigator.credentials);

  return {
    isCapacitorNative: isNative,
    platform,
    screenTimeAvailable: isNative && platform === 'android',
    distractionBlockingAvailable: isNative && platform === 'android',
    nativeAlarmsAvailable: isNative,
    biometricWebAuthnAvailable: webAuthnAvailable,
  };
}
