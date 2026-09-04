import { describe, expect, test } from 'bun:test';

import { epley1RM, estimateKcal, formatChrono, formatDurationHuman, formatNumber, formatSetShort, formatWeight, kgToLb, lbToKg, pastChronoLabel, setVolumeKg, shouldImportHealthWeight, workoutVolumeKg } from './calc';

describe('units', () => {
  test('kg ↔ lb round trip', () => {
    expect(lbToKg(kgToLb(100))).toBeCloseTo(100, 6);
    expect(kgToLb(100)).toBeCloseTo(220.46, 2);
  });
});

describe('volume (spec 03.13)', () => {
  test('warm-ups and unvalidated sets are excluded', () => {
    expect(setVolumeKg({ setType: 'W', completed: true, weightKg: 40, reps: 10 })).toBe(0);
    expect(setVolumeKg({ setType: 'N', completed: false, weightKg: 80, reps: 8 })).toBe(0);
    expect(setVolumeKg({ setType: 'N', completed: true, weightKg: 80, reps: 8 })).toBe(640);
    expect(setVolumeKg({ setType: 'F', completed: true, weightKg: 80, reps: 8 })).toBe(640);
    expect(setVolumeKg({ setType: 'D', completed: true, weightKg: 60, reps: 8 })).toBe(480);
  });
  test('bodyweight counts only added load; assisted, duration and cardio count 0', () => {
    expect(setVolumeKg({ setType: 'N', completed: true, weightKg: 20, reps: 8 }, 'reps')).toBe(160);
    expect(setVolumeKg({ setType: 'N', completed: true, weightKg: null, reps: 12 }, 'reps')).toBe(0);
    expect(setVolumeKg({ setType: 'N', completed: true, weightKg: 15, reps: 8 }, 'assisted')).toBe(0);
    expect(setVolumeKg({ setType: 'N', completed: true, weightKg: null, reps: null, durationS: 60 }, 'duration')).toBe(0);
  });
  test('workout volume sums working sets', () => {
    const vol = workoutVolumeKg([
      { set: { setType: 'W', completed: true, weightKg: 40, reps: 10 }, measureType: 'weight_reps' },
      { set: { setType: 'N', completed: true, weightKg: 80, reps: 8 }, measureType: 'weight_reps' },
      { set: { setType: 'N', completed: true, weightKg: 80, reps: 8 }, measureType: 'weight_reps' },
    ]);
    expect(vol).toBe(1280);
  });
});

describe('Epley 1RM', () => {
  test('formula and 12-rep cap', () => {
    expect(epley1RM(100, 1)).toBe(100);
    expect(epley1RM(80, 8)).toBeCloseTo(101.33, 2);
    expect(epley1RM(80, 12)).toBeCloseTo(112, 2);
    expect(epley1RM(80, 13)).toBeNull();
    expect(epley1RM(0, 5)).toBeNull();
    expect(epley1RM(80, 0)).toBeNull();
  });
});

describe('formatting', () => {
  test('chrono', () => {
    expect(formatChrono(0)).toBe('0:00');
    expect(formatChrono(48)).toBe('0:48');
    expect(formatChrono(23 * 60 + 41)).toBe('23:41');
    expect(formatChrono(3600 + 12 * 60 + 8)).toBe('1:12:08');
  });
  test('human duration', () => {
    expect(formatDurationHuman(48 * 60)).toBe('48 min');
    expect(formatDurationHuman(3600 + 12 * 60)).toBe('1 h 12');
  });
  test('human duration under a minute (G-069)', () => {
    expect(formatDurationHuman(0)).toBe('< 1 min');
    expect(formatDurationHuman(30)).toBe('< 1 min');
    expect(formatDurationHuman(59)).toBe('< 1 min');
    expect(formatDurationHuman(60)).toBe('1 min');
  });
  test('french numbers', () => {
    expect(formatNumber(12450, 'fr')).toBe('12 450');
    expect(formatNumber(82.5, 'fr')).toBe('82,5');
    expect(formatNumber(82.5, 'en')).toBe('82.5');
    expect(formatNumber(1234567.891, 'en', 1)).toBe('1,234,567.9');
  });
  test('weights', () => {
    expect(formatWeight(82.5)).toBe('82,5 kg');
    expect(formatWeight(12450)).toBe('12 450 kg');
    expect(formatWeight(12450, 'kg', { tonnes: true })).toBe('12,4 t'); // spec 06.3 example
    expect(formatWeight(9999, 'kg', { tonnes: true })).toBe('9 999 kg');
    expect(formatWeight(100, 'lb')).toBe('220,5 lb'); // at most 1 decimal (G-066)
  });
  test('compact volumes in both units (G-066)', () => {
    expect(formatWeight(12450, 'kg', { tonnes: true })).toBe('12,4 t');
    expect(formatWeight(8540.4, 'kg', { tonnes: true })).toBe('8 540 kg');
    expect(formatWeight(8319.8, 'lb', { tonnes: true })).toBe('18 342 lb');
    expect(formatWeight(32, 'lb')).toBe('70,5 lb');
    expect(formatWeight(60)).toBe('60 kg');
  });
  test('short set formats per measure type', () => {
    expect(formatSetShort({ weightKg: 80, reps: 8 }, 'weight_reps')).toBe('80 × 8');
    expect(formatSetShort({ weightKg: 20, reps: 8 }, 'reps')).toBe('+20 × 8');
    expect(formatSetShort({ weightKg: null, reps: 12 }, 'reps')).toBe('12 reps');
    expect(formatSetShort({ weightKg: 15, reps: 8 }, 'assisted')).toBe('−15 × 8');
    expect(formatSetShort({ weightKg: null, reps: null, durationS: 90 }, 'duration')).toBe('1:30');
    expect(formatSetShort({ weightKg: null, reps: null, durationS: 1500, distanceM: 5000 }, 'cardio')).toBe('5 km · 25:00');
  });
});

describe('past chrono (spec 03 §3.2, G-021)', () => {
  test('dash until an end time is set, duration after', () => {
    expect(pastChronoLabel(1000, null)).toBe('—');
    expect(pastChronoLabel(1000, undefined)).toBe('—');
    expect(pastChronoLabel(0, 3_661_000)).toBe('1:01:01');
    expect(pastChronoLabel(0, 48_000)).toBe('0:48');
  });
});

describe('health energy estimate (spec 09, T-113)', () => {
  test('kcal = 6 MET × weightKg × hours', () => {
    expect(estimateKcal(75, 3600)).toBe(450);
    expect(estimateKcal(80, 1800)).toBeCloseTo(240, 6);
    expect(estimateKcal(75, 0)).toBe(0);
    expect(estimateKcal(0, 3600)).toBe(0);
  });
});

describe('health weight no-loop rule (spec 07.5, T-113)', () => {
  test('import only strictly newer remote weights', () => {
    expect(shouldImportHealthWeight(null, { kg: 80, at: 2000 })).toBe(true);
    expect(shouldImportHealthWeight({ kg: 80, at: 2000 }, null)).toBe(false);
    expect(shouldImportHealthWeight({ kg: 80, at: 2000 }, { kg: 79, at: 3000 })).toBe(true);
    // A weight PRSET just wrote back (same timestamp) is never re-imported.
    expect(shouldImportHealthWeight({ kg: 80, at: 2000 }, { kg: 80, at: 2000 })).toBe(false);
    expect(shouldImportHealthWeight({ kg: 80, at: 2000 }, { kg: 81, at: 1000 })).toBe(false);
    expect(shouldImportHealthWeight({ kg: 80, at: 2000 }, { kg: 0, at: 3000 })).toBe(false);
  });
});
