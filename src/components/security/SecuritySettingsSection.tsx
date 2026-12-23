import { useEffect, useState } from 'react';
import {
  BookLock,
  Fingerprint,
  KeyRound,
  Lock,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  checkBiometricSupport,
  registerLocalBiometricCredential,
  type BiometricSupportInfo,
} from '../../services/securityService';
import type { AutoLockMinutes } from '../../types';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { PinDialogModal } from './PinDialogModal';

export function SecuritySettingsSection() {
  const navigate = useNavigate();
  const {
    profile,
    security,
    setAppPin,
    removeAppPin,
    setJournalPin,
    removeJournalPin,
    updateSecurityPreferences,
    lockAppNow,
    lockJournalNow,
    showToast,
  } = useApp();
  const { supabaseConfigured, signOutAllDevices } = useAuth();

  const [pinDialog, setPinDialog] = useState<{
    target: 'app' | 'journal';
    mode: 'setup' | 'change' | 'disable';
  } | null>(null);
  const [biometricInfo, setBiometricInfo] = useState<BiometricSupportInfo | null>(null);
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);

  useEffect(() => {
    void checkBiometricSupport().then(setBiometricInfo);
  }, []);

  const handleEnableBiometric = async () => {
    if (!security.appPinHash) {
      showToast({
        title: 'Set an App PIN first',
        description: 'A 6-digit backup PIN is required before enabling biometric unlock.',
        variant: 'neutral',
      });
      return;
    }

    if (security.biometricEnabled) {
      updateSecurityPreferences({ biometricEnabled: false, biometricCredentialId: null });
      showToast({ title: 'Biometric unlock disabled', variant: 'neutral' });
      return;
    }

    const res = await registerLocalBiometricCredential(profile.preferredName);
    if (res.ok && res.credentialId) {
      updateSecurityPreferences({
        biometricEnabled: true,
        biometricCredentialId: res.credentialId,
      });
      showToast({
        title: 'Biometric unlock ready',
        description: res.message,
        variant: 'sage',
      });
    } else {
      showToast({
        title: 'Biometric setup unavailable',
        description: res.message,
        variant: 'rose',
      });
    }
  };

  return (
    <Card padding="md" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-warm)] pb-3.5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-4.5 w-4.5 text-[var(--sage-deep)]" />
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
            Privacy &amp; security
          </h2>
        </div>
        {security.appPinHash && (
          <Button
            variant="secondary"
            size="sm"
            onClick={lockAppNow}
            leftIcon={<Lock className="h-3.5 w-3.5" />}
          >
            Lock app now
          </Button>
        )}
      </div>

      {/* Clear Distinction: Client Privacy vs Server Security */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
        <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/55 p-3.5 space-y-1">
          <p className="font-semibold text-[var(--text-strong)]">
            Client-side privacy controls (Active)
          </p>
          <p className="text-[var(--text-secondary)]">
            App PIN, Journal lock, inactivity lock, background lock, and local WebAuthn protect
            casual screen privacy. PINs are PBKDF2-SHA256 hashed in memory; plaintext is never stored.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/55 p-3.5 space-y-1">
          <p className="font-semibold text-[var(--text-strong)] flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 text-[var(--ochre-deep)]" />
            <span>
              Server-enforced security ({supabaseConfigured ? 'Configured' : 'Awaiting Phase 2'})
            </span>
          </p>
          <p className="text-[var(--text-secondary)]">
            Database row-level isolation, email/OAuth verification, and multi-device token revocation
            activate once Supabase authentication is connected.
          </p>
        </div>
      </div>

      {/* Application 6-digit PIN */}
      <div className="rounded-2xl border border-[var(--border-warm)] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-[var(--sage-deep)]" />
            <div>
              <p className="text-sm font-medium text-[var(--text-strong)]">
                Application 6-digit PIN
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {security.appPinHash ? 'Active for this session' : 'Optional lock screen disabled'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!security.appPinHash ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setPinDialog({ target: 'app', mode: 'setup' })}
              >
                Set 6-digit PIN
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPinDialog({ target: 'app', mode: 'change' })}
                >
                  Change PIN
                </Button>
                <Button
                  variant="rose"
                  size="sm"
                  onClick={() => setPinDialog({ target: 'app', mode: 'disable' })}
                >
                  Remove
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Auto-lock & Background Lock */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-warm)]">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              Auto-lock after inactivity
            </span>
            <select
              value={security.autoLockMinutes}
              disabled={!security.appPinHash}
              onChange={(e) =>
                updateSecurityPreferences({
                  autoLockMinutes: Number(e.target.value) as AutoLockMinutes,
                })
              }
              className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-strong)] disabled:opacity-50"
            >
              <option value={0}>Off</option>
              <option value={1}>After 1 minute</option>
              <option value={5}>After 5 minutes</option>
              <option value={15}>After 15 minutes</option>
            </select>
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-warm)] px-3.5 py-2 cursor-pointer">
            <span className="text-xs font-medium text-[var(--text-strong)]">
              Lock when returning from background
            </span>
            <input
              type="checkbox"
              disabled={!security.appPinHash}
              checked={security.lockOnBackground}
              onChange={(e) =>
                updateSecurityPreferences({ lockOnBackground: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--sage-deep)] cursor-pointer disabled:opacity-50"
            />
          </label>
        </div>

        {/* Biometric Unlock */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-warm)]">
          <div className="flex items-start gap-2.5 min-w-0">
            <Fingerprint className="h-4 w-4 shrink-0 text-[var(--sage-deep)] mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--text-strong)]">Biometric unlock</p>
              <p className="text-xs text-[var(--text-secondary)]">
                {biometricInfo?.platformAvailable
                  ? 'Platform authenticator (Touch ID / Windows Hello) available.'
                  : biometricInfo?.reason ?? 'Checking device WebAuthn support...'}
              </p>
            </div>
          </div>

          <Button
            variant={security.biometricEnabled ? 'rose' : 'secondary'}
            size="sm"
            disabled={!biometricInfo?.platformAvailable && !security.biometricEnabled}
            onClick={handleEnableBiometric}
          >
            {security.biometricEnabled ? 'Disable biometrics' : 'Enable biometrics'}
          </Button>
        </div>
      </div>

      {/* Separate Journal Privacy Lock */}
      <div className="rounded-2xl border border-[var(--border-warm)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <BookLock className="h-4 w-4 shrink-0 text-[var(--rose-deep)] mt-0.5" />
          <div>
            <p className="text-sm font-medium text-[var(--text-strong)]">
              Separate journal privacy lock
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {security.journalPinHash
                ? 'Reflections require a separate 6-digit PIN when opened.'
                : 'Shield personal journal entries with an independent PIN.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!security.journalPinHash ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPinDialog({ target: 'journal', mode: 'setup' })}
            >
              Lock journal
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  lockJournalNow();
                  showToast({ title: 'Journal locked', variant: 'neutral' });
                }}
              >
                Lock now
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPinDialog({ target: 'journal', mode: 'change' })}
              >
                Change PIN
              </Button>
              <Button
                variant="rose"
                size="sm"
                onClick={() => setPinDialog({ target: 'journal', mode: 'disable' })}
              >
                Remove
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Logout from all devices */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="text-xs text-[var(--text-secondary)]">
          <p className="font-medium text-[var(--text-strong)]">Session revocation</p>
          <p>
            {supabaseConfigured
              ? 'Signs out every authenticated session via Supabase.'
              : 'Requires Phase 2 Supabase Auth for server-wide sign-out.'}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setLogoutAllOpen(true)}
          leftIcon={<LogOut className="h-3.5 w-3.5" />}
        >
          Logout from all devices
        </Button>
      </div>

      {pinDialog && (
        <PinDialogModal
          open={Boolean(pinDialog)}
          onClose={() => setPinDialog(null)}
          mode={pinDialog.mode}
          title={
            pinDialog.target === 'journal'
              ? pinDialog.mode === 'disable'
                ? 'Remove journal PIN'
                : pinDialog.mode === 'change'
                  ? 'Change journal PIN'
                  : 'Set journal privacy PIN'
              : pinDialog.mode === 'disable'
                ? 'Disable app PIN'
                : pinDialog.mode === 'change'
                  ? 'Change app PIN'
                  : 'Set 6-digit app PIN'
          }
          subtitle={
            pinDialog.target === 'journal'
              ? 'Protects access to your private reflections.'
              : 'Protects access when Bloom locks or returns from background.'
          }
          existingPinHash={
            pinDialog.target === 'journal' ? security.journalPinHash : security.appPinHash
          }
          onSavePin={async (pin) => {
            if (pinDialog.target === 'journal') {
              await setJournalPin(pin);
              showToast({ title: 'Journal privacy PIN saved', variant: 'sage' });
            } else {
              await setAppPin(pin);
              showToast({ title: 'Application PIN saved', variant: 'sage' });
            }
          }}
          onDisablePin={() => {
            if (pinDialog.target === 'journal') {
              removeJournalPin();
              showToast({ title: 'Journal lock removed', variant: 'neutral' });
            } else {
              removeAppPin();
              showToast({ title: 'Application lock removed', variant: 'neutral' });
            }
          }}
        />
      )}

      <ConfirmDialog
        open={logoutAllOpen}
        onClose={() => setLogoutAllOpen(false)}
        title="Log out from all devices?"
        description={
          supabaseConfigured
            ? 'This revokes your active Supabase sessions on every device.'
            : 'In Phase 1 Demo Mode, this clears your local demo session and returns to the landing screen. Server-side multi-device sign-out activates in Phase 2.'
        }
        confirmLabel="Sign out everywhere"
        onConfirm={async () => {
          const res = await signOutAllDevices();
          showToast({
            title: res.ok ? 'Signed out' : 'Sign out status',
            description: res.message,
            variant: res.ok ? 'sage' : 'rose',
          });
          if (res.ok) navigate('/');
        }}
      />
    </Card>
  );
}
