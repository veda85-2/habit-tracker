import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type { AppMode, AuthStatus } from '../types';

export interface AuthActionResult {
  ok: boolean;
  requiresBackend?: boolean;
  needsEmailVerification?: boolean;
  message: string;
}

interface AuthContextValue {
  mode: AppMode;
  authStatus: AuthStatus;
  isDemoMode: boolean;
  supabaseConfigured: boolean;
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  isPasswordRecovery: boolean;
  sessionExpiredNotice: string | null;
  pendingVerificationEmail: string | null;
  enterDemoMode: () => void;
  exitSession: (reasonNotice?: string) => Promise<void>;
  signOutAllDevices: () => Promise<AuthActionResult>;
  signInWithPassword: (email: string, password: string) => Promise<AuthActionResult>;
  signUpWithPassword: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  signInWithGoogle: () => Promise<AuthActionResult>;
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  resendVerificationEmail: (email: string) => Promise<AuthActionResult>;
  exchangeAuthCode: (code: string) => Promise<AuthActionResult>;
  setPendingVerificationEmail: (email: string | null) => void;
  clearSessionExpiredNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

import {
  formatOAuthErrorMessage,
  parseOAuthCallbackParams,
  stripAuthParamsFromUrl,
} from '../utils/authCallback';

const inFlightCodeExchanges = new Map<string, Promise<AuthActionResult>>();

export function AuthProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<AppMode>('unauthenticated');
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setIsLoading(false);
      return;
    }

    let active = true;
    const initialCallback =
      typeof window !== 'undefined'
        ? parseOAuthCallbackParams(window.location.href)
        : parseOAuthCallbackParams('');

    const { data: subscription } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }

      if (nextSession) {
        setSession(nextSession);
        setMode('authenticated');
        setSessionExpiredNotice(null);
        setIsLoading(false);
      } else if (event === 'SIGNED_OUT') {
        setSession(null);
        setMode('unauthenticated');
        setIsPasswordRecovery(false);
        setIsLoading(false);
      }
    });

    void client.auth.getSession().then(async ({ data, error }) => {
      if (!active) return;
      if (error) {
        setSession(null);
        setMode('unauthenticated');
        if (initialCallback.error || initialCallback.errorDescription) {
          setSessionExpiredNotice(formatOAuthErrorMessage(initialCallback));
          stripAuthParamsFromUrl();
        } else {
          setSessionExpiredNotice(
            'Your previous session could not be restored. Please sign in again.'
          );
        }
        setIsLoading(false);
        return;
      }

      let resolvedSession = data.session ?? null;

      // Fallback PKCE exchange if a callback code reached any route before session establishment
      if (!resolvedSession && initialCallback.code) {
        const trimmedCode = initialCallback.code.trim();
        if (trimmedCode) {
          const pending =
            inFlightCodeExchanges.get(trimmedCode) ??
            (async () => {
              const { data: exData, error: exErr } =
                await client.auth.exchangeCodeForSession(trimmedCode);
              if (exErr) {
                const retry = await client.auth.getSession();
                return {
                  ok: Boolean(retry.data.session),
                  message: exErr.message,
                };
              }
              return {
                ok: Boolean(exData.session),
                message: 'Authentication verified successfully.',
              };
            })();
          inFlightCodeExchanges.set(trimmedCode, pending);
          try {
            await pending;
            const after = await client.auth.getSession();
            resolvedSession = after.data.session ?? null;
          } finally {
            inFlightCodeExchanges.delete(trimmedCode);
          }
        }
      }

      if (!active) return;
      setSession(resolvedSession);
      if (resolvedSession) {
        setMode('authenticated');
        setSessionExpiredNotice(null);
        if (initialCallback.hasOAuthPayload && initialCallback.type !== 'recovery') {
          stripAuthParamsFromUrl();
        }
      } else {
        setMode('unauthenticated');
        if (initialCallback.error || initialCallback.errorDescription) {
          setSessionExpiredNotice(formatOAuthErrorMessage(initialCallback));
          stripAuthParamsFromUrl();
        }
      }
      setIsLoading(false);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const enterDemoMode = useCallback(() => {
    // Demo authentication is strictly disabled whenever Supabase backend is configured
    if (isSupabaseConfigured) {
      return;
    }
    setMode('demo');
  }, []);

  const clearSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(null);
  }, []);

  const exitSession = useCallback(
    async (reasonNotice?: string) => {
      const client = getSupabaseClient();
      if (client && mode === 'authenticated') {
        try {
          await client.auth.signOut();
        } catch {
          // Proceed with local session clearance even if network/token already expired
        }
      }
      setSession(null);
      setIsPasswordRecovery(false);
      setPendingVerificationEmail(null);
      setSessionExpiredNotice(reasonNotice ?? null);
      setMode('unauthenticated');
    },
    [mode]
  );

  const signOutAllDevices = useCallback(async (): Promise<AuthActionResult> => {
    const client = getSupabaseClient();
    if (!client || mode !== 'authenticated') {
      setSession(null);
      setPendingVerificationEmail(null);
      setMode('unauthenticated');
      return {
        ok: true,
        requiresBackend: !client,
        message: client
          ? 'Signed out locally.'
          : 'Demo session cleared locally. Multi-device token revocation requires Supabase Auth.',
      };
    }

    const { error } = await client.auth.signOut({ scope: 'global' });
    if (error) {
      return { ok: false, message: error.message };
    }
    setSession(null);
    setIsPasswordRecovery(false);
    setPendingVerificationEmail(null);
    setMode('unauthenticated');
    return { ok: true, message: 'Signed out from all active devices.' };
  }, [mode]);

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const client = getSupabaseClient();
      if (!client) {
        return {
          ok: false,
          requiresBackend: true,
          message:
            'Supabase credentials are not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local, or use Demo Mode.',
        };
      }

      setSessionExpiredNotice(null);
      const { data, error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return { ok: false, message: error.message };
      }

      setSession(data.session ?? null);
      setMode(data.session ? 'authenticated' : 'unauthenticated');
      return { ok: true, message: 'Signed in successfully.' };
    },
    []
  );

  const signUpWithPassword = useCallback(
    async (
      fullName: string,
      email: string,
      password: string
    ): Promise<AuthActionResult> => {
      const client = getSupabaseClient();
      if (!client) {
        return {
          ok: false,
          requiresBackend: true,
          message:
            'Account registration requires Supabase configuration in .env.local. Demo Mode remains available while unconfigured.',
        };
      }

      const trimmedEmail = email.trim();
      const { data, error } = await client.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: { preferred_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/verify-email`,
        },
      });

      if (error) {
        return { ok: false, message: error.message };
      }

      if (!data.session) {
        setPendingVerificationEmail(trimmedEmail);
        return {
          ok: true,
          needsEmailVerification: true,
          message: 'Check your inbox to verify your email address.',
        };
      }

      setSession(data.session);
      setMode('authenticated');
      return { ok: true, message: 'Welcome to Bloom!' };
    },
    []
  );

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        requiresBackend: true,
        message:
          'Google OAuth requires Supabase configuration in .env.local. Demo Mode remains available while unconfigured.',
      };
    }

    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    return { ok: true, message: 'Redirecting to Google...' };
  }, []);

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      const client = getSupabaseClient();
      if (!client) {
        return {
          ok: false,
          requiresBackend: true,
          message:
            'Password reset requires Supabase configuration. Your email input was validated cleanly and nothing was stored.',
        };
      }

      const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      return {
        ok: true,
        message: 'If an account matches that address, a reset link has been sent.',
      };
    },
    []
  );

  const updatePassword = useCallback(async (newPassword: string): Promise<AuthActionResult> => {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        requiresBackend: true,
        message: 'Updating passwords requires an active Supabase recovery session.',
      };
    }

    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) {
      return { ok: false, message: error.message };
    }
    setIsPasswordRecovery(false);
    return { ok: true, message: 'Your password has been updated.' };
  }, []);

  const resendVerificationEmail = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      const client = getSupabaseClient();
      if (!client) {
        return {
          ok: false,
          requiresBackend: true,
          message: 'Email verification requires Supabase configuration.',
        };
      }
      const { error } = await client.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/verify-email`,
        },
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      return { ok: true, message: 'Verification email resent. Check your inbox.' };
    },
    []
  );

  const exchangeAuthCode = useCallback(async (code: string): Promise<AuthActionResult> => {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, requiresBackend: true, message: 'Supabase not configured.' };
    }

    const trimmedCode = code.trim();
    if (!trimmedCode) {
      return { ok: false, message: 'Missing authorization code.' };
    }

    const existingPromise = inFlightCodeExchanges.get(trimmedCode);
    if (existingPromise) {
      return existingPromise;
    }

    const runExchange = (async (): Promise<AuthActionResult> => {
      try {
        // detectSessionInUrl may have already exchanged the PKCE code during client initialization.
        const current = await client.auth.getSession();
        if (current.data.session) {
          setSession(current.data.session);
          setMode('authenticated');
          setSessionExpiredNotice(null);
          setIsLoading(false);
          return { ok: true, message: 'Signed in successfully.' };
        }

        const { data, error } = await client.auth.exchangeCodeForSession(trimmedCode);
        if (error) {
          const afterErr = await client.auth.getSession();
          if (afterErr.data.session) {
            setSession(afterErr.data.session);
            setMode('authenticated');
            setSessionExpiredNotice(null);
            setIsLoading(false);
            return { ok: true, message: 'Signed in successfully.' };
          }
          return { ok: false, message: error.message };
        }
        setSession(data.session ?? null);
        if (data.session) {
          setMode('authenticated');
          setSessionExpiredNotice(null);
        }
        setIsLoading(false);
        return { ok: true, message: 'Authentication verified successfully.' };
      } finally {
        inFlightCodeExchanges.delete(trimmedCode);
      }
    })();

    inFlightCodeExchanges.set(trimmedCode, runExchange);
    return runExchange;
  }, []);

  const authStatus: AuthStatus = !isSupabaseConfigured
    ? 'unauthenticated'
    : isLoading
      ? 'loading'
      : session
        ? 'authenticated'
        : 'unauthenticated';

  const value = useMemo<AuthContextValue>(
    () => ({
      mode,
      authStatus,
      isDemoMode: mode === 'demo' && !isSupabaseConfigured,
      supabaseConfigured: isSupabaseConfigured,
      session,
      user: session?.user ?? null,
      isLoading,
      isPasswordRecovery,
      sessionExpiredNotice,
      pendingVerificationEmail,
      enterDemoMode,
      exitSession,
      signOutAllDevices,
      signInWithPassword,
      signUpWithPassword,
      signInWithGoogle,
      requestPasswordReset,
      updatePassword,
      resendVerificationEmail,
      exchangeAuthCode,
      setPendingVerificationEmail,
      clearSessionExpiredNotice,
    }),
    [
      mode,
      authStatus,
      session,
      isLoading,
      isPasswordRecovery,
      sessionExpiredNotice,
      pendingVerificationEmail,
      enterDemoMode,
      exitSession,
      signOutAllDevices,
      signInWithPassword,
      signUpWithPassword,
      signInWithGoogle,
      requestPasswordReset,
      updatePassword,
      resendVerificationEmail,
      exchangeAuthCode,
      clearSessionExpiredNotice,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
