import { beforeEach, describe, expect, test } from 'bun:test';
import type { TFunction } from 'i18next';

import { dateCaption } from './date-caption';

const t = ((key: string, opts?: Record<string, unknown>) =>
  key === 'common.today' ? 'Today' : `ago:${String(opts?.time ?? '')}`) as unknown as TFunction;

const NOW = new Date(2026, 7, 25, 12, 0, 0).getTime();
const DAY_MS = 86_400_000;
beforeEach(() => {
  Date.now = () => NOW;
});

describe('dateCaption', () => {
  test('today returns common.today', () => {
    expect(dateCaption(NOW - 3_600_000, 'fr', t)).toBe('Today');
  });
  test('within 7 days returns the relative time', () => {
    expect(dateCaption(NOW - 3 * DAY_MS, 'fr', t).startsWith('ago:')).toBe(true);
  });
  test('older than 7 days returns the short date d MMM', () => {
    expect(dateCaption(NOW - 15 * DAY_MS, 'fr', t)).toBe('10 août');
    expect(dateCaption(NOW - 15 * DAY_MS, 'en', t)).toBe('10 Aug');
  });
});
