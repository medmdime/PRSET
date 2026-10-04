import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import * as workoutsRepo from './workouts';
import * as exercisesRepo from './exercises';
import * as recordsRepo from './records';

function makeExercise(db: ReturnType<typeof createTestDb>, name = 'Bench') {
  return exercisesRepo.createCustomExercise(db, {
    name,
    measureType: 'weight_reps',
    primaryMuscle: 'pectoraux',
    equipment: 'barre',
  });
}

describe('workouts', () => {
  test('start → second start throws ActiveWorkoutExistsError', () => {
    const db = createTestDb();
    workoutsRepo.startWorkout(db, { title: 'A' });
    expect(() => workoutsRepo.startWorkout(db, { title: 'B' })).toThrow('An active workout already exists');
    try {
      workoutsRepo.startWorkout(db, { title: 'B' });
    } catch (e) {
      expect((e as Error).name).toBe('ActiveWorkoutExistsError');
    }
  });

  test('after abandonWorkout start works again', () => {
    const db = createTestDb();
    const w = workoutsRepo.startWorkout(db, { title: 'A' });
    workoutsRepo.abandonWorkout(db, w.id);
    const w2 = workoutsRepo.startWorkout(db, { title: 'B' });
    expect(w2.title).toBe('B');
  });

  test('add exercise and sets', () => {
    const db = createTestDb();
    const w = workoutsRepo.startWorkout(db, { title: 'T' });
    const ex = makeExercise(db);
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    expect(we.exerciseId).toBe(ex.id);
    const s1 = workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    expect(s1.weightKg).toBe(80);
    const s2 = workoutsRepo.addSet(db, we.id);
    // duplicates previous values
    expect(s2.weightKg).toBe(80);
    expect(s2.reps).toBe(8);
    expect(s2.completed).toBe(false);
  });

  test('addSet duplicates previous values and W→N conversion', () => {
    const db = createTestDb();
    const w = workoutsRepo.startWorkout(db, { title: 'T' });
    const ex = makeExercise(db);
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { setType: 'W', weightKg: 40, reps: 10, completed: true } as never);
    const s = workoutsRepo.addSet(db, we.id);
    expect(s.setType).toBe('N');
    expect(s.weightKg).toBe(40);
    expect(s.reps).toBe(10);
    workoutsRepo.addSet(db, we.id, { setType: 'N', weightKg: 80, reps: 8, completed: true } as never);
    // need to add duplicate after s2? Actually s is uncompleted, s2 is last completed, next duplicate should copy s2
    const s3 = workoutsRepo.addSet(db, we.id);
    expect(s3.weightKg).toBe(80);
    expect(s3.setType).toBe('N');
  });

  test('complete and uncomplete set', () => {
    const db = createTestDb();
    const w = workoutsRepo.startWorkout(db, { title: 'T' });
    const ex = makeExercise(db);
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    const s = workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8 } as never);
    workoutsRepo.completeSet(db, s.id, { weightKg: 80, reps: 8 });
    const tree = workoutsRepo.getWorkout(db, w.id)!;
    expect(tree.exercises[0]!.sets[0]!.completed).toBe(true);
    workoutsRepo.uncompleteSet(db, s.id);
    const tree2 = workoutsRepo.getWorkout(db, w.id)!;
    expect(tree2.exercises[0]!.sets[0]!.completed).toBe(false);
  });

  test('delete and restore set (undo)', () => {
    const db = createTestDb();
    const w = workoutsRepo.startWorkout(db, { title: 'T' });
    const ex = makeExercise(db);
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    const s = workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8 } as never);
    workoutsRepo.deleteSet(db, s.id);
    let tree = workoutsRepo.getWorkout(db, w.id)!;
    expect(tree.exercises[0]!.sets.length).toBe(0);
    workoutsRepo.restoreSet(db, s.id);
    tree = workoutsRepo.getWorkout(db, w.id)!;
    expect(tree.exercises[0]!.sets.length).toBe(1);
  });

  test('previousPerformance returns last completed workout sets and ignores active', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    // first completed workout
    const w1 = workoutsRepo.startWorkout(db, { title: 'W1', startedAt: 1000 });
    const we1 = workoutsRepo.addWorkoutExercise(db, w1.id, ex.id);
    workoutsRepo.addSet(db, we1.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.addSet(db, we1.id, { weightKg: 80, reps: 7, completed: true } as never);
    workoutsRepo.finishWorkout(db, w1.id, { endedAt: 2000 });
    // second completed workout later
    const w2 = workoutsRepo.startWorkout(db, { title: 'W2', startedAt: 3000 });
    const we2 = workoutsRepo.addWorkoutExercise(db, w2.id, ex.id);
    workoutsRepo.addSet(db, we2.id, { weightKg: 85, reps: 5, completed: true } as never);
    workoutsRepo.finishWorkout(db, w2.id, { endedAt: 4000 });
    // active workout
    const wActive = workoutsRepo.startWorkout(db, { title: 'Active', startedAt: 5000 });
    const weActive = workoutsRepo.addWorkoutExercise(db, wActive.id, ex.id);
    workoutsRepo.addSet(db, weActive.id, { weightKg: 100, reps: 1, completed: true } as never);

    const prev = workoutsRepo.previousPerformance(db, ex.id);
    expect(prev.length).toBe(1);
    expect(prev[0]!.weightKg).toBe(85);
    const prevExclude = workoutsRepo.previousPerformance(db, ex.id, { excludeWorkoutId: w2.id });
    expect(prevExclude[0]!.weightKg).toBe(80);
  });

  test('previousPerformance returns all set types ordered', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w = workoutsRepo.startWorkout(db, { title: 'W', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { setType: 'W', weightKg: 40, reps: 10, completed: true } as never);
    workoutsRepo.addSet(db, we.id, { setType: 'N', weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    const prev = workoutsRepo.previousPerformance(db, ex.id);
    expect(prev.length).toBe(2);
    expect(prev[0]!.setType).toBe('W');
    expect(prev[1]!.setType).toBe('N');
  });

  test('finishWorkout computes volume (warm-ups excluded), setCount, prCount and writes prFlags', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w = workoutsRepo.startWorkout(db, { title: 'T', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { setType: 'W', weightKg: 40, reps: 10, completed: true } as never);
    workoutsRepo.addSet(db, we.id, { setType: 'N', weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.addSet(db, we.id, { setType: 'N', weightKg: 80, reps: 8, completed: true } as never);
    const res = workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    expect(res.workout.volumeKg).toBe(1280);
    expect(res.workout.setCount).toBe(2);
    // first ever: max_weight, e1rm, reps_at_weight, session_volume = 4
    expect(res.workout.prCount).toBe(4);
    expect(res.records.map((r) => r.kind).sort()).toEqual((['e1rm', 'max_weight', 'reps_at_weight', 'session_volume'] as const).slice().sort());
    const tree = workoutsRepo.getWorkout(db, w.id)!;
    const flagsFirstN = tree.exercises[0]!.sets[1]!.prFlags;
    expect(flagsFirstN.length).toBeGreaterThan(0);
    expect(flagsFirstN).toContain('max_weight');
    // second N set should have no flags because same weight/reps not beating first
    expect(tree.exercises[0]!.sets[2]!.prFlags).toEqual([]);
    // warm-up has no flags
    expect(tree.exercises[0]!.sets[0]!.prFlags).toEqual([]);
  });

  test('finishWorkout with completeAll fills from the given values and drops what stays empty', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w = workoutsRepo.startWorkout(db, { title: 'T', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    const typed = workoutsRepo.addSet(db, we.id, { weightKg: 82.5, reps: 6, completed: false } as never);
    const placeholder = workoutsRepo.addSet(db, we.id, { weightKg: null, reps: null, completed: false } as never);
    const blank = workoutsRepo.addSet(db, we.id, { weightKg: null, reps: null, completed: false } as never);
    const res = workoutsRepo.finishWorkout(db, w.id, {
      endedAt: 2000,
      completeAll: true,
      fill: { [typed.id]: { weightKg: 60, reps: 12 }, [placeholder.id]: { weightKg: 80, reps: 8 } },
    });
    const sets = workoutsRepo.getWorkout(db, w.id)!.exercises[0]!.sets;
    // Typed values win over the fill; the placeholder set takes the fill; the blank one is gone.
    expect(sets.map((s) => [s.weightKg, s.reps, s.completed])).toEqual([
      [80, 8, true],
      [82.5, 6, true],
      [80, 8, true],
    ]);
    expect(sets.some((s) => s.id === blank.id)).toBe(false);
    expect(res.workout.setCount).toBe(3);
    expect(res.workout.volumeKg).toBe(80 * 8 + 82.5 * 6 + 80 * 8);
  });

  test('finishWorkout with dropUncompleted', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w = workoutsRepo.startWorkout(db, { title: 'T', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: false } as never);
    const res = workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000, dropUncompleted: true });
    expect(res.workout.setCount).toBe(1);
    expect(res.workout.volumeKg).toBe(640);
    const tree = workoutsRepo.getWorkout(db, w.id)!;
    // only 1 set remains visible
    expect(tree.exercises[0]!.sets.length).toBe(1);
  });

  test('deleteWorkout recomputes records (PR disappears, previous restored)', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w1 = workoutsRepo.startWorkout(db, { title: 'W1', startedAt: 1000 });
    const we1 = workoutsRepo.addWorkoutExercise(db, w1.id, ex.id);
    workoutsRepo.addSet(db, we1.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w1.id, { endedAt: 2000 });
    const w2 = workoutsRepo.startWorkout(db, { title: 'W2', startedAt: 3000 });
    const we2 = workoutsRepo.addWorkoutExercise(db, w2.id, ex.id);
    workoutsRepo.addSet(db, we2.id, { weightKg: 85, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w2.id, { endedAt: 4000 });
    let recs = recordsRepo.listRecords(db, { exerciseId: ex.id });
    expect(recs.some((r) => r.value === 85)).toBe(true);
    workoutsRepo.deleteWorkout(db, w2.id);
    recs = recordsRepo.listRecords(db, { exerciseId: ex.id });
    expect(recs.some((r) => r.value === 85)).toBe(false);
    // best should be 80 again
    const bests = recordsRepo.getBests(db, ex.id);
    expect(bests.maxWeightKg).toBe(80);
  });

  test('recomputeRecords idempotent', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w = workoutsRepo.startWorkout(db, { title: 'W', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    const before = recordsRepo
      .listRecords(db, { exerciseId: ex.id })
      .map((r) => ({ kind: r.kind, value: r.value, previousValue: r.previousValue, weightKg: r.weightKg }));
    recordsRepo.recomputeRecords(db, [ex.id]);
    const after = recordsRepo
      .listRecords(db, { exerciseId: ex.id })
      .map((r) => ({ kind: r.kind, value: r.value, previousValue: r.previousValue, weightKg: r.weightKg }));
    expect(after).toEqual(before);
    recordsRepo.recomputeRecords(db, [ex.id]);
    const after2 = recordsRepo
      .listRecords(db, { exerciseId: ex.id })
      .map((r) => ({ kind: r.kind, value: r.value, previousValue: r.previousValue, weightKg: r.weightKg }));
    expect(after2).toEqual(before);
  });

  test('getActiveWorkout and getWorkout assemblage', () => {
    const db = createTestDb();
    const w = workoutsRepo.startWorkout(db, { title: 'Active' });
    const ex = makeExercise(db);
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 60, reps: 10, completed: true } as never);
    workoutsRepo.addWorkoutPhoto(db, w.id, 'file://photo.jpg');
    const active = workoutsRepo.getActiveWorkout(db)!;
    expect(active.id).toBe(w.id);
    expect(active.exercises.length).toBe(1);
    expect(active.exercises[0]!.sets.length).toBe(1);
    expect(active.photos.length).toBe(1);
    const fetched = workoutsRepo.getWorkout(db, w.id)!;
    expect(fetched.id).toBe(w.id);
  });

  test('replaceWorkoutExercise clears values', () => {
    const db = createTestDb();
    const w = workoutsRepo.startWorkout(db, { title: 'T' });
    const ex1 = makeExercise(db, 'Ex1');
    const ex2 = makeExercise(db, 'Ex2');
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex1.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.replaceWorkoutExercise(db, we.id, ex2.id);
    const tree = workoutsRepo.getWorkout(db, w.id)!;
    expect(tree.exercises[0]!.exerciseId).toBe(ex2.id);
    expect(tree.exercises[0]!.sets[0]!.weightKg).toBeNull();
    expect(tree.exercises[0]!.sets[0]!.completed).toBe(false);
  });

  test('reorder and superset', () => {
    const db = createTestDb();
    const w = workoutsRepo.startWorkout(db, { title: 'T' });
    const ex1 = makeExercise(db, 'A');
    const ex2 = makeExercise(db, 'B');
    const we1 = workoutsRepo.addWorkoutExercise(db, w.id, ex1.id);
    const we2 = workoutsRepo.addWorkoutExercise(db, w.id, ex2.id);
    expect(we1.position).toBe(0);
    expect(we2.position).toBe(1);
    workoutsRepo.reorderWorkoutExercises(db, w.id, [we2.id, we1.id]);
    const tree = workoutsRepo.getWorkout(db, w.id)!;
    expect(tree.exercises[0]!.id).toBe(we2.id);
    workoutsRepo.setSuperset(db, [we1.id, we2.id], 1);
    const tree2 = workoutsRepo.getWorkout(db, w.id)!;
    expect(tree2.exercises.every((e) => e.supersetGroup === 1)).toBe(true);
  });

  test('removeWorkoutExercise cascades', () => {
    const db = createTestDb();
    const w = workoutsRepo.startWorkout(db, { title: 'T' });
    const ex = makeExercise(db);
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8 } as never);
    workoutsRepo.removeWorkoutExercise(db, we.id);
    const tree = workoutsRepo.getWorkout(db, w.id)!;
    expect(tree.exercises.length).toBe(0);
  });

  test('insertCompletedWorkout and startWorkoutFromWorkout and replaceWorkoutTree', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w = workoutsRepo.insertCompletedWorkout(db, {
      workout: { title: 'Imported', startedAt: 1000, endedAt: 2000 },
      exercises: [{ exerciseId: ex.id, position: 0, sets: [{ weightKg: 80, reps: 8, completed: true } as never] }],
    });
    expect(w.title).toBe('Imported');
    expect(w.status).toBe('completed');
    const hist = workoutsRepo.exerciseHistory(db, ex.id);
    expect(hist.length).toBe(1);
    const newTree = workoutsRepo.startWorkoutFromWorkout(db, w.id);
    expect(newTree.exercises[0]!.sets[0]!.completed).toBe(false);
    // replaceWorkoutTree
    const weId = newTree.exercises[0]!.id;
    workoutsRepo.replaceWorkoutTree(db, newTree.id, {
      exercises: [
        {
          id: weId,
          exerciseId: ex.id,
          position: 0,
          sets: [
            { position: 0, setType: 'N', weightKg: 90, reps: 5, completed: true },
            { position: 1, setType: 'N', weightKg: 90, reps: 5, completed: true },
          ],
        },
      ],
    });
    const updated = workoutsRepo.getWorkout(db, newTree.id)!;
    expect(updated.exercises[0]!.sets.length).toBe(2);
    expect(updated.exercises[0]!.sets[0]!.weightKg).toBe(90);
  });

  test('exerciseHistory pagination', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    for (let i = 0; i < 3; i++) {
      const w = workoutsRepo.startWorkout(db, { title: `W${i}`, startedAt: 1000 + i * 1000 });
      const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
      workoutsRepo.addSet(db, we.id, { weightKg: 80 + i, reps: 8, completed: true } as never);
      workoutsRepo.finishWorkout(db, w.id, { endedAt: 1500 + i * 1000 });
    }
    const hist = workoutsRepo.exerciseHistory(db, ex.id, { limit: 2 });
    expect(hist.length).toBe(2);
    expect(hist[0]!.workout.title).toBe('W2');
  });

  test('updateWorkout', () => {
    const db = createTestDb();
    const w = workoutsRepo.startWorkout(db, { title: 'Old' });
    workoutsRepo.updateWorkout(db, w.id, { title: 'New', description: 'desc' });
    const fetched = workoutsRepo.getWorkout(db, w.id)!;
    expect(fetched.title).toBe('New');
  });

  test('finishWorkout with two PR exercises keeps both records and prCount', () => {
    const db = createTestDb();
    const exA = makeExercise(db, 'Press A');
    const exB = makeExercise(db, 'Press B');
    const w = workoutsRepo.startWorkout(db, { title: 'T', startedAt: 1000 });
    const weA = workoutsRepo.addWorkoutExercise(db, w.id, exA.id);
    workoutsRepo.addSet(db, weA.id, { weightKg: 80, reps: 8, completed: true } as never);
    const weB = workoutsRepo.addWorkoutExercise(db, w.id, exB.id);
    workoutsRepo.addSet(db, weB.id, { weightKg: 60, reps: 10, completed: true } as never);
    const res = workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    const maxHits = res.records.filter((r) => r.kind === 'max_weight');
    expect(maxHits.map((r) => r.exerciseId).sort()).toEqual([exA.id, exB.id].sort());
    const rows = recordsRepo.listRecords(db, { workoutId: w.id });
    expect(rows.filter((r) => r.kind === 'max_weight').length).toBe(2);
    expect(res.workout.prCount).toBe(rows.length);
  });

  test('replaceWorkoutTree on a completed workout refreshes aggregates, records and completedAt', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w = workoutsRepo.startWorkout(db, { title: 'W', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    const finished = workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    expect(finished.workout.volumeKg).toBe(640);
    const tree = workoutsRepo.getWorkout(db, w.id)!;
    const weId = tree.exercises[0]!.id;
    const setId = tree.exercises[0]!.sets[0]!.id;
    workoutsRepo.replaceWorkoutTree(db, w.id, {
      exercises: [
        {
          id: weId,
          exerciseId: ex.id,
          position: 0,
          sets: [{ id: setId, position: 0, setType: 'N', weightKg: 90, reps: 6, completed: true }],
        },
      ],
    });
    const updated = workoutsRepo.getWorkout(db, w.id)!;
    expect(updated.volumeKg).toBe(540);
    expect(updated.setCount).toBe(1);
    expect(updated.prCount).toBeGreaterThan(0);
    expect(updated.exercises[0]!.sets[0]!.completedAt).toBe(2000);
    expect(recordsRepo.getBests(db, ex.id).maxWeightKg).toBe(90);
    const recs = recordsRepo.listRecords(db, { exerciseId: ex.id, kind: 'max_weight' });
    expect(recs.some((r) => r.value === 90)).toBe(true);
    expect(recs.some((r) => r.value === 80)).toBe(false);
  });

  test('a failing multi-row write rolls back everything (duplicate set id)', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    workoutsRepo.insertCompletedWorkout(db, {
      workout: { id: 'w-first', title: 'First', startedAt: 1000, endedAt: 2000 },
      exercises: [{ exerciseId: ex.id, position: 0, sets: [{ id: 'dup-set', weightKg: 80, reps: 8, completed: true } as never] }],
    });
    const countBefore = workoutsRepo.listWorkouts(db).length;
    const recordsBefore = recordsRepo.listRecords(db).length;
    expect(() =>
      workoutsRepo.insertCompletedWorkout(db, {
        workout: { id: 'w-second', title: 'Second', startedAt: 3000, endedAt: 4000 },
        exercises: [{ exerciseId: ex.id, position: 0, sets: [{ id: 'dup-set', weightKg: 100, reps: 5, completed: true } as never] }],
      }),
    ).toThrow();
    expect(workoutsRepo.getWorkout(db, 'w-second')).toBeNull();
    expect(workoutsRepo.listWorkouts(db).length).toBe(countBefore);
    expect(workoutsRepo.getWorkout(db, 'w-first')!.title).toBe('First');
    expect(recordsRepo.listRecords(db).length).toBe(recordsBefore);
    expect(recordsRepo.getBests(db, ex.id).maxWeightKg).toBe(80);
  });

  test('replaceWorkoutTree rolls back when a set references an unknown exercise after a valid write', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w = workoutsRepo.startWorkout(db, { title: 'T', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    const s = workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);

    // First exercise + set is a valid write; the second exercise references a
    // non-existent exercise id and its set id collides → inner step throws.
    expect(() =>
      workoutsRepo.replaceWorkoutTree(db, w.id, {
        exercises: [
          { id: 'we-new-1', exerciseId: ex.id, position: 0, sets: [{ id: 'set-collide', position: 0, setType: 'N', weightKg: 100, reps: 5, completed: true }] },
          { id: 'we-new-2', exerciseId: 'nonexistent-xyz', position: 1, sets: [{ id: 'set-collide', position: 0, setType: 'N', weightKg: 90, reps: 6, completed: true }] },
        ],
      }),
    ).toThrow();

    // Transaction rollback: the workout row and its sets are unchanged.
    const tree = workoutsRepo.getWorkout(db, w.id)!;
    expect(tree.id).toBe(w.id);
    expect(tree.exercises.length).toBe(1);
    expect(tree.exercises[0]!.id).toBe(we.id);
    expect(tree.exercises[0]!.sets.length).toBe(1);
    expect(tree.exercises[0]!.sets[0]!.weightKg).toBe(80);
    expect(tree.exercises[0]!.sets[0]!.reps).toBe(8);
    expect(tree.exercises[0]!.sets[0]!.completed).toBe(true);
    expect(workoutsRepo.getWorkout(db, w.id)!.exercises[0]!.sets[0]!.id).toBe(s.id);
  });

  test('replaceWorkoutTree persists header fields edited in the summary', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w = workoutsRepo.startWorkout(db, { title: 'Old', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    const tree = workoutsRepo.getWorkout(db, w.id)!;
    workoutsRepo.replaceWorkoutTree(db, w.id, {
      title: 'New title',
      description: 'felt good',
      startedAt: 1100,
      endedAt: 2200,
      visibility: 'followers',
      exercises: [
        {
          id: tree.exercises[0]!.id,
          exerciseId: ex.id,
          position: 0,
          sets: [{ id: tree.exercises[0]!.sets[0]!.id, position: 0, setType: 'N', weightKg: 80, reps: 8, completed: true }],
        },
      ],
    });
    const updated = workoutsRepo.getWorkout(db, w.id)!;
    expect(updated.title).toBe('New title');
    expect(updated.description).toBe('felt good');
    expect(updated.startedAt).toBe(1100);
    expect(updated.endedAt).toBe(2200);
    expect(updated.visibility).toBe('followers');
  });

  test('replaceWorkoutTree removing the record-setting set recomputes records', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w = workoutsRepo.startWorkout(db, { title: 'W', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    expect(recordsRepo.getBests(db, ex.id).maxWeightKg).toBe(80);
    const tree = workoutsRepo.getWorkout(db, w.id)!;
    // Drop the record-setting set entirely (empty sets list).
    workoutsRepo.replaceWorkoutTree(db, w.id, {
      exercises: [{ id: tree.exercises[0]!.id, exerciseId: ex.id, position: 0, sets: [] }],
    });
    const updated = workoutsRepo.getWorkout(db, w.id)!;
    expect(updated.exercises[0]!.sets.length).toBe(0);
    expect(updated.volumeKg).toBe(0);
    expect(recordsRepo.getBests(db, ex.id).maxWeightKg).toBeNull();
    expect(recordsRepo.listRecords(db, { exerciseId: ex.id })).toEqual([]);
  });

  test('replaceWorkoutTree rollback on a completed workout keeps aggregates and records', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    const w = workoutsRepo.startWorkout(db, { title: 'W', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    expect(recordsRepo.getBests(db, ex.id).maxWeightKg).toBe(80);

    const tree = workoutsRepo.getWorkout(db, w.id)!;
    const weId = tree.exercises[0]!.id;
    const setId = tree.exercises[0]!.sets[0]!.id;
    // The first exercise rewrites the set to 90 kg (valid write); the second
    // reuses the same set id for a new exercise → inner insert throws.
    expect(() =>
      workoutsRepo.replaceWorkoutTree(db, w.id, {
        exercises: [
          { id: weId, exerciseId: ex.id, position: 0, sets: [{ id: setId, position: 0, setType: 'N', weightKg: 90, reps: 6, completed: true }] },
          { id: 'we-bad', exerciseId: ex.id, position: 1, sets: [{ id: setId, position: 0, setType: 'N', weightKg: 95, reps: 4, completed: true }] },
        ],
      }),
    ).toThrow();

    const after = workoutsRepo.getWorkout(db, w.id)!;
    expect(after.volumeKg).toBe(640);
    expect(after.prCount).toBeGreaterThan(0);
    expect(after.exercises.length).toBe(1);
    expect(after.exercises[0]!.sets[0]!.weightKg).toBe(80);
    expect(recordsRepo.getBests(db, ex.id).maxWeightKg).toBe(80);
    expect(recordsRepo.listRecords(db).some((r) => r.value === 90)).toBe(false);
  });

  test('recomputeRecords over 300 completed workouts runs under 300 ms', () => {
    const db = createTestDb();
    const ex = makeExercise(db);
    for (let i = 0; i < 300; i++) {
      workoutsRepo.insertCompletedWorkout(
        db,
        {
          workout: { title: `W${i}`, startedAt: 1000 + i * 1000, endedAt: 1500 + i * 1000 },
          exercises: [{ exerciseId: ex.id, position: 0, sets: [{ weightKg: 80 + (i % 5), reps: 8, completed: true } as never] }],
        },
        { skipRecompute: true },
      );
    }
    const t0 = Date.now();
    recordsRepo.recomputeRecords(db, [ex.id]);
    const elapsed = Date.now() - t0;
    expect(elapsed).toBeLessThan(300);
    expect(recordsRepo.getBests(db, ex.id).maxWeightKg).toBe(84);
    expect(workoutsRepo.exerciseHistory(db, ex.id).length).toBe(300);
  });

  test('workoutCardPreviews skips exercises with zero completed sets (G-071)', () => {
    const db = createTestDb();
    const exA = makeExercise(db, 'Bench');
    const exB = makeExercise(db, 'Incline');
    const w = workoutsRepo.startWorkout(db, { title: 'T' });
    const weA = workoutsRepo.addWorkoutExercise(db, w.id, exA.id);
    workoutsRepo.addSet(db, weA.id, { weightKg: 80, reps: 8, completed: true } as never);
    const weB = workoutsRepo.addWorkoutExercise(db, w.id, exB.id);
    workoutsRepo.addSet(db, weB.id, { weightKg: 60, reps: 5, completed: false } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: Date.now() });
    const previews = workoutsRepo.workoutCardPreviews(db, [w.id]);
    expect(previews[w.id]!.exercises.length).toBe(1);
    expect(previews[w.id]!.exercises[0]!.exerciseId).toBe(exA.id);
    expect(previews[w.id]!.exercises[0]!.setCount).toBe(1);
    expect(previews[w.id]!.exerciseCount).toBe(1);
  });

  test('assembleTree batches sets: multi-exercise tree keeps sets ordered per block (G-057)', () => {
    const db = createTestDb();
    const exA = makeExercise(db, 'Bench');
    const exB = makeExercise(db, 'Squat');
    const w = workoutsRepo.startWorkout(db, { title: 'T' });
    const weA = workoutsRepo.addWorkoutExercise(db, w.id, exA.id);
    workoutsRepo.addSet(db, weA.id, { weightKg: 80, reps: 8, completed: false } as never);
    workoutsRepo.addSet(db, weA.id, { weightKg: 85, reps: 6, completed: false } as never);
    const weB = workoutsRepo.addWorkoutExercise(db, w.id, exB.id);
    workoutsRepo.addSet(db, weB.id, { weightKg: 100, reps: 5, completed: false } as never);
    const tree = workoutsRepo.getActiveWorkout(db)!;
    expect(tree.exercises.length).toBe(2);
    const blockA = tree.exercises.find((e) => e.id === weA.id)!;
    const blockB = tree.exercises.find((e) => e.id === weB.id)!;
    expect(blockA.sets.map((s) => s.weightKg)).toEqual([80, 85]);
    expect(blockB.sets.map((s) => s.weightKg)).toEqual([100]);
    expect(blockA.sets.map((s) => s.position)).toEqual([0, 1]);
  });
});
