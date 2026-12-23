import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Info, Sparkles } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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

  const alertMessage = serverBanner ?? sessionExpiredNotice;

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
          leftIcon={
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          }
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

        {/* Demo Mode Entry is shown ONLY when Supabase is not configured */}
        {!supabaseConfigured && (
          <div className="rounded-2xl border border-[#C8D3C3] bg-[var(--sage-soft)]/55 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--sage-deep)]">
                Phase 1 Preview · Demo Workspace
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                In-memory sample data
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={handleDemo}
              leftIcon={<Sparkles className="h-3.5 w-3.5 text-[var(--sage-deep)]" />}
            >
              Enter Interactive Demo Mode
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
