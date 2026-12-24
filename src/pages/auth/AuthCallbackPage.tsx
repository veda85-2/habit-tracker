import { useEffect, useRef, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from '../../layouts/AuthLayout';
import {
  formatOAuthErrorMessage,
  parseOAuthCallbackParams,
  stripAuthParamsFromUrl,
} from '../../utils/authCallback';

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { supabaseConfigured, authStatus, user, sessionExpiredNotice, exchangeAuthCode, exitSession } =
    useAuth();
  const { profile, profileStatus, loadedUserId, workspaceError, retryWorkspaceLoad } = useApp();

  const [callbackParams] = useState(() =>
    typeof window !== 'undefined'
      ? parseOAuthCallbackParams(window.location.href)
      : parseOAuthCallbackParams('')
  );

  const attemptedCodeRef = useRef<string | null>(null);
  const [exchangingCode, setExchangingCode] = useState<boolean>(false);
  const [callbackError, setCallbackError] = useState<string | null>(() =>
    callbackParams.error || callbackParams.errorDescription
      ? formatOAuthErrorMessage(callbackParams)
      : null
  );

  useEffect(() => {
    if (!supabaseConfigured) return;

    if (callbackParams.error || callbackParams.errorDescription) {
      stripAuthParamsFromUrl();
      return;
    }

    if (authStatus === 'loading') return;

    if (authStatus === 'authenticated') {
      stripAuthParamsFromUrl();
      return;
    }

    if (callbackParams.code && attemptedCodeRef.current !== callbackParams.code) {
      attemptedCodeRef.current = callbackParams.code;
      setExchangingCode(true);
      void exchangeAuthCode(callbackParams.code).then((res) => {
        setExchangingCode(false);
        stripAuthParamsFromUrl();
        if (!res.ok) {
          setCallbackError(res.message);
        }
      });
    }
  }, [supabaseConfigured, authStatus, callbackParams, exchangeAuthCode]);

  if (!supabaseConfigured) {
    return <Navigate to="/dashboard" replace />;
  }

  if (callbackParams.type === 'recovery') {
    const query = typeof window !== 'undefined' ? window.location.search : '';
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    return <Navigate to={`/auth/reset-password${query}${hash}`} replace />;
  }

  if (callbackError) {
    return (
      <AuthLayout
        title="Sign-in paused"
        subtitle="We could not complete your sign-in session."
      >
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-[#E5C9C4] bg-[var(--rose-soft)] p-3.5 text-xs text-[var(--rose-deep)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{callbackError}</span>
          </div>
          <Button
            type="button"
            variant="primary"
            className="w-full"
            onClick={() => navigate('/auth/login', { replace: true })}
          >
            Back to sign in
          </Button>
          <p className="text-center text-xs text-[var(--text-secondary)]">
            <Link to="/" className="hover:underline underline-offset-2">
              Return to home
            </Link>
          </p>
        </div>
      </AuthLayout>
    );
  }

  if (authStatus === 'loading' || exchangingCode) {
    return (
      <AuthLayout
        title="Signing you in"
        subtitle="Connecting your Google account to Bloom..."
      >
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-3 py-6 text-center"
        >
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--sage-soft)] border-t-[#762BEE]" />
          <p className="text-xs text-[var(--text-secondary)]">
            Preparing your personal sanctuary and profile...
          </p>
        </div>
      </AuthLayout>
    );
  }

  if (authStatus === 'unauthenticated') {
    return (
      <Navigate
        to="/auth/login"
        replace
        state={
          sessionExpiredNotice
            ? { authNotice: sessionExpiredNotice }
            : undefined
        }
      />
    );
  }

  const currentUserId = user?.id ?? null;
  if (profileStatus === 'error') {
    return (
      <AuthLayout
        title="Could not load your space"
        subtitle="Your session is active, but your workspace needs a moment."
      >
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-[#E5C9C4] bg-[var(--rose-soft)] p-3.5 text-xs text-[var(--rose-deep)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              {workspaceError ??
                'Unable to synchronize your Bloom profile right now.'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="primary"
              className="flex-1"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={retryWorkspaceLoad}
            >
              Retry
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => void exitSession()}
            >
              Sign out
            </Button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  if (profileStatus !== 'ready' || !currentUserId || loadedUserId !== currentUserId) {
    return (
      <AuthLayout
        title="Loading your space"
        subtitle="Restoring your Bloom planner and habits..."
      >
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-3 py-6 text-center"
        >
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--sage-soft)] border-t-[#762BEE]" />
          <p className="text-xs text-[var(--text-secondary)]">
            Almost ready...
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <Navigate
      to={profile.onboardingCompleted ? '/dashboard' : '/onboarding'}
      replace
    />
  );
}
