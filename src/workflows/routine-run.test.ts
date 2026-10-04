// Journey 2 — a routine: create "Push" with targets, start it, lift heavier
// than planned, finish, then accept or refuse the proposal to update the
// routine with today's loads.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { advance, releaseClock, resetWorld, world } from './harness';

const { applyWorkoutToRoutine, createRoutine, getRoutine, routineTargetsDiff, setRoutineExercises } = await import('@/db/repo/routines');
const { getWorkout } = await import('@/db/repo/workouts');

const BENCH = 'developpe-couche-barre';
const DIPS = 'dips';

beforeEach(resetWorld);
afterAll(releaseClock);

/** A "Push" routine: bench 3 × 8 at 60 kg (rest 150 s), dips 2 × 8–12. */
function createPush(): string {
  const routine = createRoutine(world.db, { title: 'Push' });
  setRoutineExercises(world.db, routine.id, [
    {
      exerciseId: BENCH,
      position: 0,
      restSeconds: 150,
      sets: [0, 1, 2].map((position) => ({ position, setType: 'N' as const, targetRepsMin: 8, targetRepsMax: 8, targetWeightKg: 60 })),
    },
    {
      exerciseId: DIPS,
      position: 1,
      sets: [0, 1].map((position) => ({ position, setType: 'N' as const, targetRepsMin: 8, targetRepsMax: 12 })),
    },
  ]);
  return routine.id;
}

