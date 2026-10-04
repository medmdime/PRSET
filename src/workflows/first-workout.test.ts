// Journey 1 — the first workout: empty session, one exercise, three sets,
// finish. What must be true afterwards: one completed workout on disk with
// the three sets, personal records for a first-ever performance, totals that
// match, and no active workout left.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { advance, releaseClock, resetWorld, T0, world } from './harness';

const { getActiveWorkout, getWorkout, listWorkouts } = await import('@/db/repo/workouts');
const { listRecords } = await import('@/db/repo/records');
const { totals } = await import('@/db/repo/stats');

const BENCH = 'developpe-couche-barre';

beforeEach(resetWorld);
afterAll(releaseClock);

/** Types weight × reps in a set and validates it, like the keyboard then the ✓. */
async function logSet(setId: string, weightKg: number, reps: number): Promise<void> {
  await world.act().updateSet(setId, { weightKg, reps });
  await world.act().toggleSet(setId);
}

describe('first workout', () => {
  test('empty workout → bench press → three sets → finish saves everything', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);

    const block = world.workout()!.exercises[0]!;
    expect(block.exerciseId).toBe(BENCH);
    expect(block.sets).toHaveLength(1);

    await logSet(block.sets[0]!.id, 60, 10);
    advance({ minutes: 2 });
    await world.act().addSet(block.id);
    await logSet(world.workout()!.exercises[0]!.sets[1]!.id, 70, 8);
    advance({ minutes: 2 });
    await world.act().addSet(block.id);
    await logSet(world.workout()!.exercises[0]!.sets[2]!.id, 75, 6);
    advance({ minutes: 1 });

    const workoutId = world.workout()!.id;
    world.act().prepareSummary();
    const { workout: saved } = await world.act().finish();

    // The store is back to "no session".
    expect(world.workout()).toBeNull();
    expect(getActiveWorkout(world.db)).toBeNull();
    expect(world.timer().active).toBeNull();

    // The saved workout has the times of the session and the three sets.
    expect(saved.id).toBe(workoutId);
    expect(saved.startedAt).toBe(T0);
    expect(saved.endedAt).toBe(T0 + 5 * 60_000);
    const tree = getWorkout(world.db, workoutId)!;
    const sets = tree.exercises[0]!.sets;
    expect(sets.map((s) => [s.weightKg, s.reps, s.completed])).toEqual([
      [60, 10, true],
      [70, 8, true],
      [75, 6, true],
    ]);

    // It is the only workout in the history, and the totals follow.
    expect(listWorkouts(world.db).map((w) => w.id)).toEqual([workoutId]);
    const sum = totals(world.db);
    expect(sum.workouts).toBe(1);
    expect(sum.volumeKg).toBe(60 * 10 + 70 * 8 + 75 * 6);
    expect(sum.durationS).toBe(5 * 60);

    // A first performance sets records for the exercise.
    const records = listRecords(world.db, { exerciseId: BENCH });
    expect(records.length).toBeGreaterThan(0);
    const kinds = new Set(records.map((r) => r.kind));
    expect(kinds.has('max_weight')).toBe(true);
    expect(records.find((r) => r.kind === 'max_weight')!.value).toBe(75);
  });

  test('a rest timer starts on a validated set and is cleared by finish', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    const block = world.workout()!.exercises[0]!;
    await logSet(block.sets[0]!.id, 60, 10);
    await world.timer().onSetCompleted(block.id, 1);

    const active = world.timer().active!;
    expect(active.workoutExerciseId).toBe(block.id);
    expect(active.totalS).toBe(world.settings().restDefaultS);
    expect(active.endsAt).toBe(T0 + world.settings().restDefaultS * 1000);

    await world.act().finish();
    expect(world.timer().active).toBeNull();
  });

  test('abandoning leaves nothing in the history and no records', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    await logSet(world.workout()!.exercises[0]!.sets[0]!.id, 100, 5);

    await world.act().abandon();

    expect(world.workout()).toBeNull();
    expect(getActiveWorkout(world.db)).toBeNull();
    expect(listWorkouts(world.db)).toHaveLength(0);
    expect(listRecords(world.db, { exerciseId: BENCH })).toHaveLength(0);
    expect(totals(world.db).workouts).toBe(0);
  });

  test('a second workout cannot start while one is active', async () => {
    await world.act().startEmpty();
    expect(world.act().startEmpty()).rejects.toThrow();
    expect(listWorkouts(world.db, { includeActive: true } as never).length).toBeLessThanOrEqual(1);
  });
});
