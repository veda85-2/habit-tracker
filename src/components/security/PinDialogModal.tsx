import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { isValidSixDigitPin, verifyPin } from '../../services/securityService';
import type { HashedPinRecord } from '../../types';
import { Button } from '../ui/Button';
import { InputField } from '../ui/Input';
import { Modal } from '../ui/Modal';

interface PinDialogModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  mode: 'setup' | 'change' | 'disable';
  existingPinHash?: HashedPinRecord | null;
  onSavePin?: (newPin: string) => Promise<void>;
  onDisablePin?: () => void;
}

export function PinDialogModal({
  open,
  onClose,
  title,
  subtitle,
  mode,
  existingPinHash,
  onSavePin,
  onDisablePin,
}: PinDialogModalProps) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showDigits, setShowDigits] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setShowDigits(false);
    setError('');
    setBusy(false);
  }, [open]);

  const sanitizeSixDigits = (val: string) => val.replace(/\D/g, '').slice(0, 6);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if ((mode === 'change' || mode === 'disable') && existingPinHash) {
      if (!isValidSixDigitPin(currentPin)) {
        setError('Enter your current 6-digit PIN.');
        return;
      }
      setBusy(true);
      const ok = await verifyPin(currentPin, existingPinHash);
      if (!ok) {
        setBusy(false);
        setError('Current PIN did not match.');
        return;
      }
    }

    if (mode === 'disable') {
      setBusy(false);
      onDisablePin?.();
      onClose();
      return;
    }

    if (!isValidSixDigitPin(newPin)) {
      setBusy(false);
      setError('Choose a 6-digit numeric PIN.');
      return;
    }

    if (newPin !== confirmPin) {
      setBusy(false);
      setError('PIN confirmation does not match.');
      return;
    }

    setBusy(true);
    await onSavePin?.(newPin);
    setBusy(false);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={title} subtitle={subtitle} maxWidthClass="max-w-sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/55 p-3 text-xs text-[var(--text-secondary)]">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--sage-deep)] mt-0.5" />
          <span>
            Derived with salted PBKDF2-SHA256 in memory. Plaintext PINs are never stored.
          </span>
        </div>

        {(mode === 'change' || mode === 'disable') && existingPinHash && (
          <InputField
            label="Current 6-digit PIN"
            type={showDigits ? 'text' : 'password'}
            inputMode="numeric"
            maxLength={6}
            placeholder="••••••"
            value={currentPin}
            onChange={(e) => setCurrentPin(sanitizeSixDigits(e.target.value))}
          />
        )}

        {mode !== 'disable' && (
          <>
            <InputField
              label={mode === 'change' ? 'New 6-digit PIN' : '6-digit PIN'}
              type={showDigits ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={6}
              placeholder="••••••"
              value={newPin}
              onChange={(e) => setNewPin(sanitizeSixDigits(e.target.value))}
              rightAdornment={
                <button
                  type="button"
                  onClick={() => setShowDigits((v) => !v)}
                  aria-label={showDigits ? 'Hide PIN' : 'Show PIN'}
                  className="p-1 text-[var(--text-muted)] hover:text-[var(--text-strong)] cursor-pointer"
                >
                  {showDigits ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <InputField
              label="Confirm 6-digit PIN"
              type={showDigits ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={6}
              placeholder="••••••"
              value={confirmPin}
              onChange={(e) => setConfirmPin(sanitizeSixDigits(e.target.value))}
            />
          </>
        )}

        {error && <p className="text-xs text-[#9E4F47]">{error}</p>}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={mode === 'disable' ? 'danger' : 'primary'}
            loading={busy}
          >
            {mode === 'disable' ? 'Disable PIN' : 'Save PIN'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
