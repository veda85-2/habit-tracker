import { useEffect, useState } from 'react';
import {
  BookLock,
  Fingerprint,
  KeyRound,
  Lock,
  LogOut,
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
        description: 'Set a 6-digit backup PIN before enabling biometric unlock.',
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
        title: 'Biometric unlock enabled',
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
          <ShieldCheck className="h-4.5 w-4.5 text-[#762BEE]" />
          <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
            Privacy &amp; app lock
          </h2>
        </div>
        {security.appPinHash && (
          <Button
            variant="secondary"
            size="sm"
            onClick={lockAppNow}
            leftIcon={<Lock className="h-3.5 w-3.5" />}
          >
            Lock now
          </Button>
        )}
      </div>

      {/* Application 6-digit PIN */}
      <div className="rounded-2xl border border-[var(--border-warm)] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-[#762BEE]" />
            <div>
              <p className="text-sm font-semibold text-[var(--text-strong)]">
                Application 6-digit PIN
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {security.appPinHash
                  ? 'Active on this device across reloads'
                  : 'Optional privacy lock disabled'}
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
            <span className="font-semibold text-[var(--text-secondary)]">
              Auto-lock after inactivity
            </span>
            <select
              value={security.autoLockMinutes}
              disabled={!security.appPinHash && !security.journalPinHash}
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
            <span className="text-xs font-semibold text-[var(--text-strong)]">
              Lock when switching tabs
            </span>
            <input
              type="checkbox"
              disabled={!security.appPinHash && !security.journalPinHash}
              checked={security.lockOnBackground}
              onChange={(e) =>
                updateSecurityPreferences({ lockOnBackground: e.target.checked })
              }
              className="h-4 w-4 accent-[#762BEE] cursor-pointer disabled:opacity-50"
            />
          </label>
        </div>

        {/* Biometric Unlock */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-warm)]">
          <div className="flex items-start gap-2.5 min-w-0">
            <Fingerprint className="h-4 w-4 shrink-0 text-[#762BEE] mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--text-strong)]">
                Device biometric unlock
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {biometricInfo?.platformAvailable
                  ? 'Touch ID, Face ID, or Windows Hello is available on this device.'
                  : biometricInfo?.reason ?? 'Checking device biometric support...'}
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
          <BookLock className="h-4 w-4 shrink-0 text-[#FF686B] mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[var(--text-strong)]">
              Private journal lock
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {security.journalPinHash
                ? 'Reflections require your 6-digit diary PIN.'
                : 'Shield your diary pages with a separate PIN.'}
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
          <p className="font-semibold text-[var(--text-strong)]">Active sessions</p>
          <p>
            {supabaseConfigured
              ? 'Sign out across every browser and device linked to your account.'
              : 'Clears your local preview session on this browser.'}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setLogoutAllOpen(true)}
          leftIcon={<LogOut className="h-3.5 w-3.5" />}
        >
          Log out all devices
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
                  : 'Set journal PIN'
              : pinDialog.mode === 'disable'
                ? 'Disable app PIN'
                : pinDialog.mode === 'change'
                  ? 'Change app PIN'
                  : 'Set 6-digit app PIN'
          }
          subtitle={
            pinDialog.target === 'journal'
              ? 'Protects access to your diary reflections.'
              : 'Protects Bloom whenever locked or reopened.'
          }
          existingPinHash={
            pinDialog.target === 'journal' ? security.journalPinHash : security.appPinHash
          }
          onSavePin={async (pin) => {
            if (pinDialog.target === 'journal') {
              await setJournalPin(pin);
              showToast({ title: 'Journal PIN saved', variant: 'sage' });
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
            ? 'This signs out every active session linked to your account.'
            : 'This clears your local preview session and returns home.'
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
