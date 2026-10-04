// Journey 4 — the app is killed in the middle of a workout. Everything the
// user typed must be there when it comes back: same sets, same targets, same
// start time (so the chrono carries on), same mode.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { advance, releaseClock, resetWorld, T0, world } from './harness';

const { useActiveWorkout, flushPendingSetWrites } = await import('@/store/active-workout');
const { createRoutine, setRoutineExercises } = await import('@/db/repo/routines');
const { getWorkout, listWorkouts } = await import('@/db/repo/workouts');

const BENCH = 'developpe-couche-barre';

beforeEach(resetWorld);
afterAll(releaseClock);

/**
 * What a process kill leaves behind: SQLite and the key-value store keep
 * their content, the in-memory store starts empty. Writes still waiting in
 * the debounce queue are flushed when the app goes to the background, which
 * is the last thing that happens before the system can kill it.
 */
async function killAndRelaunch(): Promise<void> {
  await flushPendingSetWrites();
  useActiveWorkout.setState({
    workout: null,
    hydrated: false,
    mode: 'live',
    editWorkoutId: null,
    targets: {},
    restOverrides: {},
    summaryDraft: null,
    finishOptions: null,
  });
  await world.act().hydrate();
}

describe('restore after kill', () => {
  test('a fresh install hydrates to "no workout"', async () => {
    await world.act().hydrate();
    expect(world.workout()).toBeNull();
    expect(world.act().hydrated).toBe(true);
  });

  test('an active workout comes back with its sets, validated or only typed', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    const block = world.workout()!.exercises[0]!;
    await world.act().toggleSet(block.sets[0]!.id, { weightKg: 60, reps: 10 });
    await world.act().addSet(block.id);
    // Typed, not validated, still in the debounce queue when the app leaves.
    await world.act().updateSet(world.workout()!.exercises[0]!.sets[1]!.id, { weightKg: 65, reps: 8 });
    const before = world.workout()!;

    advance({ minutes: 12 });
    await killAndRelaunch();

    const after = world.workout()!;
    expect(after.id).toBe(before.id);
    expect(after.startedAt).toBe(T0);
    expect(after.exercises[0]!.sets.map((s) => [s.weightKg, s.reps, s.completed])).toEqual([
      [60, 10, true],
      [65, 8, false],
    ]);
    expect(world.act().mode).toBe('live');
  });

  test('routine targets and rest times come back too', async () => {
    const routine = createRoutine(world.db, { title: 'Push' });
    setRoutineExercises(world.db, routine.id, [
      { exerciseId: BENCH, position: 0, restSeconds: 150, sets: [{ position: 0, setType: 'N', targetRepsMin: 8, targetRepsMax: 8, targetWeightKg: 60 }] },
    ]);
    await world.act().startFromRoutine(routine.id);
    const targets = world.act().targets;
    const rest = world.act().restOverrides;

    await killAndRelaunch();

    expect(world.act().targets).toEqual(targets);
    expect(world.act().restOverrides).toEqual(rest);
    expect(world.workout()!.routineId).toBe(routine.id);
  });

  test('a past workout being logged stays in past mode', async () => {
    const yesterday = T0 - 24 * 3600_000;
    await world.act().startPast({ title: 'Hier', startedAt: yesterday });
    await world.act().addExercises([BENCH]);

    await killAndRelaunch();

    expect(world.act().mode).toBe('past');
    expect(world.workout()!.startedAt).toBe(yesterday);
  });

  test('finishing after the restore saves one workout, with the original start time', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    await world.act().toggleSet(world.workout()!.exercises[0]!.sets[0]!.id, { weightKg: 60, reps: 10 });
    const id = world.workout()!.id;

    advance({ minutes: 40 });
    await killAndRelaunch();
    advance({ minutes: 5 });
    await world.act().finish();

    expect(listWorkouts(world.db).map((w) => w.id)).toEqual([id]);
    const saved = getWorkout(world.db, id)!;
    expect(saved.startedAt).toBe(T0);
    expect(saved.endedAt).toBe(T0 + 45 * 60_000);
  });

  test('a restore never brings back an abandoned workout', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    await world.act().abandon();

    await killAndRelaunch();

    expect(world.workout()).toBeNull();
  });
});

describe('typed values are never lost by another action', () => {
  // Keystrokes are written to SQLite after a short debounce. Any action that
  // reloads the workout from SQLite in between must not show stale values.
  async function typeThen(action: (blockId: string) => Promise<void>): Promise<(number | null)[]> {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    const block = world.workout()!.exercises[0]!;
    await world.act().updateSet(block.sets[0]!.id, { weightKg: 72.5, reps: 6 });
    await action(block.id);
    const first = world.workout()!.exercises.find((e) => e.id === block.id)!.sets[0]!;
    return [first.weightKg, first.reps];
  }

  test('adding a set keeps them and the new set copies them', async () => {
    expect(await typeThen((blockId) => world.act().addSet(blockId))).toEqual([72.5, 6]);
    const sets = world.workout()!.exercises[0]!.sets;
    expect([sets[1]!.weightKg, sets[1]!.reps]).toEqual([72.5, 6]);
  });

  test('adding an exercise keeps them', async () => {
    expect(await typeThen(() => world.act().addExercises(['squat-barre']))).toEqual([72.5, 6]);
  });

  test('renaming the workout keeps them', async () => {
    expect(await typeThen(() => world.act().setTitle('Lundi'))).toEqual([72.5, 6]);
  });

  test('writing a note keeps them', async () => {
    expect(await typeThen((blockId) => world.act().setExerciseNote(blockId, 'prise large'))).toEqual([72.5, 6]);
  });
});
