import { describe, expect, test } from 'bun:test';

import { errorCodeOf, GoogleAuthError, mapGoogleError } from './google-errors';

describe('mapGoogleError', () => {
  test('SIGN_IN_CANCELLED maps to cancelled', () => {
    expect(mapGoogleError({ code: 'SIGN_IN_CANCELLED' })).toBe('cancelled');
    expect(mapGoogleError('SIGN_IN_CANCELLED')).toBe('cancelled');
  });

  test('PLAY_SERVICES_NOT_AVAILABLE maps to play_services', () => {
    expect(mapGoogleError({ code: 'PLAY_SERVICES_NOT_AVAILABLE' })).toBe('play_services');
  });

  test('SIGN_IN_REQUIRED maps to not_signed_in', () => {
    expect(mapGoogleError({ code: 'SIGN_IN_REQUIRED' })).toBe('not_signed_in');
  });

  test('IN_PROGRESS maps to unknown', () => {
    expect(mapGoogleError({ code: 'IN_PROGRESS' })).toBe('unknown');
    expect(mapGoogleError({ code: 'ASYNC_OP_IN_PROGRESS' })).toBe('unknown');
  });

  test('network failures map to network', () => {
    expect(mapGoogleError({ code: 'NETWORK_ERROR' })).toBe('network');
    expect(mapGoogleError(new TypeError('Network request failed'))).toBe('network');
    expect(mapGoogleError(new Error('fetch failed'))).toBe('network');
  });

  test('anything else maps to unknown', () => {
    expect(mapGoogleError({ code: 'NULL_PRESENTER' })).toBe('unknown');
    expect(mapGoogleError({ code: 12501 })).toBe('unknown');
    expect(mapGoogleError(null)).toBe('unknown');
    expect(mapGoogleError(undefined)).toBe('unknown');
    expect(mapGoogleError(new Error('boom'))).toBe('unknown');
  });
});

describe('errorCodeOf', () => {
  test('extracts string codes only', () => {
    expect(errorCodeOf('SIGN_IN_CANCELLED')).toBe('SIGN_IN_CANCELLED');
    expect(errorCodeOf({ code: 'IN_PROGRESS' })).toBe('IN_PROGRESS');
    expect(errorCodeOf({ code: 12501 })).toBeUndefined();
    expect(errorCodeOf({})).toBeUndefined();
    expect(errorCodeOf(null)).toBeUndefined();
  });
});

describe('GoogleAuthError', () => {
  test('carries its code as message and name', () => {
    const error = new GoogleAuthError('not_signed_in');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('GoogleAuthError');
    expect(error.code).toBe('not_signed_in');
    expect(error.message).toBe('not_signed_in');
  });
});
