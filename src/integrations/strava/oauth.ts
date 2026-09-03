// Strava OAuth in-app (spec 16, docs/ARCHITECTURE.md §6): direct token
// exchange and refresh against `https://www.strava.com/oauth/token` — no
// relay, no server. Tokens live in the Keychain / Keystore (`tokens.ts`);
// the app secret is embedded at build time (`config.ts`), never logged.
//
// Native modules (`expo-web-browser`) are reached through injectable seams so
// `bun test` never loads them (same lazy pattern as `src/lib/notifications.ts`).

import { useSettings } from '@/store/settings';
import {
  buildAuthorizeUrl,
  isStravaConfigured,
  loadStravaClientSecret,
  STRAVA_DEAUTHORIZE_URL,
  STRAVA_REDIRECT_URI,
  STRAVA_TOKEN_URL,
  stravaClientId,
} from './config';
import { clearTokens, isExpiringSoon, loadTokens, parseTokenResponse, saveTokens } from './tokens';

export type StravaAuthCode = 'not_connected' | 'revoked' | 'network' | 'cancelled' | 'strava' | 'not_configured';

export class StravaAuthError extends Error {
  readonly code: StravaAuthCode;
  constructor(code: StravaAuthCode) {
    // The message carries only the code: the secret never appears in logs or errors.
    super(code);
    this.name = 'StravaAuthError';
    this.code = code;
  }
}

export interface AuthSessionResult {
  type: string;
  url?: string;
}

export interface StravaSettingsPatch {
  stravaConnected: boolean;
  stravaAthleteName: string | null;
  stravaConnectedAt: number | null;
}

/** Injectable seams (defaults talk to the device; tests inject fakes). */
export interface StravaDeps {
  fetchFn?: typeof fetch;
  nowSec?: () => number;
  nowMs?: () => number;
  clientId?: string;
  clientSecret?: string;
  /** Extra scopes for the import opt-in (T-102): `['activity:write', 'activity:read']`. */
  scopes?: readonly string[];
  openAuthSession?: (authUrl: string, redirectUri: string) => Promise<AuthSessionResult>;
  writeSettings?: (patch: Partial<StravaSettingsPatch>) => void;
}

const defaultNowSec = () => Math.floor(Date.now() / 1000);

async function defaultOpenAuthSession(authUrl: string, redirectUri: string): Promise<AuthSessionResult> {
  // Lazy native import: expo-web-browser cannot be parsed by bun (kept out of
  // the static graph so `bun test` can import this module).
  const mod = (await import('expo-web-browser')) as typeof import('expo-web-browser');
  const result = await mod.openAuthSessionAsync(authUrl, redirectUri);
  return { type: result.type, url: result.type === 'success' ? result.url : undefined };
}

/** Default settings writer (zustand store); tests inject a fake via `deps`. */
export function writeStravaSettings(patch: Partial<StravaSettingsPatch>): void {
  useSettings.getState().set(patch);
}

async function credentials(deps: StravaDeps): Promise<{ clientId: string; clientSecret: string }> {
  const clientId = deps.clientId ?? stravaClientId();
  const clientSecret = deps.clientSecret ?? (await loadStravaClientSecret());
  if (!isStravaConfigured(clientId, clientSecret)) throw new StravaAuthError('not_configured');
  return { clientId, clientSecret };
}

/**
 * Pure: split the OAuth redirect into `code`/`scope`. `expo-linking`
 * `parse(url)` returns the same query params; URLSearchParams keeps this
 * module (and its tests) free of native imports.
 */
export function parseAuthRedirect(url: string): { code: string | null; scope: string | null } {
  try {
    const query = new URL(url).searchParams;
    return { code: query.get('code'), scope: query.get('scope') };
  } catch {
    return { code: null, scope: null };
  }
}

/** POST a form-encoded body to a Strava OAuth endpoint. Never logs the body. */
async function stravaTokenPost(
  url: string,
  fields: Record<string, string>,
  fetchFn: typeof fetch,
): Promise<{ status: number; json: unknown }> {
  const body = new URLSearchParams(fields).toString();
  let res: Response;
  try {
    res = await fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
  } catch {
    throw new StravaAuthError('network');
  }
  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, json };
}

/** Shared revoke handling: clear tokens, flag disconnected (keeps `stravaConnectedAt` so the card shows `strava.reconnect`). */
export async function markRevoked(writeSettings: (patch: Partial<StravaSettingsPatch>) => void): Promise<never> {
  await clearTokens();
  writeSettings({ stravaConnected: false });
  throw new StravaAuthError('revoked');
}

