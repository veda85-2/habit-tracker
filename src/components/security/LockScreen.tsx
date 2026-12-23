import { useState, type FormEvent } from 'react';
import { Fingerprint, Lock } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { isValidSixDigitPin } from '../../services/securityService';
import { MisoCompanion } from '../companion/MisoCompanion';
import { Button } from '../ui/Button';

export function LockScreen() {
  const {
    profile,
    security,
    isAppLocked,
    unlockAppWithPin,
    unlockAppWithBiometric,
  } = useApp();

  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  if (!isAppLocked || !security.appPinHash) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidSixDigitPin(pin)) {
      setError('Enter your 6-digit PIN.');
      return;
    }
    setChecking(true);
    const valid = await unlockAppWithPin(pin);
    setChecking(false);
    if (!valid) {
      setError('Incorrect PIN. Please try again.');
      setPin('');
    } else {
      setError('');
      setPin('');
    }
  };

  const handleBiometric = async () => {
    setError('');
    const res = await unlockAppWithBiometric();
    if (!res.ok) {
      setError(res.message);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Application privacy lock"
      className="fixed inset-0 z-50 bg-[var(--bg-canvas)] paper-grain flex items-center justify-center px-4 py-8"
    >
      <div className="w-full max-w-sm rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-[var(--shadow-editorial)] text-center space-y-5">
        <div className="flex justify-center">
          <MisoCompanion
            state="sleeping"
            name={profile.companionName}
            animationsEnabled={profile.animationsEnabled}
            size="sm"
          />
        </div>

        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sage-soft)] px-3 py-1 text-[11px] font-medium text-[var(--sage-deep)]">
            <Lock className="h-3 w-3" />
            <span>Privacy Lock</span>
          </span>
          <h1 className="font-editorial text-2xl font-semibold text-[var(--text-strong)]">
            Bloom is resting
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Enter your 6-digit client-side privacy PIN to resume.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
              if (error) setError('');
            }}
            placeholder="••••••"
            aria-label="6-digit unlock PIN"
            autoFocus
            className="w-full rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/50 px-4 py-3 text-center text-xl tracking-[0.45em] text-[var(--text-strong)] placeholder:tracking-normal"
          />
          {error && <p className="text-xs text-[#9E4F47]">{error}</p>}
          <Button type="submit" variant="primary" className="w-full" loading={checking}>
            Unlock Bloom
          </Button>
        </form>

        {security.biometricEnabled && security.biometricCredentialId && (
          <Button
            variant="secondary"
            className="w-full"
            onClick={handleBiometric}
            leftIcon={<Fingerprint className="h-4 w-4 text-[var(--sage-deep)]" />}
          >
            Unlock with biometrics
          </Button>
        )}

        <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
          Frontend privacy protection while open. Server-enforced security connects via Supabase in
          Phase 2.
        </p>
      </div>
    </div>
  );
}
