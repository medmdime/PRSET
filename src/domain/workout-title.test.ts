import { describe, expect, test } from 'bun:test';

import { defaultTitleKey } from './workout-title';

describe('defaultTitleKey', () => {
  test('morning', () => {
    expect(defaultTitleKey(new Date('2026-09-02T08:00:00'))).toBe('workout.defaultTitleMorning');
    expect(defaultTitleKey(new Date('2026-09-02T11:59:00'))).toBe('workout.defaultTitleMorning');
  });
  test('noon', () => {
    expect(defaultTitleKey(new Date('2026-09-02T12:00:00'))).toBe('workout.defaultTitleNoon');
    expect(defaultTitleKey(new Date('2026-09-02T16:59:00'))).toBe('workout.defaultTitleNoon');
  });
  test('evening', () => {
    expect(defaultTitleKey(new Date('2026-09-02T17:00:00'))).toBe('workout.defaultTitleEvening');
    expect(defaultTitleKey(new Date('2026-09-02T23:00:00'))).toBe('workout.defaultTitleEvening');
  });
});
