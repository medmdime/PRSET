import { describe, expect, test } from 'bun:test';

import { barOptionKey, closestReachable, computePlates, groupPlates, resolveBarKg, smallestIncrementKg } from './plates';

describe('plate calculator (spec 13.9)', () => {
  test('100 kg on a 20 kg bar → 25 + 15 per side', () => {
    const r = computePlates(100, 20);
    expect(r.perSide).toEqual([25, 15]);
    expect(r.loadedKg).toBe(100);
    expect(r.remainderKg).toBe(0);
    expect(r.unreachable).toBe(false);
  });
  test('82.5 kg → 25 + 5 + 1.25', () => {
    expect(computePlates(82.5).perSide).toEqual([25, 5, 1.25]);
  });
  test('respects pair inventory and reports the closest achievable', () => {
    const r = computePlates(150, 20, [
      { kg: 25, pairs: 2 },
      { kg: 5, pairs: 1 },
    ]);
    expect(r.perSide).toEqual([25, 25, 5]);
    expect(r.loadedKg).toBe(130);
    expect(r.remainderKg).toBe(20);
    expect(r.unreachable).toBe(true);
  });
  test('target below bar loads nothing', () => {
    const r = computePlates(15, 20);
    expect(r.perSide).toEqual([]);
    expect(r.loadedKg).toBe(20);
    expect(r.unreachable).toBe(true);
  });
  test('grouping and increment helpers', () => {
    expect(groupPlates([25, 25, 5, 1.25])).toEqual([
      { kg: 25, count: 2 },
      { kg: 5, count: 1 },
      { kg: 1.25, count: 1 },
    ]);
    expect(smallestIncrementKg()).toBe(2.5);
  });
  test('resolveBarKg precedence', () => {
    expect(resolveBarKg(15, 20, 20)).toBe(15);
    expect(resolveBarKg(null, 15, 20)).toBe(15);
    expect(resolveBarKg(null, null, 20)).toBe(20);
  });
  test('closestReachable', () => {
    expect(closestReachable(100, 20)).toBe(100);
    expect(closestReachable(150, 20, [{ kg: 25, pairs: 1 }])).toBe(70);
  });
  test('barOptionKey', () => {
    expect(barOptionKey(20)).toBe('20');
    expect(barOptionKey(15)).toBe('15');
    expect(barOptionKey(10)).toBe('10');
    expect(barOptionKey(22)).toBe('custom');
    expect(barOptionKey(7.5)).toBe('custom');
  });
});
