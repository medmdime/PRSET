// Journey 5 — a saved workout: edit it, cancel an edit, delete it and undo,
// save it as a routine, do it again. Records must follow every change.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { advance, releaseClock, resetWorld, world } from './harness';

const { deleteWorkout, getWorkout, listWorkouts, restoreWorkout } = await import('@/db/repo/workouts');
const { getBests, listRecords } = await import('@/db/repo/records');
const { getRoutine, routineFromWorkout } = await import('@/db/repo/routines');
const { totals } = await import('@/db/repo/stats');

const BENCH = 'developpe-couche-barre';
const SQUAT = 'squat-barre';

beforeEach(resetWorld);
afterAll(releaseClock);

/** Saves a workout: one exercise per entry, every set validated. */
async function saveWorkout(plan: Record<string, [number, number][]>): Promise<string> {
  await world.act().startEmpty();
  await world.act().addExercises(Object.keys(plan));
  for (const [index, sets] of Object.values(plan).entries()) {
    for (const [n, [weightKg, reps]] of sets.entries()) {
      const block = world.workout()!.exercises[index]!;
      if (n > 0) await world.act().addSet(block.id);
      await world.act().toggleSet(world.workout()!.exercises[index]!.sets[n]!.id, { weightKg, reps });
    }
  }
  const id = world.workout()!.id;
  advance({ minutes: 45 });
  await world.act().finish();
  return id;
}

const maxWeight = (exerciseId: string) => getBests(world.db, exerciseId).maxWeightKg;

describe('edit a past workout', () => {
  test('changing a set and saving rewrites the workout and its records', async () => {
    const id = await saveWorkout({ [BENCH]: [[60, 10], [80, 5]] });
    expect(maxWeight(BENCH)).toBe(80);

    const draft = await world.act().loadForEdit(id);
    expect(world.act().mode).toBe('edit');
    await world.act().updateSet(draft.exercises[0]!.sets[1]!.id, { weightKg: 70 });
    // Nothing is written while editing.
    expect(getWorkout(world.db, id)!.exercises[0]!.sets[1]!.weightKg).toBe(80);

    await world.act().saveEdit();

    expect(world.workout()).toBeNull();
    expect(world.act().mode).toBe('live');
    const saved = getWorkout(world.db, id)!;
    expect(saved.exercises[0]!.sets.map((s) => [s.weightKg, s.reps])).toEqual([[60, 10], [70, 5]]);
    expect(saved.volumeKg).toBe(60 * 10 + 70 * 5);
    expect(maxWeight(BENCH)).toBe(70);
  });

  test('cancelling an edit leaves the workout untouched', async () => {
    const id = await saveWorkout({ [BENCH]: [[60, 10]] });
    const before = getWorkout(world.db, id)!;

    const draft = await world.act().loadForEdit(id);
    await world.act().updateSet(draft.exercises[0]!.sets[0]!.id, { weightKg: 200, reps: 1 });
    await world.act().deleteSet(draft.exercises[0]!.sets[0]!.id);
    world.act().cancelEdit();

    expect(world.workout()).toBeNull();
    const after = getWorkout(world.db, id)!;
    expect(after.exercises[0]!.sets.map((s) => [s.weightKg, s.reps])).toEqual([[60, 10]]);
    expect(after.updatedAt).toBe(before.updatedAt);
    expect(maxWeight(BENCH)).toBe(60);
  });

  test('removing an exercise in an edit removes its records', async () => {
    const id = await saveWorkout({ [BENCH]: [[60, 10]], [SQUAT]: [[100, 5]] });
    expect(listRecords(world.db, { exerciseId: SQUAT }).length).toBeGreaterThan(0);

    const draft = await world.act().loadForEdit(id);
    await world.act().removeExercise(draft.exercises[1]!.id);
    await world.act().saveEdit();

    expect(getWorkout(world.db, id)!.exercises.map((e) => e.exerciseId)).toEqual([BENCH]);
    expect(listRecords(world.db, { exerciseId: SQUAT })).toHaveLength(0);
  });

  test('an edit cannot start while a workout is in progress', async () => {
    const id = await saveWorkout({ [BENCH]: [[60, 10]] });
    await world.act().startEmpty();
    expect(world.act().loadForEdit(id)).rejects.toThrow();
  });
});

