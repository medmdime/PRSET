// Strong parser tests on the 3-workout fixture (ticket T-071, criterion 1).
// Covers the `;` delimiter, lb → kg, W/D prefixes, Rest Timer skipping,
// Duration → endedAt, decimal commas and per-column unit overrides.

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { lbToKg } from '@/domain/calc';

import { detectSource } from './detect';
import { parseStrong } from './strong';

const csv = readFileSync(join(import.meta.dir, '__fixtures__', 'strong-3-workouts.csv'), 'utf8');

describe('parseStrong fixture', () => {
  const parsed = parseStrong(csv, 'kg', 'km');

  test('parses 3 workouts with titles, dates and durations', () => {
    expect(parsed.source).toBe('strong');
    expect(parsed.workouts.map((w) => w.title)).toEqual(['Push Day', 'Leg Day', 'Pull Day']);
    const [push, legs, pull] = parsed.workouts;
    expect(new Date(push!.startedAt).getHours()).toBe(18);
    // "1h 12m" after 18:32 → 19:44.
    expect(push!.endedAt).toBe(push!.startedAt + 72 * 60 * 1000);
    expect(legs!.endedAt).toBe(legs!.startedAt + 58 * 60 * 1000);
    expect(pull!.endedAt).toBe(pull!.startedAt + 65 * 60 * 1000);
  });

  test('set counts per workout: 6 / 6 / 7, Rest Timer skipped', () => {
    const counts = parsed.workouts.map((w) => w.exercises.reduce((n, e) => n + e.sets.length, 0));
    expect(counts).toEqual([6, 6, 7]);
    expect(parsed.warnings).toEqual(['strong: skipped 1 Rest Timer row(s)']);
  });

  test('W / D prefixes map to warm-up / drop set', () => {
    const bench = parsed.workouts[0]!.exercises[0]!.sets.map((s) => s.setType);
    expect(bench).toEqual(['W', 'N', 'N', 'D']);
  });

  test('lb weights convert to kg, including the decimal-comma row', () => {
    const bench = parsed.workouts[0]!.exercises[0]!.sets.map((s) => s.weightKg);
    expect(bench[0]).toBeCloseTo(lbToKg(135), 6);
    expect(bench[1]).toBeCloseTo(lbToKg(185), 6);
    const ohp = parsed.workouts[0]!.exercises[1]!.sets.map((s) => s.weightKg);
    expect(ohp[1]).toBeCloseTo(lbToKg(97.5), 6);
  });

  test('bodyweight zero → null, cardio distance unit → metres', () => {
    const pullUp = parsed.workouts[2]!.exercises[0]!.sets;
    expect(pullUp.map((s) => s.weightKg)).toEqual([null, null, null]);
    expect(pullUp.map((s) => s.reps)).toEqual([10, 8, 7]);
    const run = parsed.workouts[1]!.exercises[2]!.sets[0]!;
    expect(run.distanceM).toBe(2000);
    expect(run.durationS).toBe(600);
    const rows = parsed.workouts[2]!.exercises[2]!.sets.map((s) => s.weightKg);
    expect(rows).toEqual([52.5, 52.5]);
  });

  test('foreign names in order of appearance', () => {
    expect(parsed.foreignNames).toEqual([
      'Bench Press (Barbell)',
      'Overhead Press (Barbell)',
      'Front Squat',
      'Back Squat',
      'Running',
      'Pull-Up',
      'Lat Pulldown (Cable)',
      'Seated Cable Row',
    ]);
  });
});

describe('parseStrong units and robustness', () => {
  const mini = (unitCol: string) =>
    `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE,Weight Unit\n2026-08-10 18:32:00,Push,,Bench Press (Barbell),1,100,8,,,,,,${unitCol}`;

  test('Weight Unit column wins over the setting', () => {
    expect(parseStrong(mini('kg'), 'lb').workouts[0]!.exercises[0]!.sets[0]!.weightKg).toBe(100);
    expect(parseStrong(mini('lb'), 'kg').workouts[0]!.exercises[0]!.sets[0]!.weightKg).toBeCloseTo(lbToKg(100), 6);
  });

  test('setting applies when the column is absent', () => {
    const noCol = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps\n2026-08-10 18:32:00,Push,,Bench Press (Barbell),1,100,8`;
    expect(parseStrong(noCol, 'lb').workouts[0]!.exercises[0]!.sets[0]!.weightKg).toBeCloseTo(lbToKg(100), 6);
    expect(parseStrong(noCol, 'kg').workouts[0]!.exercises[0]!.sets[0]!.weightKg).toBe(100);
  });

  test('garbage input never throws', () => {
    const bad = parseStrong('nonsense,without;headers\n1,2,3\n', 'kg');
    expect(bad.workouts).toEqual([]);
  });

  test('detectSource identifies Strong headers', () => {
    expect(detectSource(['Date', 'Workout Name', 'Exercise Name', 'Set Order'])).toBe('strong');
  });
});
