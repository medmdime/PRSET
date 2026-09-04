import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import * as exercisesRepo from '@/db/repo/exercises';
import * as measurementsRepo from '@/db/repo/measurements';
import * as workoutsRepo from '@/db/repo/workouts';

import { computeDashboardData, formatSessionsAverage, groupPercents } from './dashboard-data';
import { moveInList, periodWeeksFor } from './cards';

function seed() {
  const db = createTestDb();
  const bench = exercisesRepo.createCustomExercise(db, {
    name: 'Bench',
    measureType: 'weight_reps',
    primaryMuscle: 'pectoraux',
    equipment: 'barre',
  });
  const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 10, 0).getTime();
  // 4 workouts in the last 4 weeks: 80×8 twice-ish each.
  const starts = [at(2026, 7, 20), at(2026, 7, 27), at(2026, 8, 3), at(2026, 8, 10)];
  for (const [i, s] of starts.entries()) {
    const w = workoutsRepo.startWorkout(db, { title: `W${i}`, startedAt: s });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, bench.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80 + i, reps: 8, completed: true } as never);
    workoutsRepo.addSet(db, we.id, { weightKg: 60, reps: 8, completed: true, setType: 'W' } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: s + 3_600_000 });
  }
  measurementsRepo.addMeasurement(db, { kind: 'weight', value: 80, measuredAt: at(2026, 7, 1) });
  measurementsRepo.addMeasurement(db, { kind: 'weight', value: 78.4, measuredAt: at(2026, 8, 1) });
  return { db, bench };
}

const NOW = new Date(2026, 7, 10, 12, 0).getTime();

describe('periodWeeksFor', () => {
  test('maps periods to bucket counts', () => {
    expect(periodWeeksFor('8S')).toBe(8);
    expect(periodWeeksFor('3M')).toBe(13);
    expect(periodWeeksFor('6M')).toBe(26);
    expect(periodWeeksFor('1A')).toBe(52);
    expect(periodWeeksFor('all')).toBeNull();
  });
});

describe('computeDashboardData', () => {
  test('8S window: 8 buckets, average = sum / weeks, split counts working sets', () => {
    const { db } = seed();
    const d = computeDashboardData(db, { period: '8S', weekStart: 'monday', now: NOW });
    expect(d.weeks).toHaveLength(8);
    const sum = d.weeks.reduce((s, w) => s + w.sessions, 0);
    expect(sum).toBe(4);
    expect(d.average).toBeCloseTo(0.5, 10);
    expect(d.split.total).toBe(4);
    expect(d.split.byMuscle['pectoraux']).toBe(4);
    expect(d.heatWeeks).toHaveLength(20);
    expect(d.weight).toHaveLength(2);
  });

  test('period changes every card without changing shape', () => {
    const { db } = seed();
    const a = computeDashboardData(db, { period: '8S', weekStart: 'monday', now: NOW });
    const b = computeDashboardData(db, { period: '3M', weekStart: 'monday', now: NOW });
    const all = computeDashboardData(db, { period: 'all', weekStart: 'monday', now: NOW });
    expect(b.weeks).toHaveLength(13);
    expect(all.since).not.toBeNull();
    expect(all.split.total).toBe(4);
    expect(a.records).toHaveLength(b.records.length);
  });

  test('heatWeeks carry real counts and volume for the tooltip label', () => {
    const { db } = seed();
    const d = computeDashboardData(db, { period: '8S', weekStart: 'monday', now: NOW });
    expect(d.heatWeeks).toHaveLength(20);
    expect(d.heatWeeks.reduce((s, w) => s + w.count, 0)).toBe(4);
    expect(d.heatWeeks.reduce((s, w) => s + w.volumeKg, 0)).toBeGreaterThan(0);
    for (const w of d.heatWeeks) {
      expect(typeof w.start).toBe('number');
      expect(w.label).toContain(String(w.count));
      expect(w.level).toBe(w.count <= 0 ? 0 : w.count === 1 ? 1 : w.count === 2 ? 2 : w.count === 3 ? 3 : 4);
    }
  });
});

describe('formatSessionsAverage', () => {
  test('one French decimal with a comma', () => {
    expect(formatSessionsAverage(3.4, 'fr')).toBe('3,4');
    expect(formatSessionsAverage(3.75, 'fr')).toBe('3,8');
    expect(formatSessionsAverage(3.4, 'en')).toBe('3.4');
  });
});

describe('groupPercents', () => {
  test('rounded slices sum to exactly 100', () => {
    const pcts = groupPercents({ dos: 26, jambes: 22, pectoraux: 18, bras: 12, epaules: 10, abdos: 8, autre: 4 });
    expect(pcts.reduce((s, p) => s + p.pct, 0)).toBe(100);
    expect(groupPercents({})).toEqual([]);
  });
});

describe('moveInList', () => {
  test('moves one step and clamps at the edges', () => {
    expect(moveInList(['sessions', 'volume', 'reps'], 'volume', 1)).toEqual(['sessions', 'reps', 'volume']);
    expect(moveInList(['sessions', 'volume', 'reps'], 'sessions', -1)).toEqual(['sessions', 'volume', 'reps']);
    expect(moveInList(['sessions', 'volume', 'reps'], 'reps', 1)).toEqual(['sessions', 'volume', 'reps']);
  });
});
