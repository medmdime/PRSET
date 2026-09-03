// Strava token storage: parse + expiry (pure) and the secure-store wrapper.

import { describe, expect, test } from 'bun:test';

import {
  __setSecureBackendForTests,
  clearTokens,
  isExpiringSoon,
  loadTokens,
  parseTokenResponse,
  saveTokens,
  type SecureBackend,
  type StravaTokens,
} from './tokens';

function response(overrides: Record<string, unknown> = {}) {
  return {
    access_token: 'access-123',
    refresh_token: 'refresh-456',
    expires_at: 1_800_000_000,
    athlete: { id: 987, firstname: 'Thomas', lastname: 'R.' },
    ...overrides,
  };
}

describe('parseTokenResponse', () => {
  test('parses the Strava shape', () => {
    expect(parseTokenResponse(response())).toEqual({
      accessToken: 'access-123',
      refreshToken: 'refresh-456',
      expiresAt: 1_800_000_000,
      athleteId: 987,
      athleteName: 'Thomas R.',
    });
  });

  test('falls back to #id when the athlete has no name parts', () => {
    const tokens = parseTokenResponse(response({ athlete: { id: 42, firstname: '', lastname: null } }));
    expect(tokens.athleteName).toBe('#42');
  });

  test('throws on junk (missing token, bad expiry, missing athlete)', () => {
    expect(() => parseTokenResponse(response({ access_token: '' }))).toThrow();
    expect(() => parseTokenResponse(response({ refresh_token: null }))).toThrow();
    expect(() => parseTokenResponse(response({ expires_at: 'soon' }))).toThrow();
    expect(() => parseTokenResponse(response({ athlete: null }))).toThrow();
    expect(() => parseTokenResponse(null)).toThrow();
  });
});

describe('isExpiringSoon', () => {
  test('true within 5 min, false beyond', () => {
    const now = 1_700_000_000;
    expect(isExpiringSoon({ expiresAt: now + 299 }, now)).toBe(true);
    expect(isExpiringSoon({ expiresAt: now + 300 }, now)).toBe(false);
    expect(isExpiringSoon({ expiresAt: now + 3600 }, now)).toBe(false);
    expect(isExpiringSoon({ expiresAt: now - 10 }, now)).toBe(true);
  });
});

function memoryBackend(): SecureBackend & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: async (key) => store.get(key) ?? null,
    setItem: async (key, value) => {
      store.set(key, value);
    },
    deleteItem: async (key) => {
      store.delete(key);
    },
  };
}

describe('secure-store wrapper', () => {
  test('round-trips tokens and clears them', async () => {
    const backend = memoryBackend();
    __setSecureBackendForTests(backend);
    try {
      expect(await loadTokens()).toBeNull();
      const tokens: StravaTokens = {
        accessToken: 'a',
        refreshToken: 'r',
        expiresAt: 1_800_000_000,
        athleteId: 7,
        athleteName: 'Thomas R.',
      };
      await saveTokens(tokens);
      expect(await loadTokens()).toEqual(tokens);
      await clearTokens();
      expect(await loadTokens()).toBeNull();
    } finally {
      __setSecureBackendForTests(null);
    }
  });

  test('a corrupt entry is cleared and reads as null', async () => {
    const backend = memoryBackend();
    backend.store.set('strava.tokens', '{not json');
    __setSecureBackendForTests(backend);
    try {
      expect(await loadTokens()).toBeNull();
      expect(backend.store.has('strava.tokens')).toBe(false);
    } finally {
      __setSecureBackendForTests(null);
    }
  });
});
