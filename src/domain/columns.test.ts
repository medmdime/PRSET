import { describe, expect, test } from 'bun:test';
import { columnsFor } from './columns';

describe('columnsFor', () => {
  test('weight_reps', () => {
    const cols = columnsFor('weight_reps', 'Kg');
    expect(cols.map((c) => c.key)).toEqual(['set', 'previous', 'kg', 'reps', 'check']);
    expect(cols.find((c) => c.key === 'kg')?.label).toBe('Kg');
  });
  test('reps', () => {
    expect(columnsFor('reps', 'Kg').find((c) => c.key === 'plusKg')).toBeDefined();
  });
  test('assisted', () => {
    expect(columnsFor('assisted', 'Kg').find((c) => c.key === 'minusKg')).toBeDefined();
  });
  test('duration', () => {
    expect(columnsFor('duration', 'Kg').map((c) => c.key)).toEqual(['set', 'time']);
  });
  test('cardio', () => {
    expect(columnsFor('cardio', 'Kg').map((c) => c.key)).toEqual(['set', 'km', 'time']);
  });
});
