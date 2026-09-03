// Strava tokens in the Keychain / Keystore (spec 16.1, docs/ARCHITECTURE.md §6).
//
// One JSON string under `strava.tokens`. The pure helpers (`parseTokenResponse`,
// `isExpiringSoon`) are unit-tested; the store wrapper talks to
// `expo-secure-store` through an injectable backend so bun tests never load the
// native module (same lazy pattern as `src/lib/notifications.ts`).

export interface StravaTokens {
  accessToken: string;
  refreshToken: string;
  /** Expiry as epoch seconds (Strava's `expires_at`). */
  expiresAt: number;
  athleteId: number;
  athleteName: string;
  /** Granted scope set from the OAuth redirect `scope=` param (T-102, comma-separated). */
  scope?: string | null;
}

export const STRAVA_TOKENS_KEY = 'strava.tokens';
/** Refresh when less than 5 min of validity remain (ticket plan step 2). */
export const STRAVA_REFRESH_MARGIN_S = 300;

interface RawTokenResponse {
  access_token?: unknown;
  refresh_token?: unknown;
  expires_at?: unknown;
  athlete?: { id?: unknown; firstname?: unknown; lastname?: unknown } | null;
}

/** Pure: Strava `oauth/token` JSON → `StravaTokens` (spec 16.1 shape). Throws on junk. */
export function parseTokenResponse(json: unknown): StravaTokens {
  const raw = (json ?? {}) as RawTokenResponse;
  const accessToken = raw.access_token;
  const refreshToken = raw.refresh_token;
  const expiresAt = raw.expires_at;
  const athleteId = raw.athlete?.id;
  if (typeof accessToken !== 'string' || accessToken.length === 0) throw new Error('invalid_token_response');
  if (typeof refreshToken !== 'string' || refreshToken.length === 0) throw new Error('invalid_token_response');
  if (typeof expiresAt !== 'number' || !Number.isFinite(expiresAt)) throw new Error('invalid_token_response');
  if (typeof athleteId !== 'number' || !Number.isFinite(athleteId)) throw new Error('invalid_token_response');
  const first = typeof raw.athlete?.firstname === 'string' ? raw.athlete.firstname.trim() : '';
  const last = typeof raw.athlete?.lastname === 'string' ? raw.athlete.lastname.trim() : '';
  const athleteName = `${first} ${last}`.trim() || `#${athleteId}`;
  return { accessToken, refreshToken, expiresAt, athleteId, athleteName };
}

/** Pure: true when fewer than 5 min of validity remain (testable with a fake `now`). */
export function isExpiringSoon(tokens: Pick<StravaTokens, 'expiresAt'>, nowSec: number = Math.floor(Date.now() / 1000)): boolean {
  return tokens.expiresAt - nowSec < STRAVA_REFRESH_MARGIN_S;
}

export interface SecureBackend {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  deleteItem(key: string): Promise<void>;
}

let backendOverride: SecureBackend | null = null;

/** Test seam: in-memory backend for `bun test` (native module stays unloaded). */
export function __setSecureBackendForTests(backend: SecureBackend | null): void {
  backendOverride = backend;
}

async function secureBackend(): Promise<SecureBackend> {
  if (backendOverride) return backendOverride;
  // Lazy native import: expo-secure-store cannot be parsed by bun (kept out of
  // the static graph so `bun test` can import this module).
  const mod = (await import('expo-secure-store')) as typeof import('expo-secure-store');
  return {
    getItem: (key) => mod.getItemAsync(key),
    setItem: (key, value) => mod.setItemAsync(key, value).then(() => undefined),
    deleteItem: (key) => mod.deleteItemAsync(key),
  };
}

function isTokensShape(value: unknown): value is StravaTokens {
  const v = value as Partial<StravaTokens>;
  return (
    typeof v?.accessToken === 'string' &&
    typeof v?.refreshToken === 'string' &&
    typeof v?.expiresAt === 'number' &&
    typeof v?.athleteId === 'number' &&
    typeof v?.athleteName === 'string' &&
    (v?.scope == null || typeof v.scope === 'string')
  );
}

/** True when the stored grant includes `activity:read` (T-102 import guard). */
export function hasReadScope(tokens: Pick<StravaTokens, 'scope'> | null | undefined): boolean {
  const scope = tokens?.scope ?? '';
  return scope.split(',').map((s) => s.trim()).includes('activity:read');
}

export async function loadTokens(): Promise<StravaTokens | null> {
  const raw = await (await secureBackend()).getItem(STRAVA_TOKENS_KEY);
  if (raw == null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isTokensShape(parsed)) return parsed;
  } catch {
    // Corrupt entry: fall through to clear.
  }
  await clearTokens();
  return null;
}

export async function saveTokens(tokens: StravaTokens): Promise<void> {
  await (await secureBackend()).setItem(STRAVA_TOKENS_KEY, JSON.stringify(tokens));
}

export async function clearTokens(): Promise<void> {
  await (await secureBackend()).deleteItem(STRAVA_TOKENS_KEY);
}