/**
 * Exchanges an authorization `code` directly with Strava, saves tokens and
 * flags the settings. Shared by `connectStrava` (warm) and the
 * `prset://localhost/strava` cold-start route (T-100 plan step 3).
 * `scope` is the `scope=` param from the redirect URL (T-102): stored in the
 * tokens JSON so the import guard can check `activity:read` without network.
 */
export async function completeStravaConnect(code: string, deps: StravaDeps = {}, scope: string | null = null): Promise<'connected'> {
  const { clientId, clientSecret } = await credentials(deps);
  const writeSettings = deps.writeSettings ?? writeStravaSettings;
  const nowMs = deps.nowMs ?? Date.now;
  const fetchFn = deps.fetchFn ?? fetch;
  const { status, json } = await stravaTokenPost(
    STRAVA_TOKEN_URL,
    { client_id: clientId, client_secret: clientSecret, code, grant_type: 'authorization_code' },
    fetchFn,
  );
  if (status < 200 || status >= 300) throw new StravaAuthError('strava');
  let tokens;
  try {
    tokens = parseTokenResponse(json);
  } catch {
    throw new StravaAuthError('strava');
  }
  await saveTokens(scope != null ? { ...tokens, scope } : tokens);
  writeSettings({ stravaConnected: true, stravaAthleteName: tokens.athleteName, stravaConnectedAt: nowMs() });
  return 'connected';
}

/**
 * Opens the Strava approve screen, exchanges the code directly with Strava,
 * saves tokens and flags the settings. Cancelling (or denying) resolves
 * `'cancelled'` with no error and no state change. Pass
 * `scopes: ['activity:write', 'activity:read']` for the import opt-in (T-102,
 * comma-separated in the URL); the granted `scope=` is stored with the tokens.
 */
export async function connectStrava(deps: StravaDeps = {}): Promise<'connected' | 'cancelled'> {
  const { clientId } = await credentials(deps);
  const openAuthSession = deps.openAuthSession ?? defaultOpenAuthSession;

  let session: AuthSessionResult;
  try {
    session = await openAuthSession(buildAuthorizeUrl(clientId, deps.scopes), STRAVA_REDIRECT_URI);
  } catch {
    throw new StravaAuthError('network');
  }
  if (session.type !== 'success' || !session.url) return 'cancelled';
  const { code, scope } = parseAuthRedirect(session.url);
  // Denying at Strava redirects without a `code` (or with `error=access_denied`).
  if (!code) return 'cancelled';
  return completeStravaConnect(code, deps, scope);
}

/**
 * Revokes at Strava (`POST /oauth/deauthorize`, spec 16.6) then clears local
 * state — even when offline (nothing is queued, just cleared).
 */
export async function disconnectStrava(deps: StravaDeps = {}): Promise<void> {
  const fetchFn = deps.fetchFn ?? fetch;
  const writeSettings = deps.writeSettings ?? writeStravaSettings;
  const tokens = await loadTokens();
  if (tokens) {
    try {
      await fetchFn(STRAVA_DEAUTHORIZE_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokens.accessToken}` },
      });
    } catch {
      // Offline: the local tokens are still cleared below.
    }
  }
  await clearTokens();
  writeSettings({ stravaConnected: false, stravaAthleteName: null, stravaConnectedAt: null });
}

/**
 * Returns a valid bearer token, refreshing directly with Strava when fewer
 * than 5 min remain. A `400/401` from `/refresh` means the user revoked the
 * app at Strava: tokens are cleared, settings flagged, `revoked` thrown.
 */
export async function getValidAccessToken(deps: StravaDeps = {}): Promise<string> {
  const nowSec = deps.nowSec ?? defaultNowSec;
  const writeSettings = deps.writeSettings ?? writeStravaSettings;
  const tokens = await loadTokens();
  if (!tokens) throw new StravaAuthError('not_connected');
  if (!isExpiringSoon(tokens, nowSec())) return tokens.accessToken;

  const { clientId, clientSecret } = await credentials(deps);
  const fetchFn = deps.fetchFn ?? fetch;
  const { status, json } = await stravaTokenPost(
    STRAVA_TOKEN_URL,
    { client_id: clientId, client_secret: clientSecret, refresh_token: tokens.refreshToken, grant_type: 'refresh_token' },
    fetchFn,
  );
  if (status === 400 || status === 401) return markRevoked(writeSettings);
  if (status < 200 || status >= 300) throw new StravaAuthError('strava');
  let next;
  try {
    next = parseTokenResponse(json);
  } catch {
    throw new StravaAuthError('strava');
  }
  // A refresh carries no scope: keep the stored grant (T-102).
  await saveTokens(tokens.scope != null ? { ...next, scope: tokens.scope } : next);
  return next.accessToken;
}
