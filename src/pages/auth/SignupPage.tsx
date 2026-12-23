import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Info, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleMark } from '../../components/auth/GoogleMark';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from '../../layouts/AuthLayout';
import { validateEmail, validatePassword } from '../../utils/validation';

export function SignupPage() {
  const navigate = useNavigate();
  const {
    mode,
    signUpWithPassword,
    signInWithGoogle,
    enterDemoMode,
    supabaseConfigured,
  } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverBanner, setServerBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (supabaseConfigured && mode === 'authenticated') {
      navigate('/dashboard', { replace: true });
    }
  }, [supabaseConfigured, mode, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerBanner(null);

    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) nextErrors.fullName = 'Please enter your preferred name.';
    const emailErr = validateEmail(email);
    if (emailErr) nextErrors.email = emailErr;
    const passErr = validatePassword(password, true);
    if (passErr) nextErrors.password = passErr;
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    const res = await signUpWithPassword(fullName, email.trim(), password);
    setSubmitting(false);

    if (res.ok && res.needsEmailVerification) {
      navigate('/auth/verify-email');
      return;
    }
    if (res.ok) {
      // ProtectedRoute routes authenticated users cleanly once profile loads
      navigate('/dashboard', { replace: true });
      return;
    }
    setServerBanner(res.message);
  };

  return (
    <AuthLayout
      title="Begin with Bloom"
      subtitle="Create a gentle home for your habits and daily reflections."
    >
      <div className="space-y-5">
        {!supabaseConfigured && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/75 p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            <Info className="h-4 w-4 shrink-0 text-[var(--sage-deep)] mt-0.5" />
            <span>
              Supabase environment keys are not set yet. Configure <code>.env.local</code> for
              real accounts, or start Onboarding in Demo Mode below.
            </span>
          </div>
        )}

        {serverBanner && (
          <div
            role="alert"
            className="rounded-2xl border border-[#E5C9C4] bg-[var(--rose-soft)] p-3.5 text-xs leading-relaxed text-[var(--rose-deep)]"
          >
            {serverBanner}
          </div>
        )}

        <Button
          variant="secondary"
          className="w-full"
          onClick={async () => {
            const res = await signInWithGoogle();
            if (!res.ok) setServerBanner(res.message);
          }}
          leftIcon={<GoogleMark />}
        >
          Continue with Google
        </Button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--border-warm)]" />
          <span className="mx-3 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            or create with email
          </span>
          <div className="flex-grow border-t border-[var(--border-warm)]" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <InputField
            label="Preferred name"
            type="text"
            autoComplete="name"
            placeholder="Clara"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors((p) => ({ ...p, fullName: '' }));
            }}
            error={errors.fullName}
          />

          <InputField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((p) => ({ ...p, email: '' }));
            }}
            error={errors.email}
          />

          <InputField
            label="Password"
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
            label="Confirm password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: '' }));
            }}
            error={errors.confirmPassword}
          />

          <Button type="submit" variant="primary" className="w-full" loading={submitting}>
            Create account
          </Button>
        </form>

        {!supabaseConfigured && (
          <div className="rounded-2xl border border-[#C8D3C3] bg-[var(--sage-soft)]/55 p-4 space-y-2">
            <p className="text-xs text-[var(--text-secondary)]">
              Want to test Bloom right now without a backend?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button variant="secondary" size="sm" onClick={() => navigate('/onboarding')}>
                Start Onboarding
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  enterDemoMode();
                  navigate('/dashboard');
                }}
                leftIcon={<Sparkles className="h-3.5 w-3.5 text-[var(--sage-deep)]" />}
              >
                Demo Mode
              </Button>
            </div>
          </div>
        )}

        <p className="text-center text-xs text-[var(--text-secondary)]">
          Already have an account?{' '}
          <Link
            to="/auth/login"
            className="font-semibold text-[var(--sage-deep)] hover:underline underline-offset-2"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
