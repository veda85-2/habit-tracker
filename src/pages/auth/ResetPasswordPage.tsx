import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from '../../layouts/AuthLayout';
import { validatePassword } from '../../utils/validation';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { updatePassword, supabaseConfigured, session, isPasswordRecovery, isLoading } =
    useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);

  const hasRecoverySession = !supabaseConfigured || isPasswordRecovery || Boolean(session);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    const nextErrors: Record<string, string> = {};
    const passErr = validatePassword(password, true);
    if (passErr) nextErrors.password = passErr;
    if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords do not match.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    const res = await updatePassword(password);
    setSubmitting(false);
    setStatusMessage({ ok: res.ok, text: res.message });

    if (res.ok && supabaseConfigured) {
      window.setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1000);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Create a fresh, memorable password for your Bloom account."
    >
      <div className="space-y-5">
        {supabaseConfigured && !isLoading && !hasRecoverySession && (
          <div
            role="alert"
            className="rounded-2xl border border-[#E5C9C4] bg-[var(--rose-soft)] p-3.5 text-xs leading-relaxed text-[var(--rose-deep)]"
          >
            This recovery link is missing an active session or has expired.{' '}
            <Link to="/auth/forgot-password" className="font-semibold underline">
              Request a fresh reset link
            </Link>
            .
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
              statusMessage.ok
                ? 'border-[#C8D3C3] bg-[var(--sage-soft)] text-[var(--sage-deep)]'
                : 'border-[#E5C9C4] bg-[var(--rose-soft)] text-[var(--rose-deep)]'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <InputField
            label="New password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="At least 8 characters with a number"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((p) => ({ ...p, password: '' }));
            }}
            error={errors.password}
            rightAdornment={
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-strong)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />

          <InputField
            label="Confirm new password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: '' }));
            }}
            error={errors.confirmPassword}
          />

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            loading={submitting}
            disabled={supabaseConfigured && !hasRecoverySession}
          >
            Update password
          </Button>
        </form>

        <p className="text-center text-xs text-[var(--text-secondary)]">
          <Link to="/auth/login" className="font-medium text-[var(--sage-deep)] hover:underline">
            Return to sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
