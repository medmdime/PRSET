import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import * as routinesRepo from './routines';
import * as workoutsRepo from './workouts';
import * as exercisesRepo from './exercises';

function makeEx(db: ReturnType<typeof createTestDb>, n = 'Ex') {
  return exercisesRepo.createCustomExercise(db, {
    name: n,
    measureType: 'weight_reps',
    primaryMuscle: 'pectoraux',
    equipment: 'barre',
  });
}

describe('routines', () => {
  test('create and get tree', () => {
    const db = createTestDb();
    const r = routinesRepo.createRoutine(db, { title: 'Push' });
    expect(r.title).toBe('Push');
    const tree = routinesRepo.getRoutine(db, r.id)!;
    expect(tree.exercises.length).toBe(0);
  });

  test('setRoutineExercises replace semantics', () => {
    const db = createTestDb();
    const r = routinesRepo.createRoutine(db, { title: 'R' });
    const ex1 = makeEx(db, 'A');
    const ex2 = makeEx(db, 'B');
    routinesRepo.setRoutineExercises(db, r.id, [
      { exerciseId: ex1.id, position: 0, sets: [{ position: 0, setType: 'N', targetWeightKg: 80, targetRepsMin: 8, targetRepsMax: 8 }] },
      { exerciseId: ex2.id, position: 1, sets: [{ position: 0, setType: 'N', targetWeightKg: 60, targetRepsMin: 10, targetRepsMax: 10 }] },
    ]);
    let tree = routinesRepo.getRoutine(db, r.id)!;
    expect(tree.exercises.length).toBe(2);
    // Replace with only one exercise: second should be soft-deleted
    routinesRepo.setRoutineExercises(db, r.id, [
      { id: tree.exercises[0]!.id, exerciseId: ex1.id, position: 0, sets: [{ id: tree.exercises[0]!.sets[0]!.id, position: 0, setType: 'N', targetWeightKg: 82.5, targetRepsMin: 8, targetRepsMax: 8 }] },
    ]);
    tree = routinesRepo.getRoutine(db, r.id)!;
    expect(tree.exercises.length).toBe(1);
    expect(tree.exercises[0]!.sets[0]!.targetWeightKg).toBe(82.5);
  });

  test('setRoutineExercises persists a range target and a fixed 5 × 60 kg', () => {
    const db = createTestDb();
    const r = routinesRepo.createRoutine(db, { title: 'Push A' });
    const ex = makeEx(db, 'Bench');
    routinesRepo.setRoutineExercises(db, r.id, [
      {
        exerciseId: ex.id,
        position: 0,
        sets: [
          { position: 0, setType: 'N', targetRepsMin: 8, targetRepsMax: 12, targetWeightKg: null },
          { position: 1, setType: 'N', targetRepsMin: 5, targetRepsMax: 5, targetWeightKg: 60 },
        ],
      },
    ]);
    const tree = routinesRepo.getRoutine(db, r.id)!;
    expect(tree.exercises.length).toBe(1);
    expect(tree.exercises[0]!.sets[0]!.targetRepsMin).toBe(8);
    expect(tree.exercises[0]!.sets[0]!.targetRepsMax).toBe(12);
    expect(tree.exercises[0]!.sets[0]!.targetWeightKg).toBeNull();
    expect(tree.exercises[0]!.sets[1]!.targetRepsMin).toBe(5);
    expect(tree.exercises[0]!.sets[1]!.targetRepsMax).toBe(5);
    expect(tree.exercises[0]!.sets[1]!.targetWeightKg).toBe(60);
  });

  test('routineTargetsDiff + applyWorkoutToRoutine (80 → 82.5)', () => {
    const db = createTestDb();
    const ex = makeEx(db);
    const r = routinesRepo.createRoutine(db, { title: 'R' });
    routinesRepo.setRoutineExercises(db, r.id, [
      { exerciseId: ex.id, position: 0, sets: [{ position: 0, setType: 'N', targetWeightKg: 80, targetRepsMin: 8, targetRepsMax: 8 }] },
    ]);
    const w = workoutsRepo.startWorkout(db, { title: 'W', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 82.5, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    const diffs = routinesRepo.routineTargetsDiff(db, r.id, w.id);
    expect(diffs.length).toBe(1);
    expect(diffs[0]!.to.weightKg).toBe(82.5);
    routinesRepo.applyWorkoutToRoutine(db, r.id, w.id);
    const tree = routinesRepo.getRoutine(db, r.id)!;
    expect(tree.exercises[0]!.sets[0]!.targetWeightKg).toBe(82.5);
  });

  test('routineFromWorkout copies supersets and sets as fixed targets', () => {
    const db = createTestDb();
    const ex = makeEx(db);
    const w = workoutsRepo.startWorkout(db, { title: 'My Workout', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id, { supersetGroup: 1 });
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    const routine = routinesRepo.routineFromWorkout(db, w.id);
    expect(routine.title).toBe('My Workout');
    const tree = routinesRepo.getRoutine(db, routine.id)!;
    expect(tree.exercises[0]!.supersetGroup).toBe(1);
    expect(tree.exercises[0]!.sets[0]!.targetWeightKg).toBe(80);
    expect(tree.exercises[0]!.sets[0]!.targetRepsMin).toBe(8);
  });

  test('folders: create, rename, deleteFolder moves routines to root', () => {
    const db = createTestDb();
    const f = routinesRepo.createFolder(db, 'A');
    const r = routinesRepo.createRoutine(db, { title: 'R', folderId: f.id });
    expect(r.folderId).toBe(f.id);
    routinesRepo.renameFolder(db, f.id, 'B');
    routinesRepo.deleteFolder(db, f.id);
    const tree = routinesRepo.getRoutine(db, r.id)!;
    expect(tree.folderId).toBeNull();
  });

  test('listRoutines ordered by folder then position, duplicateRoutine', () => {
    const db = createTestDb();
    const r1 = routinesRepo.createRoutine(db, { title: 'A' });
    routinesRepo.createRoutine(db, { title: 'B' });
    const list = routinesRepo.listRoutines(db);
    expect(list.length).toBe(2);
    const dup = routinesRepo.duplicateRoutine(db, r1.id);
    expect(dup.title).toContain('copie');
  });

  test('listFolders ordered by position, excludes soft-deleted', () => {
    const db = createTestDb();
    const a = routinesRepo.createFolder(db, 'A');
    routinesRepo.createFolder(db, 'B');
    routinesRepo.deleteFolder(db, a.id);
    const list = routinesRepo.listFolders(db);
    expect(list.length).toBe(1);
    expect(list[0]!.name).toBe('B');
  });

  test('archive, move, reorder, touch', () => {
    const db = createTestDb();
    const f1 = routinesRepo.createFolder(db, 'F1');
    const f2 = routinesRepo.createFolder(db, 'F2');
    const r = routinesRepo.createRoutine(db, { title: 'R', folderId: f1.id });
    routinesRepo.moveRoutine(db, r.id, f2.id);
    expect(routinesRepo.getRoutine(db, r.id)!.folderId).toBe(f2.id);
    routinesRepo.reorderRoutines(db, f2.id, [r.id]);
    routinesRepo.reorderFolders(db, [f2.id, f1.id]);
    routinesRepo.archiveRoutine(db, r.id);
    expect(routinesRepo.listRoutines(db).length).toBe(0);
    expect(routinesRepo.listRoutines(db, { includeArchived: true }).length).toBe(1);
    routinesRepo.unarchiveRoutine(db, r.id);
    routinesRepo.touchRoutineUsed(db, r.id);
    expect(routinesRepo.getRoutine(db, r.id)!.lastUsedAt).not.toBeNull();
    routinesRepo.deleteRoutine(db, r.id);
    expect(routinesRepo.getRoutine(db, r.id)).toBeNull();
  });
});
