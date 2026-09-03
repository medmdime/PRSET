import { describe, expect, test } from 'bun:test';

import { formatWeight } from '@/domain/calc';

import { formatRecordDelta, formatRecordValue } from './format';

const rec = (kind: 'max_weight' | 'e1rm' | 'session_volume' | 'reps_at_weight', value: number, previousValue: number | null = null, weightKg: number | null = null) => ({
  kind,
  value,
  previousValue,
  weightKg,
});

describe('formatRecordValue (spec 03 §3.13)', () => {
  test('kg kinds render in kg (fr decimals)', () => {
    expect(formatRecordValue(rec('max_weight', 102.5), 'kg')).toBe('102,5 kg');
    expect(formatRecordValue(rec('e1rm', 100), 'kg')).toBe('100 kg');
    expect(formatRecordValue(rec('session_volume', 840), 'kg')).toBe('840 kg');
  });

  test('kg kinds convert to lb', () => {
    expect(formatRecordValue(rec('max_weight', 102.5), 'lb')).toBe(formatWeight(102.5, 'lb', { locale: 'fr' }));
    expect(formatRecordValue(rec('e1rm', 100), 'lb')).toBe(formatWeight(100, 'lb', { locale: 'fr' }));
    expect(formatRecordValue(rec('session_volume', 840), 'lb')).toBe(formatWeight(840, 'lb', { locale: 'fr' }));
  });

  test('reps_at_weight renders a rep count in both units', () => {
    expect(formatRecordValue(rec('reps_at_weight', 8, null, 80), 'kg')).toBe('8 reps');
    expect(formatRecordValue(rec('reps_at_weight', 8, null, 80), 'lb')).toBe('8 reps');
    expect(formatRecordValue(rec('reps_at_weight', 1, null, 60), 'kg')).toBe('1 rep');
  });

  test('english locale uses a dot decimal', () => {
    expect(formatRecordValue(rec('max_weight', 102.5), 'kg', 'en')).toBe('102.5 kg');
  });
});

describe('formatRecordDelta (spec 03 §3.13)', () => {
  test('null previous → null (first record)', () => {
    expect(formatRecordDelta(rec('max_weight', 80, null), 'kg')).toBeNull();
    expect(formatRecordDelta(rec('reps_at_weight', 8, null, 80), 'kg')).toBeNull();
  });

  test('kg kinds show a signed weight delta', () => {
    expect(formatRecordDelta(rec('max_weight', 102.5, 100), 'kg')).toBe('+2,5 kg');
    expect(formatRecordDelta(rec('e1rm', 104.5, 101.3), 'kg')).toBe(`+${formatWeight(104.5 - 101.3, 'kg', { locale: 'fr' })}`);
    expect(formatRecordDelta(rec('session_volume', 900, 840), 'kg')).toBe('+60 kg');
  });

  test('kg deltas convert to lb', () => {
    expect(formatRecordDelta(rec('max_weight', 102.5, 100), 'lb')).toBe(`+${formatWeight(2.5, 'lb', { locale: 'fr' })}`);
    expect(formatRecordDelta(rec('session_volume', 900, 840), 'lb')).toBe(`+${formatWeight(60, 'lb', { locale: 'fr' })}`);
  });

  test('reps deltas show a signed rep count', () => {
    expect(formatRecordDelta(rec('reps_at_weight', 9, 8, 80), 'kg')).toBe('+1 rep');
    expect(formatRecordDelta(rec('reps_at_weight', 10, 8, 80), 'kg')).toBe('+2 reps');
    expect(formatRecordDelta(rec('reps_at_weight', 10, 8, 80), 'lb')).toBe('+2 reps');
  });
});
