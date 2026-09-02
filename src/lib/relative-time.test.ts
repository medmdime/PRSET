import { describe, expect, test } from 'bun:test';
import { relativeDays } from './relative-time';

describe('relativeDays', () => {
  test('today', () => {
    const now = new Date('2026-09-02T12:00:00').getTime();
    expect(relativeDays(now, now, 'fr')).toBe("aujourd'hui");
    expect(relativeDays(now, now, 'en')).toBe('today');
  });
  test('yesterday', () => {
    const now = new Date('2026-09-02T12:00:00').getTime();
    const yesterday = now - 86400000;
    expect(relativeDays(yesterday, now, 'fr')).toBe('hier');
  });
  test('days ago', () => {
    const now = new Date('2026-09-02T12:00:00').getTime();
    expect(relativeDays(now - 3 * 86400000, now, 'fr')).toBe('il y a 3 j');
  });
  test('weeks ago', () => {
    const now = new Date('2026-09-02T12:00:00').getTime();
    expect(relativeDays(now - 14 * 86400000, now, 'fr')).toBe('il y a 2 sem.');
  });
});
