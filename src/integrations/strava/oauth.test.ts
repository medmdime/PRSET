// Strava OAuth: refresh path with mocked fetch + in-memory secure store.
// The secret must never appear in logs or error messages.

import { beforeEach, describe, expect, test } from 'bun:test';

import {
  __setSecureBackendForTests,
  loadTokens,
  saveTokens,
  type SecureBackend,
} from './tokens';
import {
  completeStravaConnect,
  connectStrava,
  disconnectStrava,
  getValidAccessToken,
  parseAuthRedirect,
  StravaAuthError,
  type StravaSettingsPatch,
} from './oauth';

const NOW = 1_700_000_000;
const SECRET = 'shh-test-secret';

function memoryBackend(): SecureBackend {
  const store = new Map<string, string>();
  return {
    getItem: async (key) => store.get(key) ?? null,
    setItem: async (key, value) => {
      store.set(key, value);
    },
    deleteItem: async (key) => {
      store.delete(key);
    },
  };
}

function seedExpiring() {
  return saveTokens({
    accessToken: 'old-access',
    refreshToken: 'refresh-1',
    expiresAt: NOW + 60,
    athleteId: 9,
    athleteName: 'Thomas R.',
  });
}

function writes() {
  const patches: Partial<StravaSettingsPatch>[] = [];
  return { patches, writeSettings: (p: Partial<StravaSettingsPatch>) => patches.push(p) };
}

function jsonResponse(status: number, json: unknown) {
  return new Response(JSON.stringify(json), { status, headers: { 'Content-Type': 'application/json' } });
}

const freshTokens = {
  access_token: 'new-access',
  refresh_token: 'new-refresh',
  expires_at: NOW + 3600,
  athlete: { id: 9, firstname: 'Thomas', lastname: 'R.' },
};

beforeEach(() => {
  __setSecureBackendForTests(memoryBackend());
});

describe('parseAuthRedirect', () => {
  test('reads code and scope from the query', () => {
    expect(parseAuthRedirect('prset://localhost/strava?code=abc&scope=activity%3Awrite')).toEqual({
      code: 'abc',
      scope: 'activity:write',
    });
  });
  test('denied redirects carry no code', () => {
    expect(parseAuthRedirect('prset://localhost/strava?error=access_denied').code).toBeNull();
    expect(parseAuthRedirect('not a url').code).toBeNull();
  });
});

