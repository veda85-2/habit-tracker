import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Info, Sparkles } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GoogleMark } from '../../components/auth/GoogleMark';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from '../../layouts/AuthLayout';
import { validateEmail, validatePassword } from '../../utils/validation';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    mode,
    signInWithPassword,
    signInWithGoogle,
    enterDemoMode,
    supabaseConfigured,
    sessionExpiredNotice,
    clearSessionExpiredNotice,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverBanner, setServerBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTarget =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ||
    '/dashboard';

  useEffect(() => {
    if (supabaseConfigured && mode === 'authenticated') {
      navigate(redirectTarget, { replace: true });
    }
  }, [supabaseConfigured, mode, navigate, redirectTarget]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerBanner(null);
    clearSessionExpiredNotice();

    const emailErr = validateEmail(email);
    const passErr = validatePassword(password, false);
    if (emailErr || passErr) {
      setErrors({
        ...(emailErr ? { email: emailErr } : {}),
        ...(passErr ? { password: passErr } : {}),
      });
      return;
    }

    setSubmitting(true);
    const res = await signInWithPassword(email.trim(), password);
    setSubmitting(false);

    if (res.ok) {
      navigate(redirectTarget, { replace: true });
    } else {
      setServerBanner(res.message);
    }
  };

  const handleGoogle = async () => {
    setServerBanner(null);
    clearSessionExpiredNotice();
    const res = await signInWithGoogle();
    if (!res.ok) {
      setServerBanner(res.message);
    }
  };

  const handleDemo = () => {
    if (supabaseConfigured) return;
    enterDemoMode();
    navigate('/dashboard');
  };

  const routeAuthNotice = (location.state as { authNotice?: string } | null)?.authNotice ?? null;
  const alertMessage = serverBanner ?? sessionExpiredNotice ?? routeAuthNotice;

  return (
    <AuthLayout title="Welcome back" subtitle="Step into your calm daily space.">
      <div className="space-y-5">
        {!supabaseConfigured && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/75 p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            <Info className="h-4 w-4 shrink-0 text-[var(--sage-deep)] mt-0.5" />
            <span>
              Supabase environment keys are not set yet. Set{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in{' '}
              <code>.env.local</code>, or explore Demo Mode below.
            </span>
          </div>
        )}

        {alertMessage && (
          <div
            role="alert"
            className="rounded-2xl border border-[#E5C9C4] bg-[var(--rose-soft)] p-3.5 text-xs leading-relaxed text-[var(--rose-deep)]"
          >
            {alertMessage}
          </div>
        )}

        <Button
          variant="secondary"
          className="w-full"
          onClick={handleGoogle}
          leftIcon={<GoogleMark />}
        >
          Continue with Google
        </Button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--border-warm)]" />
          <span className="mx-3 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            or with email
          </span>
          <div className="flex-grow border-t border-[var(--border-warm)]" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
            autoComplete="current-password"
            placeholder="Enter your password"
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

          <div className="flex items-center justify-end">
            <Link
              to="/auth/forgot-password"
              className="text-xs font-medium text-[var(--sage-deep)] hover:underline underline-offset-2"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" variant="primary" className="w-full" loading={submitting}>
            Sign in
          </Button>
        </form>

        {!supabaseConfigured && (
          <div className="rounded-2xl border border-[#762BEE]/25 bg-[var(--violet-soft)]/55 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#762BEE]">
                Preview Workspace
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Local sample data
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={handleDemo}
              leftIcon={<Sparkles className="h-3.5 w-3.5 text-[#762BEE]" />}
            >
              Open Interactive Preview
            </Button>
          </div>
        )}

        <p className="text-center text-xs text-[var(--text-secondary)]">
          New to Bloom?{' '}
          <Link
            to="/auth/signup"
            className="font-semibold text-[var(--sage-deep)] hover:underline underline-offset-2"
          >
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
