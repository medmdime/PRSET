// Round-trip tests for the routine share file (ticket T-034 §1).

import { describe, expect, test } from 'bun:test';

import { catalog, catalogToView, getCatalogExercise } from '@/catalog/index';
import { createTestDb } from '@/db/test-db';
import { createCustomExercise, listCustomExercises } from '@/db/repo/exercises';
import { createRoutine, getRoutine, setRoutineExercises } from '@/db/repo/routines';

import {
  canShareAsLink,
  decodeLink,
  encodeLink,
  fromRoutineFile,
  sanitizeRoutineFileName,
  toRoutineFile,
  type ExerciseDescriptor,
  type ResolveExerciseDescriptor,
  type RoutineFile,
} from './routine-file';

function buildDb() {
  const db = createTestDb();
  const custom = createCustomExercise(db, {
    name: 'Tirage perso',
    measureType: 'weight_reps',
    primaryMuscle: 'dos',
    equipment: 'poulie',
  });
  const catalogId = catalog.exercises[0].id;
  const routine = createRoutine(db, { title: 'Push A', note: 'Note' });
  setRoutineExercises(db, routine.id, [
    {
      exerciseId: catalogId,
      position: 0,
      restSeconds: 120,
      sets: [
        { position: 0, setType: 'W', targetRepsMin: 10, targetRepsMax: 10 },
        { position: 1, setType: 'N', targetRepsMin: 8, targetRepsMax: 12, targetWeightKg: 80 },
      ],
    },
    {
      exerciseId: custom.id,
      position: 1,
      sets: [{ position: 0, setType: 'N', targetRepsMin: 8, targetRepsMax: 8 }],
    },
  ]);
  return { db, tree: getRoutine(db, routine.id)!, catalogId, customId: custom.id };
}

function resolverFor(db: ReturnType<typeof createTestDb>): ResolveExerciseDescriptor {
  const custom = listCustomExercises(db, { includeArchived: true });
  return (id: string): ExerciseDescriptor | null => {
    const cat = getCatalogExercise(id);
    if (cat) {
      const view = catalogToView(cat, 'fr');
      return {
        name: view.name,
        nameEn: view.nameEn,
        measureType: view.measureType,
        primaryMuscle: view.primaryMuscle,
        secondaryMuscles: [...view.secondaryMuscles],
        equipment: view.equipment,
      };
    }
    const row = custom.find((c) => c.id === id);
    if (!row) return null;
    return {
      name: row.name,
      nameEn: row.nameEn,
      measureType: row.measureType,
      primaryMuscle: row.primaryMuscle,
      secondaryMuscles: [...row.secondaryMuscles],
      equipment: row.equipment,
    };
  };
}

describe('routine-file', () => {
  test('toRoutineFile → JSON → fromRoutineFile round-trips the tree', () => {
    const { db, tree } = buildDb();
    const file = toRoutineFile(tree, resolverFor(db));
    const parsed = fromRoutineFile(JSON.stringify(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.file.routine.title).toBe('Push A');
    expect(parsed.file.routine.note).toBe('Note');
    expect(parsed.file.routine.exercises.length).toBe(2);
    expect(parsed.file.routine.exercises[0].sets.length).toBe(2);
    expect(parsed.file.routine.exercises[0].restSeconds).toBe(120);
    expect(parsed.file.routine.exercises[1].sets[0].targetRepsMax).toBe(8);
  });

  test('toRoutineFile throws on an unresolvable exercise', () => {
    const { tree } = buildDb();
    expect(() => toRoutineFile(tree, () => null)).toThrow();
  });

  test('fromRoutineFile rejects invalid content without throwing', () => {
    expect(fromRoutineFile('not json{{').ok).toBe(false);
    expect(fromRoutineFile({ format: 'prset-routine', version: 999 }).ok).toBe(false);
    expect(fromRoutineFile({ format: 'other', version: 1 }).ok).toBe(false);
    const { db, tree, catalogId } = buildDb();
    const file = toRoutineFile(tree, resolverFor(db));
    const bad = {
      ...file,
      routine: { ...file.routine, exercises: [{ ...file.routine.exercises[0], measureType: 'nope' }] },
    };
    expect(fromRoutineFile(JSON.stringify(bad)).ok).toBe(false);
    expect(catalogId.length).toBeGreaterThan(0);
  });

  test('encodeLink → decodeLink round-trips a small routine', () => {
    const { db, tree } = buildDb();
    const file = toRoutineFile(tree, resolverFor(db));
    expect(canShareAsLink(file)).toBe(true);
    const decoded = decodeLink(encodeLink(file));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.file).toEqual(file);
  });

  test('a big routine is file-only and decodeLink rejects garbage', () => {
    const { db, tree } = buildDb();
    const base = toRoutineFile(tree, resolverFor(db));
    const big: RoutineFile = {
      ...base,
      routine: {
        ...base.routine,
        exercises: Array.from({ length: 60 }, (_, i) => ({ ...base.routine.exercises[0], exerciseId: `ex-${i}` })),
      },
    };
    expect(canShareAsLink(big)).toBe(false);
    expect(decodeLink('prset://routine/import').ok).toBe(false);
    expect(decodeLink('prset://routine/import?d=!!!').ok).toBe(false);
    expect(decodeLink('not a url').ok).toBe(false);
  });

  test('sanitizeRoutineFileName strips hostile characters', () => {
    expect(sanitizeRoutineFileName('Push A')).toBe('Push A.prset-routine.json');
    expect(sanitizeRoutineFileName('PUSH/A:leg*day?')).toBe('PUSH-A-leg-day-.prset-routine.json');
    expect(sanitizeRoutineFileName('   ')).toBe('routine.prset-routine.json');
  });
});