describe('getValidAccessToken', () => {
  test('returns the stored token untouched when it is fresh (no fetch)', async () => {
    await saveTokens({ accessToken: 'fresh', refreshToken: 'r', expiresAt: NOW + 3600, athleteId: 1, athleteName: 'A' });
    let fetched = 0;
    const token = await getValidAccessToken({
      nowSec: () => NOW,
      fetchFn: (async () => {
        fetched += 1;
        return jsonResponse(200, freshTokens);
      }) as unknown as typeof fetch,
    });
    expect(token).toBe('fresh');
    expect(fetched).toBe(0);
  });

  test('refreshes directly with Strava when expiring (form-encoded, secret in body)', async () => {
    await seedExpiring();
    const seen: { url: string; body: string; contentType: string | null }[] = [];
    const token = await getValidAccessToken({
      nowSec: () => NOW,
      clientId: 'cid-1',
      clientSecret: SECRET,
      ...writes(),
      fetchFn: (async (url: string, init?: RequestInit) => {
        const body = String(init?.body ?? '');
        seen.push({ url, body, contentType: new Headers(init?.headers).get('content-type') });
        return jsonResponse(200, freshTokens);
      }) as unknown as typeof fetch,
    });
    expect(token).toBe('new-access');
    expect(seen).toHaveLength(1);
    expect(seen[0]!.url).toBe('https://www.strava.com/oauth/token');
    const fields = new URLSearchParams(seen[0]!.body);
    expect(fields.get('grant_type')).toBe('refresh_token');
    expect(fields.get('client_id')).toBe('cid-1');
    expect(fields.get('client_secret')).toBe(SECRET);
    expect(fields.get('refresh_token')).toBe('refresh-1');
    expect(seen[0]!.contentType).toContain('application/x-www-form-urlencoded');
    expect((await loadTokens())?.accessToken).toBe('new-access');
  });

  test('a 401 from /refresh clears tokens, flags disconnected, throws revoked', async () => {
    await seedExpiring();
    const { patches, writeSettings } = writes();
    const err = await getValidAccessToken({
      nowSec: () => NOW,
      clientId: 'cid-1',
      clientSecret: SECRET,
      writeSettings,
      fetchFn: (async () => jsonResponse(401, { message: 'invalid' })) as unknown as typeof fetch,
    }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(StravaAuthError);
    expect((err as StravaAuthError).code).toBe('revoked');
    expect(await loadTokens()).toBeNull();
    expect(patches).toEqual([{ stravaConnected: false }]);
  });

  test('throws not_connected with no tokens, network on fetch failure (secret never leaks)', async () => {
    const nc = await getValidAccessToken({ nowSec: () => NOW }).catch((e: unknown) => e);
    expect((nc as StravaAuthError).code).toBe('not_connected');

    await seedExpiring();
    const err = await getValidAccessToken({
      nowSec: () => NOW,
      clientId: 'cid-1',
      clientSecret: SECRET,
      fetchFn: (async () => {
        throw new TypeError('down');
      }) as unknown as typeof fetch,
    }).catch((e: unknown) => e);
    expect((err as StravaAuthError).code).toBe('network');
    expect(String((err as Error).message)).not.toContain(SECRET);

    const bad = await getValidAccessToken({
      nowSec: () => NOW,
      clientId: 'cid-1',
      clientSecret: SECRET,
      fetchFn: (async () => jsonResponse(500, {})) as unknown as typeof fetch,
    }).catch((e: unknown) => e);
    expect((bad as StravaAuthError).code).toBe('strava');
    expect(String((bad as Error).message)).not.toContain(SECRET);
  });
});

describe('connectStrava', () => {
  test('cancel leaves everything disconnected with no error', async () => {
    const { patches, writeSettings } = writes();
    const out = await connectStrava({
      clientId: 'cid-1',
      clientSecret: SECRET,
      writeSettings,
      openAuthSession: async () => ({ type: 'cancel' }),
    });
    expect(out).toBe('cancelled');
    expect(patches).toEqual([]);
    expect(await loadTokens()).toBeNull();
  });

  test('denying at Strava (no code) is a silent cancel', async () => {
    const out = await connectStrava({
      clientId: 'cid-1',
      clientSecret: SECRET,
      ...writes(),
      openAuthSession: async () => ({ type: 'success', url: 'prset://localhost/strava?error=access_denied' }),
    });
    expect(out).toBe('cancelled');
    expect(await loadTokens()).toBeNull();
  });

  test('approving exchanges the code, saves tokens and flags settings', async () => {
    const { patches, writeSettings } = writes();
    const seen: string[] = [];
    const out = await connectStrava({
      clientId: 'cid-1',
      clientSecret: SECRET,
      writeSettings,
      nowMs: () => 1_700_000_000_000,
      openAuthSession: async (authUrl) => {
        seen.push(authUrl);
        return { type: 'success', url: 'prset://localhost/strava?code=abc&scope=activity:write' };
      },
      fetchFn: (async (_url: string, init?: RequestInit) => {
        const fields = new URLSearchParams(String(init?.body ?? ''));
        expect(fields.get('grant_type')).toBe('authorization_code');
        expect(fields.get('code')).toBe('abc');
        expect(fields.get('client_secret')).toBe(SECRET);
        return jsonResponse(200, freshTokens);
      }) as unknown as typeof fetch,
    });
    expect(out).toBe('connected');
    expect(seen[0]).toContain('https://www.strava.com/oauth/authorize');
    expect(seen[0]).toContain('scope=activity%3Awrite');
    expect(await loadTokens()).toEqual({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
      expiresAt: NOW + 3600,
      athleteId: 9,
      athleteName: 'Thomas R.',
      scope: 'activity:write',
    });
    expect(patches).toEqual([{ stravaConnected: true, stravaAthleteName: 'Thomas R.', stravaConnectedAt: 1_700_000_000_000 }]);
  });

  test('import opt-in requests both scopes comma-separated and stores the grant', async () => {
    const seen: string[] = [];
    const out = await connectStrava({
      clientId: 'cid-1',
      clientSecret: SECRET,
      ...writes(),
      scopes: ['activity:write', 'activity:read'],
      openAuthSession: async (authUrl) => {
        seen.push(authUrl);
        return { type: 'success', url: 'prset://localhost/strava?code=abc&scope=activity%3Awrite%2Cactivity%3Aread' };
      },
      fetchFn: (async () => jsonResponse(200, freshTokens)) as unknown as typeof fetch,
    });
    expect(out).toBe('connected');
    expect(seen[0]).toContain('scope=activity%3Awrite%2Cactivity%3Aread');
    expect((await loadTokens())?.scope).toBe('activity:write,activity:read');
  });
});

describe('completeStravaConnect', () => {
  test('cold-start code exchange saves tokens and flags settings', async () => {
    const { patches, writeSettings } = writes();
    const out = await completeStravaConnect('cold-code', {
      clientId: 'cid-1',
      clientSecret: SECRET,
      writeSettings,
      nowMs: () => 1_700_000_000_000,
      fetchFn: (async (_url: string, init?: RequestInit) => {
        const fields = new URLSearchParams(String(init?.body ?? ''));
        expect(fields.get('grant_type')).toBe('authorization_code');
        expect(fields.get('code')).toBe('cold-code');
        return jsonResponse(200, freshTokens);
      }) as unknown as typeof fetch,
    });
    expect(out).toBe('connected');
    expect((await loadTokens())?.accessToken).toBe('new-access');
    expect(patches).toEqual([{ stravaConnected: true, stravaAthleteName: 'Thomas R.', stravaConnectedAt: 1_700_000_000_000 }]);
  });
});

describe('disconnectStrava', () => {
  test('calls /oauth/deauthorize with the bearer token then clears everything', async () => {
    await seedExpiring();
    const { patches, writeSettings } = writes();
    const calls: { url: string; auth: string | null }[] = [];
    await disconnectStrava({
      writeSettings,
      fetchFn: (async (url: string, init?: RequestInit) => {
        calls.push({ url, auth: new Headers(init?.headers).get('authorization') });
        return new Response(null, { status: 200 });
      }) as unknown as typeof fetch,
    });
    expect(calls).toEqual([{ url: 'https://www.strava.com/oauth/deauthorize', auth: 'Bearer old-access' }]);
    expect(await loadTokens()).toBeNull();
    expect(patches).toEqual([{ stravaConnected: false, stravaAthleteName: null, stravaConnectedAt: null }]);
  });

  test('offline: still clears local tokens', async () => {
    await seedExpiring();
    const { patches, writeSettings } = writes();
    await disconnectStrava({
      writeSettings,
      fetchFn: (async () => {
        throw new TypeError('down');
      }) as unknown as typeof fetch,
    });
    expect(await loadTokens()).toBeNull();
    expect(patches).toEqual([{ stravaConnected: false, stravaAthleteName: null, stravaConnectedAt: null }]);
  });
});