describe('delete and undo', () => {
  test('deleting gives the records back to the earlier workout; undo restores everything', async () => {
    const first = await saveWorkout({ [BENCH]: [[80, 8]] });
    advance({ days: 2 });
    const second = await saveWorkout({ [BENCH]: [[85, 8]] });
    expect(maxWeight(BENCH)).toBe(85);
    expect(totals(world.db).workouts).toBe(2);

    deleteWorkout(world.db, second);
    expect(listWorkouts(world.db).map((w) => w.id)).toEqual([first]);
    expect(maxWeight(BENCH)).toBe(80);
    expect(totals(world.db).workouts).toBe(1);

    restoreWorkout(world.db, second);
    expect(listWorkouts(world.db).map((w) => w.id).sort()).toEqual([first, second].sort());
    expect(maxWeight(BENCH)).toBe(85);
    expect(totals(world.db).workouts).toBe(2);
  });

  test('undo does not bring back sets that were removed before the workout was deleted', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    const block = world.workout()!.exercises[0]!;
    await world.act().toggleSet(block.sets[0]!.id, { weightKg: 60, reps: 10 });
    await world.act().addSet(block.id);
    await world.act().addSet(block.id);
    const id = world.workout()!.id;
    // The two extra sets are never validated: "remove them" at finish.
    await world.act().finish({ dropUncompleted: true });
    expect(getWorkout(world.db, id)!.exercises[0]!.sets).toHaveLength(1);

    advance({ minutes: 1 });
    deleteWorkout(world.db, id);
    restoreWorkout(world.db, id);

    expect(getWorkout(world.db, id)!.exercises[0]!.sets.map((s) => [s.weightKg, s.reps])).toEqual([[60, 10]]);
  });

  test('a deleted workout is kept on disk (soft delete)', async () => {
    const id = await saveWorkout({ [BENCH]: [[60, 10]] });
    deleteWorkout(world.db, id);
    const rows = world.db.select().from(world.schema.workouts).all();
    expect(rows.map((r) => r.id)).toEqual([id]);
    expect(rows[0]!.deletedAt).not.toBeNull();
  });
});

describe('reuse a workout', () => {
  test('save as routine copies exercises and turns the sets into targets', async () => {
    const id = await saveWorkout({ [BENCH]: [[60, 10], [70, 8]], [SQUAT]: [[100, 5]] });
    const routine = getRoutine(world.db, routineFromWorkout(world.db, id, 'Lundi').id)!;

    expect(routine.title).toBe('Lundi');
    expect(routine.exercises.map((e) => e.exerciseId)).toEqual([BENCH, SQUAT]);
    expect(routine.exercises[0]!.sets.map((s) => [s.targetWeightKg, s.targetRepsMin, s.targetRepsMax])).toEqual([
      [60, 10, 10],
      [70, 8, 8],
    ]);
  });

  test('repeating a workout starts empty sets with the old values as targets', async () => {
    const id = await saveWorkout({ [BENCH]: [[60, 10], [70, 8]] });
    advance({ days: 7 });

    const tree = await world.act().repeatWorkout(id);

    expect(tree.id).not.toBe(id);
    expect(tree.exercises[0]!.sets.map((s) => [s.weightKg, s.reps, s.completed])).toEqual([
      [null, null, false],
      [null, null, false],
    ]);
    const targets = world.act().targets[tree.exercises[0]!.id]!;
    expect(targets.map((t) => [t.weightKg, t.repsMin])).toEqual([[60, 10], [70, 8]]);
  });

  test('"repeat the last workout" does nothing when there is no history', async () => {
    expect(await world.act().repeatLast()).toBeNull();
    expect(world.workout()).toBeNull();
  });
});
