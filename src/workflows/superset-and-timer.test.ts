// Journey 3 — supersets and the rest timer: which duration wins, what ±15 s
// and "skip" do, and when the timer starts inside a superset.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { advance, releaseClock, resetWorld, T0, world } from './harness';

const { setExercisePrefs } = await import('@/db/repo/exercises');
const { getActiveWorkout } = await import('@/db/repo/workouts');
const { createRoutine, setRoutineExercises } = await import('@/db/repo/routines');

const BENCH = 'developpe-couche-barre';
const SQUAT = 'squat-barre';
const DIPS = 'dips';

beforeEach(resetWorld);
afterAll(releaseClock);

async function startWith(...exerciseIds: string[]) {
  await world.act().startEmpty();
  await world.act().addExercises(exerciseIds);
  return world.workout()!.exercises;
}

async function validateFirstSet(blockIndex: number): Promise<void> {
  const block = world.workout()!.exercises[blockIndex]!;
  await world.act().toggleSet(block.sets[0]!.id, { weightKg: 50, reps: 10 });
  await world.timer().onSetCompleted(block.id, 1);
}

describe('rest timer duration', () => {
  test('falls back to the default from the settings', async () => {
    await startWith(BENCH);
    await validateFirstSet(0);
    expect(world.timer().active!.totalS).toBe(world.settings().restDefaultS);
  });

  test('an exercise preference beats the default', async () => {
    setExercisePrefs(world.db, BENCH, { restSeconds: 180 });
    await startWith(BENCH);
    await validateFirstSet(0);
    expect(world.timer().active!.totalS).toBe(180);
  });

  test('the rest set on the routine exercise beats the exercise preference', async () => {
    setExercisePrefs(world.db, BENCH, { restSeconds: 180 });
    const routine = createRoutine(world.db, { title: 'Push' });
    setRoutineExercises(world.db, routine.id, [
      { exerciseId: BENCH, position: 0, restSeconds: 90, sets: [{ position: 0, setType: 'N', targetRepsMin: 8, targetRepsMax: 8 }] },
    ]);
    await world.act().startFromRoutine(routine.id);
    await validateFirstSet(0);
    expect(world.timer().active!.totalS).toBe(90);
  });

  test('auto-start off: validating a set starts nothing', async () => {
    world.setSettings({ restAutoStart: false });
    await startWith(BENCH);
    await validateFirstSet(0);
    expect(world.timer().active).toBeNull();
  });
});

describe('rest timer controls', () => {
  test('+15 s and −15 s move the end, never below 15 s remaining', async () => {
    world.setSettings({ restDefaultS: 60 });
    await startWith(BENCH);
    await validateFirstSet(0);
    expect(world.timer().active!.endsAt).toBe(T0 + 60_000);

    advance({ seconds: 20 });
    await world.timer().adjust(15);
    expect(world.timer().active!.endsAt).toBe(T0 + 75_000);
    expect(world.timer().active!.totalS).toBe(75);

    await world.timer().adjust(-15);
    await world.timer().adjust(-15);
    await world.timer().adjust(-15);
    // 55 s were left, three steps back would be 10 s: the floor is 15 s from now.
    expect(world.timer().active!.endsAt).toBe(T0 + 20_000 + 15_000);
  });

  test('skip clears the timer; a timer that ended while the app was closed is cleared on hydrate', async () => {
    world.setSettings({ restDefaultS: 60 });
    await startWith(BENCH);
    await validateFirstSet(0);
    await world.timer().skip();
    expect(world.timer().active).toBeNull();

    await world.act().addSet(world.workout()!.exercises[0]!.id);
    const second = world.workout()!.exercises[0]!.sets[1]!;
    await world.act().toggleSet(second.id, { weightKg: 50, reps: 9 });
    await world.timer().onSetCompleted(world.workout()!.exercises[0]!.id, 2);
    expect(world.timer().active).not.toBeNull();

    advance({ minutes: 5 });
    world.timer().hydrate();
    expect(world.timer().active).toBeNull();
  });

  test('a running timer survives a restart with the same end time', async () => {
    world.setSettings({ restDefaultS: 120 });
    await startWith(BENCH);
    await validateFirstSet(0);
    const before = world.timer().active!;

    advance({ seconds: 30 });
    world.timer().hydrate();
    expect(world.timer().active).toEqual(before);
  });
});

describe('supersets', () => {
  test('linking two exercises gives them one group, saved; breaking it removes the group', async () => {
    const [bench, squat, dips] = await startWith(BENCH, SQUAT, DIPS);
    await world.act().createSuperset([bench!.id, squat!.id]);

    const linked = world.workout()!.exercises;
    expect(linked[0]!.supersetGroup).not.toBeNull();
    expect(linked[1]!.supersetGroup).toBe(linked[0]!.supersetGroup);
    expect(linked[2]!.supersetGroup).toBeNull();
    expect(getActiveWorkout(world.db)!.exercises.map((e) => e.supersetGroup)).toEqual(linked.map((e) => e.supersetGroup));

    await world.act().breakSuperset(linked[0]!.supersetGroup!);
    expect(world.workout()!.exercises.map((e) => e.supersetGroup)).toEqual([null, null, null]);
    void dips;
  });

  test('a superset needs at least two exercises', async () => {
    const [bench] = await startWith(BENCH, SQUAT);
    await world.act().createSuperset([bench!.id]);
    expect(world.workout()!.exercises.map((e) => e.supersetGroup)).toEqual([null, null]);
  });

  test('the timer waits for the last exercise of the superset and takes the longest rest', async () => {
    setExercisePrefs(world.db, BENCH, { restSeconds: 60 });
    setExercisePrefs(world.db, SQUAT, { restSeconds: 150 });
    const [bench, squat] = await startWith(BENCH, SQUAT);
    await world.act().createSuperset([bench!.id, squat!.id]);

    await validateFirstSet(0);
    expect(world.timer().active).toBeNull();

    await validateFirstSet(1);
    expect(world.timer().active!.totalS).toBe(150);
  });

  test('with "rest after the last only" off, every member starts its own timer', async () => {
    world.setSettings({ supersetRestAfterLastOnly: false });
    setExercisePrefs(world.db, BENCH, { restSeconds: 60 });
    const [bench, squat] = await startWith(BENCH, SQUAT);
    await world.act().createSuperset([bench!.id, squat!.id]);

    await validateFirstSet(0);
    expect(world.timer().active!.totalS).toBe(60);
  });

  test('two supersets in one workout get different groups', async () => {
    const [a, b, c] = await startWith(BENCH, SQUAT, DIPS);
    await world.act().addExercises(['gainage']);
    const d = world.workout()!.exercises[3]!;
    await world.act().createSuperset([a!.id, b!.id]);
    await world.act().createSuperset([c!.id, d.id]);
    const groups = world.workout()!.exercises.map((e) => e.supersetGroup);
    expect(groups[0]).toBe(groups[1]);
    expect(groups[2]).toBe(groups[3]);
    expect(groups[0]).not.toBe(groups[2]);
  });
});
