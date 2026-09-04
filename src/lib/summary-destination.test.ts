import { describe, expect, test } from 'bun:test';

import { summaryDestination } from './summary-destination';

describe('summaryDestination (spec 03 §3.10b save sequence)', () => {
  test('records → celebration', () => {
    expect(summaryDestination(2, 'w1')).toEqual({ route: 'celebration', workoutId: 'w1' });
  });
  test('no records → saved workout detail', () => {
    expect(summaryDestination(0, 'w1')).toEqual({ route: 'detail', workoutId: 'w1' });
  });
  test('no id → Séance hub', () => {
    expect(summaryDestination(0, null)).toEqual({ route: 'hub' });
  });
  test('records but no id → hub (never a dead celebration)', () => {
    expect(summaryDestination(3, '')).toEqual({ route: 'hub' });
  });
});
