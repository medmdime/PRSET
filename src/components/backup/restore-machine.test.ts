import { describe, expect, test } from 'bun:test';

import { formatBackupDate, formatBackupSize, nextRestorePhase, restoreErrorKey } from './restore-machine';

describe('nextRestorePhase', () => {
  test('happy path walks idle to done', () => {
    expect(nextRestorePhase('idle', 'start')).toBe('signingIn');
    expect(nextRestorePhase('signingIn', 'signedIn')).toBe('searching');
    expect(nextRestorePhase('searching', 'backupFound')).toBe('found');
    expect(nextRestorePhase('found', 'restore')).toBe('restoring');
    expect(nextRestorePhase('restoring', 'restored')).toBe('done');
  });

  test('missing backup lands on notFound, other account restarts sign-in', () => {
    expect(nextRestorePhase('searching', 'backupMissing')).toBe('notFound');
    expect(nextRestorePhase('notFound', 'start')).toBe('signingIn');
  });

  test('cancel returns to idle, failures go to error, retry restarts', () => {
    expect(nextRestorePhase('signingIn', 'cancelled')).toBe('idle');
    expect(nextRestorePhase('signingIn', 'signInFailed')).toBe('error');
    expect(nextRestorePhase('searching', 'searchFailed')).toBe('error');
    expect(nextRestorePhase('restoring', 'restoreFailed')).toBe('error');
    expect(nextRestorePhase('error', 'retry')).toBe('signingIn');
    expect(nextRestorePhase('error', 'restore')).toBe('restoring');
  });

  test('unknown pairs stay put', () => {
    expect(nextRestorePhase('done', 'retry')).toBe('done');
    expect(nextRestorePhase('idle', 'restored')).toBe('idle');
  });
});

describe('formatBackupSize', () => {
  test('megabytes use a comma in FR, a point in EN', () => {
    expect(formatBackupSize(3.2 * 1024 * 1024, 'fr')).toBe('3,2 Mo');
    expect(formatBackupSize(3.2 * 1024 * 1024, 'en')).toBe('3.2 MB');
  });

  test('small backups render as Ko/KB', () => {
    expect(formatBackupSize(214 * 1024, 'fr')).toBe('214,0 Ko');
    expect(formatBackupSize(214 * 1024, 'en')).toBe('214.0 KB');
  });

  test('invalid input stays neutral', () => {
    expect(formatBackupSize(Number.NaN, 'fr')).toBe('0 Ko');
  });
});

describe('formatBackupDate', () => {
  test('renders day, month and year', () => {
    const label = formatBackupDate(Date.parse('2026-08-12T10:00:00Z'), 'fr');
    expect(label).toContain('12');
    expect(label).toContain('2026');
  });
});

describe('restoreErrorKey', () => {
  test('sign-in vs restore failures use different keys', () => {
    expect(restoreErrorKey('signin')).toBe('errors.googleSignIn');
    expect(restoreErrorKey('search')).toBe('onboarding.restore.error');
    expect(restoreErrorKey('restore')).toBe('onboarding.restore.error');
  });
});
