// Import-copy tests (ticket T-034: independent copy, custom-exercise dedup).

import { describe, expect, test } from 'bun:test';

import { catalog } from '@/catalog/index';
import { createTestDb } from '@/db/test-db';
import { createRoutine, getRoutine, setRoutineExercises, updateRoutine } from '@/db/repo/routines';

import { fromRoutineFile, toRoutineFile, type ResolveExerciseDescriptor } from './routine-file';
import { importRoutineFile, unknownExerciseIds } from './routine-import';

const CATALOG_ID = catalog.exercises[0].id;

function customDescriptor(id: string, name: string) {
  return {
    exerciseId: id,
    name,
    nameEn: null,
    measureType: 'weight_reps' as const,
    primaryMuscle: 'pectoraux' as const,
    secondaryMuscles: [],
    equipment: 'barre' as const,
    supersetGroup: null,
    restSeconds: null,
    note: null,
    sets: [{ setType: 'N' as const, targetRepsMin: 8, targetRepsMax: 8, targetWeightKg: null, targetRpe: null, targetDurationS: null, targetDistanceM: null }],
  };
}

function makeFile() {
  return {
    format: 'prset-routine' as const,
    version: 1 as const,
    exportedAt: 123,
    routine: {
      title: 'Push A',
      note: null,
      sharedBy: 'Thomas',
      exercises: [customDescriptor('custom-1', 'Tirage perso'), { ...customDescriptor('custom-1', 'Tirage perso') }],
    },
  };
}

describe('routine-import', () => {
  test('two blocks with the same unknown exercise create one custom exercise', () => {
    const db = createTestDb();
    const file = makeFile();
    expect(unknownExerciseIds(db, file)).toEqual(['custom-1']);
    const { routineId, createdExerciseIds } = importRoutineFile(db, file);
    expect(createdExerciseIds).toEqual(['custom-1']);
    const tree = getRoutine(db, routineId)!;
    expect(tree.exercises.length).toBe(2);
    expect(tree.exercises[0].exerciseId).toBe('custom-1');
    expect(tree.exercises[1].exerciseId).toBe('custom-1');
    // Re-importing resolves instead of duplicating.
    expect(unknownExerciseIds(db, file)).toEqual([]);
  });

  test('a catalogue exercise creates no custom exercise', () => {
    const db = createTestDb();
    const file = {
      ...makeFile(),
      routine: { ...makeFile().routine, exercises: [{ ...customDescriptor(CATALOG_ID, 'Catalogue'), exerciseId: CATALOG_ID }] },
    };
    expect(unknownExerciseIds(db, file)).toEqual([]);
    const { createdExerciseIds } = importRoutineFile(db, file);
    expect(createdExerciseIds).toEqual([]);
  });

  test('the copy is independent from the original routine', () => {
    const sender = createTestDb();
    const routine = createRoutine(sender, { title: 'Push A' });
    // Sender-local custom id, unresolvable on the receiver.
    const localResolve: ResolveExerciseDescriptor = (id) =>
      id === 'sender-ex'
        ? { name: 'Ex', nameEn: null, measureType: 'weight_reps', primaryMuscle: 'pectoraux', secondaryMuscles: [], equipment: 'barre' }
        : null;
    setRoutineExercises(sender, routine.id, [
      { exerciseId: 'sender-ex', position: 0, sets: [{ position: 0, setType: 'N', targetRepsMin: 8, targetRepsMax: 8 }] },
    ]);
    const tree = getRoutine(sender, routine.id)!;
    const parsed = fromRoutineFile(JSON.stringify(toRoutineFile(tree, localResolve)));
    if (!parsed.ok) throw new Error('round-trip failed');
    const receiver = createTestDb();
    const { routineId } = importRoutineFile(receiver, parsed.file);
    const copy = getRoutine(receiver, routineId)!;
    expect(copy.id).not.toBe(routine.id);
    expect(copy.exercises[0].id).not.toBe(tree.exercises[0].id);
    updateRoutine(receiver, routineId, { title: 'Push B' });
    expect(getRoutine(sender, routine.id)!.title).toBe('Push A');
  });
});
