export interface ParsedAuthCallback {
  code: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  type: string | null;
  error: string | null;
  errorCode: string | null;
  errorDescription: string | null;
  hasOAuthPayload: boolean;
}

function getParam(
  searchParams: URLSearchParams,
  hashParams: URLSearchParams,
  key: string
): string | null {
  const fromSearch = searchParams.get(key);
  if (fromSearch !== null && fromSearch.trim() !== '') return fromSearch;
  const fromHash = hashParams.get(key);
  if (fromHash !== null && fromHash.trim() !== '') return fromHash;
  return null;
}

/**
 * Inspects query and hash parameters produced by Supabase OAuth / email / recovery redirects.
 */
export function parseOAuthCallbackParams(href: string): ParsedAuthCallback {
  try {
    const url = new URL(href, 'http://localhost');
    const rawHash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
    // Ignore hash fragments that are not key=value parameter pairs
    const hashParams = new URLSearchParams(rawHash.includes('=') ? rawHash : '');
    const searchParams = url.searchParams;

    const code = getParam(searchParams, hashParams, 'code');
    const accessToken = getParam(searchParams, hashParams, 'access_token');
    const refreshToken = getParam(searchParams, hashParams, 'refresh_token');
    const type = getParam(searchParams, hashParams, 'type');
    const error = getParam(searchParams, hashParams, 'error');
    const errorCode = getParam(searchParams, hashParams, 'error_code');
    const errorDescription = getParam(searchParams, hashParams, 'error_description');

    const hasOAuthPayload = Boolean(
      code || accessToken || error || errorDescription || errorCode
    );

    return {
      code,
      accessToken,
      refreshToken,
      type,
      error,
      errorCode,
      errorDescription,
      hasOAuthPayload,
    };
  } catch {
    return {
      code: null,
      accessToken: null,
      refreshToken: null,
      type: null,
      error: null,
      errorCode: null,
      errorDescription: null,
      hasOAuthPayload: false,
    };
  }
}

export function formatOAuthErrorMessage(parsed: ParsedAuthCallback): string {
  if (parsed.error === 'access_denied') {
    return 'Google sign-in was cancelled. You can continue with Google whenever you are ready.';
  }
  if (parsed.errorDescription) {
    return parsed.errorDescription.replace(/\+/g, ' ');
  }
  if (parsed.error) {
    return `Authentication could not be completed (${parsed.error}). Please try again.`;
  }
  return 'Authentication could not be completed. Please try again.';
}

const AUTH_SEARCH_KEYS = [
  'code',
  'state',
  'sb_flow_id',
  'error',
  'error_code',
  'error_description',
  'type',
];

const AUTH_HASH_KEYS = [
  'access_token',
  'refresh_token',
  'expires_in',
  'expires_at',
  'token_type',
  'provider_token',
  'provider_refresh_token',
  'type',
  'error',
  'error_code',
  'error_description',
];

/**
 * Removes transient OAuth query/hash tokens from the browser URL without reloading.
 */
export function stripAuthParamsFromUrl(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    let changed = false;

    for (const key of AUTH_SEARCH_KEYS) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    }

    if (url.hash) {
      const rawHash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
      if (rawHash.includes('=')) {
        const hashParams = new URLSearchParams(rawHash);
        let hashChanged = false;
        for (const key of AUTH_HASH_KEYS) {
          if (hashParams.has(key)) {
            hashParams.delete(key);
            hashChanged = true;
          }
        }
        if (hashChanged) {
          const remaining = hashParams.toString();
          url.hash = remaining ? `#${remaining}` : '';
          changed = true;
        }
      }
    }

    if (changed) {
      const cleanUrl = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(window.history.state, document.title, cleanUrl);
    }
  } catch {
    // Non-fatal history cleanup
  }
}
