import { useEffect, useState, type FormEvent } from 'react';
import { Fingerprint, Lock } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { isValidSixDigitPin } from '../../services/securityService';
import { AnimeCompanion } from '../companion/AnimeCompanion';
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

  const lockActive = Boolean(isAppLocked && security.appPinHash);

  useEffect(() => {
    if (!lockActive) {
      setPin('');
      setError('');
      setChecking(false);
    }
  }, [lockActive]);

  if (!lockActive) return null;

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
      aria-label="Bloom privacy lock"
      className="fixed inset-0 z-50 bg-[#160D30]/95 backdrop-blur-md flex items-center justify-center px-4 py-8"
    >
      <div className="w-full max-w-sm rounded-3xl border border-[#E8D9FF]/20 bg-[var(--bg-card)] p-6 sm:p-8 shadow-[var(--shadow-editorial)] text-center space-y-5">
        <div className="flex justify-center">
          <AnimeCompanion
            state="sleeping"
            name={profile.companionName}
            animationsEnabled={profile.animationsEnabled}
            size="md"
          />
        </div>

        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--violet-soft)] px-3 py-1 text-[11px] font-bold text-[var(--violet-deep)]">
            <Lock className="h-3 w-3" />
            <span>Locked</span>
          </span>
          <h1 className="font-editorial text-2xl font-extrabold text-[var(--text-strong)]">
            Bloom is sleeping
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Enter your 6-digit privacy PIN to continue.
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
            className="w-full rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/55 px-4 py-3 text-center text-xl tracking-[0.45em] text-[var(--text-strong)] placeholder:tracking-normal"
          />
          {error && <p className="text-xs text-[#D93D43]">{error}</p>}
          <Button type="submit" variant="primary" className="w-full" loading={checking}>
            Unlock Bloom
          </Button>
        </form>

        {security.biometricEnabled && security.biometricCredentialId && (
          <Button
            variant="secondary"
            className="w-full"
            onClick={handleBiometric}
            leftIcon={<Fingerprint className="h-4 w-4 text-[#762BEE]" />}
          >
            Unlock with biometrics
          </Button>
        )}

        <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
          Quick screen privacy active on this device.
        </p>
      </div>
    </div>
  );
}
