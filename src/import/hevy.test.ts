// Hevy parser tests on the 3-workout fixture (ticket T-071, criterion 1).
// Pure: fixture → parseHevy → structural assertions.

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { detectSource } from './detect';
import { parseHevy } from './hevy';

const csv = readFileSync(join(import.meta.dir, '__fixtures__', 'hevy-3-workouts.csv'), 'utf8');

describe('parseHevy fixture', () => {
  const parsed = parseHevy(csv);

  test('parses 3 workouts with titles and dates', () => {
    expect(parsed.source).toBe('hevy');
    expect(parsed.warnings).toEqual([]);
    expect(parsed.workouts.map((w) => w.title)).toEqual(['Push Day', 'Pull Day', 'Leg Day']);
    const [push, pull, legs] = parsed.workouts;
    expect(new Date(push!.startedAt).getHours()).toBe(18);
    expect(push!.endedAt).toBeGreaterThan(push!.startedAt);
    expect(pull!.exercises).toHaveLength(4);
    expect(legs!.exercises).toHaveLength(3);
  });

  test('set counts per workout: 11 / 10 / 6', () => {
    const counts = parsed.workouts.map((w) => w.exercises.reduce((n, e) => n + e.sets.length, 0));
    expect(counts).toEqual([11, 10, 6]);
  });

  test('set types cover W / N / F / D', () => {
    const bench = parsed.workouts[0]!.exercises[0]!.sets.map((s) => s.setType);
    expect(bench).toEqual(['W', 'N', 'N', 'F']);
    expect(parsed.workouts[0]!.exercises[1]!.sets.map((s) => s.setType)).toEqual(['N', 'N', 'D']);
  });

  test('superset groups are kept on the paired exercises only', () => {
    const groups = parsed.workouts[1]!.exercises.map((e) => e.supersetGroup);
    expect(groups).toEqual([null, null, 1, 1]);
  });

  test('bodyweight, cardio, decimal comma, notes and RPE', () => {
    const pullUp = parsed.workouts[1]!.exercises[0]!.sets;
    expect(pullUp.map((s) => s.weightKg)).toEqual([null, null, null]);
    expect(pullUp.map((s) => s.reps)).toEqual([10, 8, 7]);
    const run = parsed.workouts[2]!.exercises[2]!.sets[0]!;
    expect(run.distanceM).toBe(2000);
    expect(run.durationS).toBe(600);
    const rdl = parsed.workouts[2]!.exercises[1]!.sets;
    expect(rdl.map((s) => s.weightKg)).toEqual([60, 62.5]);
    expect(parsed.workouts[0]!.exercises[0]!.note).toBe('Bar touch chest');
    expect(parsed.workouts[0]!.exercises[0]!.sets[3]!.rpe).toBe(10);
    expect(parsed.workouts[0]!.description).toBe('First imported session');
  });

  test('foreign names in order of appearance', () => {
    expect(parsed.foreignNames).toEqual([
      'Bench Press (Barbell)',
      'Incline Dumbbell Bench Press',
      'Cable Woodchopper',
      'Sandbag Carry',
      'Pull-Up',
      'Seated Cable Row',
      'Bicep Curl (Dumbbell)',
      'Triceps Pushdown (Cable)',
      'Back Squat',
      'Romanian Deadlift',
      'Running (Treadmill)',
    ]);
  });
});

describe('parseHevy robustness', () => {
  test('garbage input never throws: no workouts, warnings explain', () => {
    const bad = parseHevy('this is not,a hevy export\njust,noise\n');
    expect(bad.workouts).toEqual([]);
    expect(bad.warnings.length).toBeGreaterThan(0);
  });

  test('empty input never throws', () => {
    const empty = parseHevy('');
    expect(empty.workouts).toEqual([]);
  });

  test('detectSource identifies Hevy headers and rejects unknown layouts', () => {
    expect(detectSource(['title', 'start_time', 'exercise_title', 'set_type'])).toBe('hevy');
    expect(detectSource([' Title ', 'START_TIME', 'Exercise_Title'])).toBe('hevy');
    expect(detectSource(['Date', 'Exercise Name', 'Reps'])).toBe('strong');
    expect(detectSource(['foo', 'bar'])).toBeNull();
  });
});
