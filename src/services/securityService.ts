import type { HashedPinRecord, SecurityPreferences } from '../types';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const buf = new ArrayBuffer(hex.length / 2);
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isValidSixDigitPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

/**
 * Derives a salted PBKDF2-SHA256 hash using Web Crypto API.
 * Plaintext PINs are never persisted or retained in application state or storage.
 */
export async function hashPin(pin: string): Promise<HashedPinRecord> {
  if (!isValidSixDigitPin(pin)) {
    throw new Error('PIN must be exactly 6 digits.');
  }
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const saltHex = bytesToHex(saltBytes);
  const hashHex = await derivePinHashHex(pin, saltBytes);
  return { hashHex, saltHex };
}

export async function verifyPin(pin: string, record: HashedPinRecord): Promise<boolean> {
  if (!isValidSixDigitPin(pin)) return false;
  const saltBytes = hexToBytes(record.saltHex);
  const candidateHex = await derivePinHashHex(pin, saltBytes);
  return constantTimeEqualHex(candidateHex, record.hashHex);
}

async function derivePinHashHex(
  pin: string,
  saltBytes: Uint8Array<ArrayBuffer>
): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return bytesToHex(new Uint8Array(derivedBits));
}

const SECURITY_STORAGE_PREFIX = 'bloom_device_lock_v1_';

export const DEFAULT_SECURITY_PREFERENCES: SecurityPreferences = {
  appPinHash: null,
  journalPinHash: null,
  autoLockMinutes: 5,
  lockOnBackground: true,
  biometricEnabled: false,
  biometricCredentialId: null,
};

function isHashedPinRecord(value: unknown): value is HashedPinRecord {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.hashHex === 'string' && typeof v.saltHex === 'string';
}

/**
 * Loads non-plaintext salted PBKDF2 lock settings scoped by user/workspace ID
 * so locks persist across reloads instead of resetting in memory.
 */
export function loadLocalSecurityPreferences(scopeKey: string): SecurityPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_SECURITY_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(`${SECURITY_STORAGE_PREFIX}${scopeKey}`);
    if (!raw) return { ...DEFAULT_SECURITY_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<SecurityPreferences>;
    return {
      appPinHash: isHashedPinRecord(parsed.appPinHash) ? parsed.appPinHash : null,
      journalPinHash: isHashedPinRecord(parsed.journalPinHash) ? parsed.journalPinHash : null,
      autoLockMinutes:
        parsed.autoLockMinutes === 0 ||
        parsed.autoLockMinutes === 1 ||
        parsed.autoLockMinutes === 5 ||
        parsed.autoLockMinutes === 15
          ? parsed.autoLockMinutes
          : 5,
      lockOnBackground:
        typeof parsed.lockOnBackground === 'boolean' ? parsed.lockOnBackground : true,
      biometricEnabled: Boolean(parsed.biometricEnabled),
      biometricCredentialId:
        typeof parsed.biometricCredentialId === 'string' ? parsed.biometricCredentialId : null,
    };
  } catch {
    return { ...DEFAULT_SECURITY_PREFERENCES };
  }
}

export function saveLocalSecurityPreferences(
  scopeKey: string,
  security: SecurityPreferences
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${SECURITY_STORAGE_PREFIX}${scopeKey}`,
      JSON.stringify(security)
    );
  } catch {
    // Ignore storage quota restrictions gracefully
  }
}

export function clearLocalSecurityPreferences(scopeKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${SECURITY_STORAGE_PREFIX}${scopeKey}`);
  } catch {
    // Ignore
  }
}

export interface BiometricSupportInfo {
  supported: boolean;
  platformAvailable: boolean;
  reason?: string;
}

export async function checkBiometricSupport(): Promise<BiometricSupportInfo> {
  if (typeof window === 'undefined' || !('PublicKeyCredential' in window)) {
    return {
      supported: false,
      platformAvailable: false,
      reason: 'Device biometrics are not supported in this browser.',
    };
  }
  if (!window.isSecureContext) {
    return {
      supported: false,
      platformAvailable: false,
      reason: 'Biometric unlock requires a secure connection (HTTPS or localhost).',
    };
  }
  try {
    const available =
      await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    return {
      supported: true,
      platformAvailable: available,
      reason: available
        ? undefined
        : 'No platform biometric sensor (Touch ID / Windows Hello) detected on this device.',
    };
  } catch {
    return {
      supported: true,
      platformAvailable: false,
      reason: 'Unable to query device biometric availability.',
    };
  }
}

export async function registerLocalBiometricCredential(
  userName: string
): Promise<{ ok: boolean; credentialId?: string; message: string }> {
  const support = await checkBiometricSupport();
  if (!support.supported || !support.platformAvailable) {
    return {
      ok: false,
      message: support.reason ?? 'Biometric authenticator unavailable.',
    };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = crypto.getRandomValues(new Uint8Array(16));
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'Bloom Personal Companion' },
        user: {
          id: userId,
          name: userName || 'bloom-user',
          displayName: userName || 'Bloom User',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
        },
        timeout: 45_000,
      },
    })) as PublicKeyCredential | null;

    if (!credential) {
      return { ok: false, message: 'Biometric setup was cancelled.' };
    }

    return {
      ok: true,
      credentialId: bytesToHex(new Uint8Array(credential.rawId)),
      message: 'Device biometric unlock enabled for quick privacy lock access.',
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : 'Biometric prompt was cancelled or unavailable.',
    };
  }
}

export async function verifyLocalBiometricUnlock(
  credentialIdHex: string
): Promise<{ ok: boolean; message: string }> {
  const support = await checkBiometricSupport();
  if (!support.supported || !support.platformAvailable) {
    return {
      ok: false,
      message: support.reason ?? 'Biometric unlock is unavailable on this device.',
    };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            type: 'public-key',
            id: hexToBytes(credentialIdHex),
          },
        ],
        userVerification: 'required',
        timeout: 45_000,
      },
    });
    if (!assertion) {
      return { ok: false, message: 'Biometric check was cancelled.' };
    }
    return { ok: true, message: 'Unlocked via device biometrics.' };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : 'Biometric unlock could not be verified.',
    };
  }
}
