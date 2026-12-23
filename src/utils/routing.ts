import type { AuthStatus, ProfileLoadStatus } from '../types';

export type RouteDecision =
  | 'loading'
  | 'redirect-login'
  | 'profile-error'
  | 'redirect-onboarding'
  | 'redirect-dashboard'
  | 'allow';

export function resolveProtectedRouteDecision(params: {
  supabaseConfigured: boolean;
  authStatus: AuthStatus;
  profileStatus: ProfileLoadStatus;
  loadedUserId: string | null;
  currentUserId: string | null;
  onboardingCompleted: boolean;
  routeKind: 'app' | 'onboarding';
}): RouteDecision {
  if (!params.supabaseConfigured) {
    return 'allow';
  }

  if (params.authStatus === 'loading') {
    return 'loading';
  }

  if (params.authStatus !== 'authenticated' || !params.currentUserId) {
    return 'redirect-login';
  }

  if (params.profileStatus === 'error') {
    return 'profile-error';
  }

  if (
    params.profileStatus !== 'ready' ||
    params.loadedUserId !== params.currentUserId
  ) {
    return 'loading';
  }

  if (params.routeKind === 'onboarding') {
    return params.onboardingCompleted ? 'redirect-dashboard' : 'allow';
  }

  return params.onboardingCompleted ? 'allow' : 'redirect-onboarding';
}
