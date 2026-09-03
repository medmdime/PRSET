import { describe, expect, test } from 'bun:test';

import { buildLink, parseAppLink, routeFor, shouldStashLink, type AppLink } from './links';

describe('parseAppLink', () => {
  test('workout link', () => {
    expect(parseAppLink('prset://workout/abc-123')).toEqual({ kind: 'workout', id: 'abc-123' });
  });
  test('routine link', () => {
    expect(parseAppLink('prset://routine/push-a')).toEqual({ kind: 'routine', id: 'push-a' });
  });
  test('routine import link keeps the file param', () => {
    expect(parseAppLink('prset://routine/import?file=%2Ftmp%2Fpush.prset-routine.json')).toEqual({
      kind: 'routine-import',
      file: '/tmp/push.prset-routine.json',
    });
  });
  test('routine import link keeps the inline d param', () => {
    expect(parseAppLink('prset://routine/import?d=abc123')).toEqual({ kind: 'routine-import', data: 'abc123' });
  });
  test('routine import without file is unknown', () => {
    expect(parseAppLink('prset://routine/import')).toEqual({ kind: 'unknown', url: 'prset://routine/import' });
  });
  test('strava callback keeps code and scope', () => {
    expect(parseAppLink('prset://localhost/strava?code=xyz&scope=read,activity:write')).toEqual({
      kind: 'strava-callback',
      code: 'xyz',
      scope: 'read,activity:write',
    });
  });
  test('strava denial (no code) is still a strava-callback', () => {
    expect(parseAppLink('prset://localhost/strava?error=access_denied')).toEqual({
      kind: 'strava-callback',
      error: 'access_denied',
    });
  });
  test('removed user links are unknown', () => {
    expect(parseAppLink('prset://user/alice')).toEqual({ kind: 'unknown', url: 'prset://user/alice' });
  });
  test('https universal-link variants', () => {
    expect(parseAppLink('https://prset.app/workout/abc')).toEqual({ kind: 'workout', id: 'abc' });
    expect(parseAppLink('https://prset.app/routine/push-a')).toEqual({ kind: 'routine', id: 'push-a' });
    expect(parseAppLink('https://www.prset.app/localhost/strava?code=c')).toEqual({ kind: 'strava-callback', code: 'c' });
  });
  test('file routine files', () => {
    expect(parseAppLink('file:///private/tmp/push.prset-routine.json')).toEqual({
      kind: 'routine-import',
      file: 'file:///private/tmp/push.prset-routine.json',
    });
  });
  test('unknown fallback', () => {
    expect(parseAppLink('prset://nowhere/nothing')).toEqual({ kind: 'unknown', url: 'prset://nowhere/nothing' });
    expect(parseAppLink('https://example.com/x')).toEqual({ kind: 'unknown', url: 'https://example.com/x' });
    expect(parseAppLink('not a url at all')).toEqual({ kind: 'unknown', url: 'not a url at all' });
    expect(parseAppLink('')).toEqual({ kind: 'unknown', url: '' });
  });
});

describe('buildLink round trip', () => {
  const cases: AppLink[] = [
    { kind: 'workout', id: 'abc-123' },
    { kind: 'routine', id: 'push-a' },
    { kind: 'routine-import', file: '/tmp/push.prset-routine.json' },
    { kind: 'routine-import', data: 'abc123' },
    { kind: 'strava-callback', code: 'xyz', scope: 'read' },
    { kind: 'strava-callback', error: 'access_denied' },
  ];
  for (const link of cases) {
    test(`round trip ${link.kind}`, () => {
      expect(parseAppLink(buildLink(link))).toEqual(link);
    });
  }
  test('routine ids survive encoding', () => {
    const link: AppLink = { kind: 'routine', id: 'push a/b' };
    expect(parseAppLink(buildLink(link))).toEqual(link);
  });
});

describe('routeFor', () => {
  test('targets the existing route files', () => {
    expect(routeFor({ kind: 'workout', id: 'abc' })).toBe('/workout/abc');
    expect(routeFor({ kind: 'routine', id: 'push-a' })).toBe('/routine/push-a');
    expect(routeFor({ kind: 'routine-import', file: '/tmp/p.prset-routine.json' })).toBe('/routine/import?fileUri=%2Ftmp%2Fp.prset-routine.json');
    expect(routeFor({ kind: 'routine-import', data: 'abc123' })).toBe('/routine/import?d=abc123');
    expect(routeFor({ kind: 'strava-callback', code: 'xyz' })).toBe('/localhost/strava?code=xyz');
    expect(routeFor({ kind: 'unknown', url: 'prset://nope' })).toBeNull();
  });
});

describe('shouldStashLink', () => {
  test('stash until the DB gate is ready and onboarding is done', () => {
    expect(shouldStashLink(false, false)).toBe(true);
    expect(shouldStashLink(true, false)).toBe(true);
    expect(shouldStashLink(false, true)).toBe(true);
    expect(shouldStashLink(true, true)).toBe(false);
  });
});
