// Journey 6 — the edges of logging sets: types, delete and undo, the cap on
// the number of sets, and what counts for volume and records.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { advance, releaseClock, resetWorld, world } from './harness';

const { SetLimitError } = await import('@/store/active-workout');
const { getWorkout } = await import('@/db/repo/workouts');
const { getBests, listRecords } = await import('@/db/repo/records');
const { shouldPromptStaleWorkout } = await import('@/domain/stale-workout');

const BENCH = 'developpe-couche-barre';
const PLANK = 'gainage';
const RUN = 'course-tapis';

beforeEach(resetWorld);
afterAll(releaseClock);

async function start(exerciseId = BENCH) {
  await world.act().startEmpty();
  await world.act().addExercises([exerciseId]);
  return world.workout()!.exercises[0]!;
}

const block = () => world.workout()!.exercises[0]!;

describe('set types', () => {
  test('a warm-up set is saved but counts for neither volume nor records', async () => {
    const b = await start();
    await world.act().updateSet(b.sets[0]!.id, { setType: 'W' });
    await world.act().toggleSet(b.sets[0]!.id, { weightKg: 100, reps: 5 });
    await world.act().addSet(b.id);
    // A set added after a warm-up is a normal set, not another warm-up.
    expect(block().sets[1]!.setType).toBe('N');
    await world.act().toggleSet(block().sets[1]!.id, { weightKg: 60, reps: 10 });
    const id = world.workout()!.id;
    const { workout } = await world.act().finish();

    expect(workout.volumeKg).toBe(600);
    expect(workout.setCount).toBe(1);
    expect(getBests(world.db, BENCH).maxWeightKg).toBe(60);
    expect(getWorkout(world.db, id)!.exercises[0]!.sets.map((s) => s.setType)).toEqual(['W', 'N']);
  });

  test('failure and drop sets count like normal sets', async () => {
    const b = await start();
    await world.act().updateSet(b.sets[0]!.id, { setType: 'F' });
    await world.act().toggleSet(b.sets[0]!.id, { weightKg: 80, reps: 6 });
    await world.act().addSet(b.id);
    await world.act().updateSet(block().sets[1]!.id, { setType: 'D' });
    await world.act().toggleSet(block().sets[1]!.id, { weightKg: 60, reps: 8 });
    const { workout } = await world.act().finish();

    expect(workout.setCount).toBe(2);
    expect(workout.volumeKg).toBe(80 * 6 + 60 * 8);
  });

  test('a timed exercise is logged with a duration, a cardio one with a distance', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([PLANK, RUN]);
    const [plank, run] = world.workout()!.exercises;
    await world.act().toggleSet(plank!.sets[0]!.id, { durationS: 90 });
    await world.act().toggleSet(run!.sets[0]!.id, { distanceM: 5000, durationS: 1500 });
    const id = world.workout()!.id;
    const { workout } = await world.act().finish();

    const saved = getWorkout(world.db, id)!;
    expect(saved.exercises[0]!.sets[0]!.durationS).toBe(90);
    expect([saved.exercises[1]!.sets[0]!.distanceM, saved.exercises[1]!.sets[0]!.durationS]).toEqual([5000, 1500]);
    // Neither lifts a load.
    expect(workout.volumeKg).toBe(0);
  });
});

describe('validate and un-validate', () => {
  test('un-validating removes the set from the records at finish', async () => {
    const b = await start();
    await world.act().toggleSet(b.sets[0]!.id, { weightKg: 120, reps: 1 });
    await world.act().addSet(b.id);
    await world.act().updateSet(block().sets[1]!.id, { weightKg: 60, reps: 10 });
    await world.act().toggleSet(block().sets[1]!.id);
    expect(await world.act().toggleSet(b.sets[0]!.id)).toBe('uncompleted');
    await world.act().finish({ dropUncompleted: true });

    expect(getBests(world.db, BENCH).maxWeightKg).toBe(60);
  });

  test('validating an empty row with given values writes them', async () => {
    const b = await start();
    expect(await world.act().toggleSet(b.sets[0]!.id, { weightKg: 42.5, reps: 12 })).toBe('completed');
    const set = block().sets[0]!;
    expect([set.weightKg, set.reps, set.completed]).toEqual([42.5, 12, true]);
    expect(set.completedAt).not.toBeNull();
  });
});

describe('delete and undo a set', () => {
  test('a deleted set disappears; undo brings it back with its values and position', async () => {
    const b = await start();
    await world.act().toggleSet(b.sets[0]!.id, { weightKg: 60, reps: 10 });
    await world.act().addSet(b.id);
    await world.act().toggleSet(block().sets[1]!.id, { weightKg: 70, reps: 8 });
    await world.act().addSet(b.id);
    await world.act().toggleSet(block().sets[2]!.id, { weightKg: 75, reps: 6 });
    const middle = block().sets[1]!.id;

    await world.act().deleteSet(middle);
    expect(block().sets.map((s) => s.weightKg)).toEqual([60, 75]);

    await world.act().restoreSet(middle);
    expect(block().sets.map((s) => [s.weightKg, s.reps, s.completed])).toEqual([
      [60, 10, true],
      [70, 8, true],
      [75, 6, true],
    ]);
  });

  test('a deleted set is not saved with the workout', async () => {
    const b = await start();
    await world.act().toggleSet(b.sets[0]!.id, { weightKg: 60, reps: 10 });
    await world.act().addSet(b.id);
    await world.act().toggleSet(block().sets[1]!.id, { weightKg: 200, reps: 1 });
    await world.act().deleteSet(block().sets[1]!.id);
    const id = world.workout()!.id;
    await world.act().finish();

    expect(getWorkout(world.db, id)!.exercises[0]!.sets.map((s) => s.weightKg)).toEqual([60]);
    expect(listRecords(world.db, { exerciseId: BENCH }).some((r) => r.value === 200)).toBe(false);
  });

  test('removing an exercise can be undone once', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH, 'squat-barre']);
    const squat = world.workout()!.exercises[1]!;
    await world.act().toggleSet(squat.sets[0]!.id, { weightKg: 100, reps: 5 });

    await world.act().removeExercise(squat.id);
    expect(world.workout()!.exercises.map((e) => e.exerciseId)).toEqual([BENCH]);

    expect(await world.act().restoreLastRemovedExercise()).toBe(true);
    const back = world.workout()!.exercises[1]!;
    expect(back.exerciseId).toBe('squat-barre');
    expect([back.sets[0]!.weightKg, back.sets[0]!.completed]).toEqual([100, true]);
    expect(await world.act().restoreLastRemovedExercise()).toBe(false);
  });
});

describe('limits', () => {
  test('the 151st set is refused and nothing is added', async () => {
    const b = await start();
    for (let i = 1; i < 150; i++) await world.act().addSet(b.id);
    expect(block().sets).toHaveLength(150);

    expect(world.act().addSet(b.id)).rejects.toBeInstanceOf(SetLimitError);
    expect(block().sets).toHaveLength(150);
  });

  test('a workout left open more than eight hours is asked about, once', async () => {
    await start();
    const startedAt = world.workout()!.startedAt;
    const ask = (dismissedAt: number | null) => shouldPromptStaleWorkout({ startedAt, now: Date.now(), mode: world.act().mode, dismissedAt });

    advance({ hours: 7 });
    expect(ask(world.ui().staleDismissedAt)).toBe(false);
    advance({ hours: 2 });
    expect(ask(world.ui().staleDismissedAt)).toBe(true);

    world.ui().dismissStale();
    advance({ hours: 3 });
    expect(ask(world.ui().staleDismissedAt)).toBe(false);
  });
});