describe('routine run', () => {
  test('starting a routine lays out its exercises, sets and targets', async () => {
    const routineId = createPush();
    const tree = await world.act().startFromRoutine(routineId);

    expect(tree.title).toBe('Push');
    expect(tree.routineId).toBe(routineId);
    expect(tree.exercises.map((e) => [e.exerciseId, e.sets.length])).toEqual([
      [BENCH, 3],
      [DIPS, 2],
    ]);
    // Nothing is filled in or validated yet: targets are placeholders, not values.
    expect(tree.exercises.flatMap((e) => e.sets).every((s) => !s.completed && s.weightKg == null && s.reps == null)).toBe(true);

    const targets = world.act().targets;
    const bench = tree.exercises[0]!;
    expect(targets[bench.id]!.map((t) => [t.weightKg, t.repsMin, t.repsMax])).toEqual([
      [60, 8, 8],
      [60, 8, 8],
      [60, 8, 8],
    ]);
    const dips = tree.exercises[1]!;
    expect(targets[dips.id]!.map((t) => [t.repsMin, t.repsMax])).toEqual([
      [8, 12],
      [8, 12],
    ]);
  });

  test('the routine rest time drives the timer of its exercise', async () => {
    await world.act().startFromRoutine(createPush());
    const bench = world.workout()!.exercises[0]!;
    await world.act().toggleSet(bench.sets[0]!.id, { weightKg: 60, reps: 8 });
    await world.timer().onSetCompleted(bench.id, 1);
    expect(world.timer().active!.totalS).toBe(150);
  });

  test('lifting heavier proposes a diff; accepting updates the routine', async () => {
    const routineId = createPush();
    await world.act().startFromRoutine(routineId);
    const bench = world.workout()!.exercises[0]!;
    for (const set of bench.sets) {
      await world.act().toggleSet(set.id, { weightKg: 62.5, reps: 8 });
      advance({ minutes: 3 });
    }
    const workoutId = world.workout()!.id;
    await world.act().finish({ dropUncompleted: true });

    const diff = routineTargetsDiff(world.db, routineId, workoutId);
    expect(diff.map((d) => [d.exerciseId, d.setIndex, d.from.weightKg, d.to.weightKg])).toEqual([
      [BENCH, 0, 60, 62.5],
      [BENCH, 1, 60, 62.5],
      [BENCH, 2, 60, 62.5],
    ]);

    applyWorkoutToRoutine(world.db, routineId, workoutId);

    const routine = getRoutine(world.db, routineId)!;
    expect(routine.exercises[0]!.sets.map((s) => s.targetWeightKg)).toEqual([62.5, 62.5, 62.5]);
    // Dips were not done: their targets are untouched, and the routine still has them.
    expect(routine.exercises[1]!.sets.map((s) => [s.targetRepsMin, s.targetRepsMax])).toEqual([
      [8, 12],
      [8, 12],
    ]);
    expect(routineTargetsDiff(world.db, routineId, workoutId)).toEqual([]);
  });

  test('refusing the proposal leaves the routine as it was', async () => {
    const routineId = createPush();
    await world.act().startFromRoutine(routineId);
    const bench = world.workout()!.exercises[0]!;
    await world.act().toggleSet(bench.sets[0]!.id, { weightKg: 65, reps: 8 });
    const workoutId = world.workout()!.id;
    await world.act().finish({ dropUncompleted: true });

    expect(routineTargetsDiff(world.db, routineId, workoutId)).toHaveLength(1);
    // The user closes the sheet: nothing is applied.
    expect(getRoutine(world.db, routineId)!.exercises[0]!.sets.map((s) => s.targetWeightKg)).toEqual([60, 60, 60]);
  });

  test('doing exactly the plan proposes nothing', async () => {
    const routineId = createPush();
    await world.act().startFromRoutine(routineId);
    const bench = world.workout()!.exercises[0]!;
    for (const set of bench.sets) await world.act().toggleSet(set.id, { weightKg: 60, reps: 8 });
    const workoutId = world.workout()!.id;
    await world.act().finish({ dropUncompleted: true });
    expect(routineTargetsDiff(world.db, routineId, workoutId)).toEqual([]);
  });

  test('"remove them" at finish keeps only what was validated', async () => {
    const routineId = createPush();
    await world.act().startFromRoutine(routineId);
    const bench = world.workout()!.exercises[0]!;
    await world.act().toggleSet(bench.sets[0]!.id, { weightKg: 60, reps: 8 });
    const workoutId = world.workout()!.id;
    await world.act().finish({ dropUncompleted: true });

    const saved = getWorkout(world.db, workoutId)!;
    expect(saved.exercises.flatMap((e) => e.sets).map((s) => [s.weightKg, s.reps, s.completed])).toEqual([[60, 8, true]]);
  });

  test('"validate all" at finish gives each unvalidated set its placeholder values', async () => {
    const routineId = createPush();
    await world.act().startFromRoutine(routineId);
    const bench = world.workout()!.exercises[0]!;
    // Typed but not validated: the typed values are kept as they are.
    await world.act().updateSet(bench.sets[0]!.id, { weightKg: 62.5, reps: 8 });
    await world.act().updateSet(bench.sets[1]!.id, { weightKg: 62.5, reps: 7 });
    // Third bench set and both dips sets are untouched: they show their targets.
    const workoutId = world.workout()!.id;
    await world.act().finish({ completeAll: true });

    const saved = getWorkout(world.db, workoutId)!;
    expect(saved.exercises[0]!.sets.map((s) => [s.weightKg, s.reps, s.completed])).toEqual([
      [62.5, 8, true],
      [62.5, 7, true],
      [60, 8, true],
    ]);
    // Dips have a rep range and no load: the low end of the range is what the row showed.
    expect(saved.exercises[1]!.sets.map((s) => [s.weightKg, s.reps, s.completed])).toEqual([
      [null, 8, true],
      [null, 8, true],
    ]);
  });

  test('"validate all" never saves a blank set as completed', async () => {
    // An empty workout has no target and, the first time, no previous performance.
    await world.act().startEmpty();
    await world.act().addExercises([BENCH, 'squat-barre']);
    // Bench: typed, not validated. Squat: its first row is never touched.
    await world.act().updateSet(world.workout()!.exercises[0]!.sets[0]!.id, { weightKg: 50, reps: 10 });
    const workoutId = world.workout()!.id;
    await world.act().finish({ completeAll: true });

    const saved = getWorkout(world.db, workoutId)!;
    expect(saved.exercises[0]!.sets.map((s) => [s.weightKg, s.reps, s.completed])).toEqual([[50, 10, true]]);
    expect(saved.exercises[1]!.sets).toHaveLength(0);
    expect(saved.setCount).toBe(1);
  });

  test('"validate all" uses the previous performance when there is no target', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    await world.act().toggleSet(world.workout()!.exercises[0]!.sets[0]!.id, { weightKg: 55, reps: 9 });
    await world.act().finish();

    advance({ days: 3 });
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    const workoutId = world.workout()!.id;
    await world.act().finish({ completeAll: true });
    expect(getWorkout(world.db, workoutId)!.exercises[0]!.sets.map((s) => [s.weightKg, s.reps])).toEqual([[55, 9]]);

    // With "previous as placeholder" off, the row shows nothing, so nothing is saved.
    advance({ days: 3 });
    world.setSettings({ previousAsPlaceholder: false });
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    const thirdId = world.workout()!.id;
    await world.act().finish({ completeAll: true });
    expect(getWorkout(world.db, thirdId)!.exercises[0]!.sets).toHaveLength(0);
  });
});
