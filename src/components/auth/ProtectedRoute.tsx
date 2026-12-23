import type { ReactNode } from 'react';
import { LogOut, RefreshCw, WifiOff } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { resolveProtectedRouteDecision } from '../../utils/routing';
import { BotanicalMark } from '../botanical/BotanicalIllustrations';
import { Button } from '../ui/Button';

interface ProtectedRouteProps {
  children: ReactNode;
  routeKind?: 'app' | 'onboarding';
}

export function ProtectedRoute({ children, routeKind = 'app' }: ProtectedRouteProps) {
  const { supabaseConfigured, authStatus, user, exitSession } = useAuth();
  const { profile, profileStatus, loadedUserId, workspaceError, retryWorkspaceLoad } =
    useApp();
  const location = useLocation();

  const decision = resolveProtectedRouteDecision({
    supabaseConfigured,
    authStatus,
    profileStatus,
    loadedUserId,
    currentUserId: user?.id ?? null,
    onboardingCompleted: profile.onboardingCompleted,
    routeKind,
  });

  if (decision === 'loading') {
    return (
      <div className="min-h-dvh bg-[var(--bg-canvas)] flex flex-col items-center justify-center gap-3 text-[var(--text-secondary)]">
        <BotanicalMark className="h-11 w-11 animate-pulse" />
        <p className="font-editorial text-sm font-semibold">Opening your world...</p>
      </div>
    );
  }

  if (decision === 'redirect-login') {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  if (decision === 'profile-error') {
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    return (
      <div className="min-h-dvh bg-[var(--bg-canvas)] flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-[var(--shadow-editorial)] text-center space-y-4">
          <div className="flex justify-center">
            {isOffline ? (
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--coral-soft)] text-[var(--coral-deep)]">
                <WifiOff className="h-6 w-6" />
              </span>
            ) : (
              <BotanicalMark className="h-10 w-10" />
            )}
          </div>
          <div className="space-y-1.5">
            <h1 className="font-editorial text-2xl font-bold text-[var(--text-strong)]">
              {isOffline ? "You're currently offline" : 'Could not load your profile'}
            </h1>
            <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
              {isOffline
                ? 'Reconnect to the internet to sync your schedule, journal, and saved scenes.'
                : workspaceError ??
                  'A temporary connection issue interrupted loading your Bloom profile.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
            <Button
              variant="primary"
              size="sm"
              onClick={retryWorkspaceLoad}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Try again
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void exitSession()}
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
            >
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (decision === 'redirect-onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  if (decision === 'redirect-dashboard') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
