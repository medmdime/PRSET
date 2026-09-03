// Strava OAuth configuration (spec 16, docs/ARCHITECTURE.md §6).
//
// No relay, no server: the phone talks to Strava directly. `client_id` is the
// public id (`EXPO_PUBLIC_STRAVA_CLIENT_ID`, inlined in the bundle);
// `client_secret` is embedded at build time by `app.config.js` from
// `STRAVA_CLIENT_SECRET` and read here via `expo-constants` extra — never
// committed, never logged. Strava offers no PKCE, so both the code exchange
// and every refresh require the secret.
//
// This module has no static native imports so bun tests can import it: the
// secret is loaded lazily (async) and every pure helper takes explicit args.

/** Where codes are exchanged and tokens refreshed (form-encoded POST). */
export const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token';
/** Where tokens are revoked on disconnect (bearer POST, spec 16.6). */
export const STRAVA_DEAUTHORIZE_URL = 'https://www.strava.com/oauth/deauthorize';
/** Where the browser entry point lives (authorize page). */
export const STRAVA_AUTHORIZE_URL = 'https://www.strava.com/oauth/authorize';
/**
 * OAuth redirect. Strava's "Authorization Callback Domain" for PRSET is
 * `localhost`, so `prset://localhost/strava` round-trips back into the app.
 */
export const STRAVA_REDIRECT_URI = 'prset://localhost/strava';
/**
 * Publishing scope only (spec 16.2). Strava separates scopes with commas if
 * several are ever needed (spec 16.9 pitfall 1) — keep the join explicit.
 */
export const STRAVA_SCOPES = ['activity:write'] as const;

/** Public client id, inlined by Expo from `.env` (`EXPO_PUBLIC_*`). */
export function stravaClientId(env: NodeJS.ProcessEnv = process.env): string {
  return env.EXPO_PUBLIC_STRAVA_CLIENT_ID ?? '';
}

/**
 * Build-time secret. Lazy `expo-constants` read (native-only) with a
 * `process.env` fallback so local dev (`STRAVA_CLIENT_SECRET` in `.env`)
 * and bun tests (injected override) work. Never log the result.
 */
export async function loadStravaClientSecret(env: NodeJS.ProcessEnv = process.env): Promise<string> {
  try {
    // Lazy native import: expo-constants cannot be parsed by bun (kept out of
    // the static graph so `bun test` can import this module).
    const mod = (await import('expo-constants')) as typeof import('expo-constants');
    const extra = (mod.default ?? mod).expoConfig?.extra as { stravaClientSecret?: unknown } | undefined;
    if (typeof extra?.stravaClientSecret === 'string' && extra.stravaClientSecret.length > 0) {
      return extra.stravaClientSecret;
    }
  } catch {
    // Native module unavailable (bun tests, web preview): fall through.
  }
  return env.STRAVA_CLIENT_SECRET ?? '';
}

/** False when either credential is empty: the card shows `strava.notConfigured`. */
export function isStravaConfigured(clientId: string, clientSecret: string): boolean {
  return clientId.length > 0 && clientSecret.length > 0;
}

/**
 * Authorize URL for `openAuthSessionAsync` (spec 16.9: comma-separated
 * scopes). T-102 passes `['activity:write', 'activity:read']` for the import
 * opt-in; the default stays publish-only.
 */
export function buildAuthorizeUrl(clientId: string, scopes: readonly string[] = STRAVA_SCOPES): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: STRAVA_REDIRECT_URI,
    response_type: 'code',
    approval_prompt: 'auto',
    scope: [...scopes].join(','),
  });
  return `${STRAVA_AUTHORIZE_URL}?${params.toString()}`;
}
