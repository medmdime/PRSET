import { describe, expect, test } from 'bun:test';

import { formatTarget } from './targets';

describe('formatTarget', () => {
  test('fixed reps weight', () => {
    expect(formatTarget({ targetRepsMin: 8, targetRepsMax: 8, targetWeightKg: 80 }, 'weight_reps', 'kg')).toBe('8 × 80 kg');
  });
  test('range', () => {
    expect(formatTarget({ targetRepsMin: 8, targetRepsMax: 12 }, 'weight_reps')).toBe('8–12');
  });
  test('duration', () => {
    expect(formatTarget({ targetDurationS: 60 }, 'duration')).toBe('1:00');
  });
  test('cardio', () => {
    expect(formatTarget({ targetDistanceM: 5000, targetDurationS: 1500 }, 'cardio')).toBe('5 km · 25:00');
  });
  test('warm prefix', () => {
    expect(formatTarget({ targetRepsMin: 8, targetRepsMax: 8, setType: 'W' }, 'weight_reps')).toBe('W 8');
  });
});
