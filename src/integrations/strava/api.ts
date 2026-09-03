// Authenticated Strava API calls (spec 16). Used by T-101 (publish) and
// T-102 (import): adds the bearer token from `oauth.ts` and maps failures.

import { getValidAccessToken, markRevoked, StravaAuthError, writeStravaSettings, type StravaDeps } from './oauth';

export const STRAVA_API_BASE = 'https://www.strava.com/api/v3';

export class StravaApiError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`strava_api_${status}`);
    this.name = 'StravaApiError';
    this.status = status;
  }
}

export class StravaRateLimitError extends Error {
  constructor() {
    super('strava_rate_limited');
    this.name = 'StravaRateLimitError';
  }
}

/**
 * `GET/POST …/api/v3<path>` with the bearer token. `401` means the grant died
 * at Strava → tokens are cleared and `revoked` is thrown (the card then shows
 * `strava.reconnect`); `429` → `StravaRateLimitError` (does not count as an
 * attempt in the T-101 queue); anything else → `StravaApiError(status)`.
 */
export async function stravaFetch(path: string, init: RequestInit = {}, deps: StravaDeps = {}): Promise<Response> {
  const token = await getValidAccessToken(deps);
  const fetchFn = deps.fetchFn ?? fetch;
  let res: Response;
  try {
    res = await fetchFn(`${STRAVA_API_BASE}${path}`, {
      ...init,
      headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new StravaAuthError('network');
  }
  if (res.status === 401) {
    return markRevoked(deps.writeSettings ?? writeStravaSettings);
  }
  if (res.status === 429) throw new StravaRateLimitError();
  if (!res.ok) throw new StravaApiError(res.status);
  return res;
}
