// Routine editor draft store (F-008 step 5): add/update/remove/reorder/
// superset on the draft, then save round-trips targets through SQLite.

import { beforeEach, describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import { getRoutine } from '@/db/repo/routines';
import { createCustomExercise } from '@/db/repo/exercises';
import { useRoutineEditor } from './routine-editor';

function setup() {
  const db = createTestDb();
  const a = createCustomExercise(db, { name: 'Bench', measureType: 'weight_reps', primaryMuscle: 'pectoraux', equipment: 'barre' });
  const b = createCustomExercise(db, { name: 'Squat', measureType: 'weight_reps', primaryMuscle: 'quadriceps', equipment: 'barre' });
  return { db, a, b };
}

beforeEach(() => {
  useRoutineEditor.getState().reset();
});

describe('routine-editor draft', () => {
  test('add exercises creates blocks with 3 default sets', () => {
    const { db, a, b } = setup();
    const st = useRoutineEditor.getState();
    st.load(db, null);
    st.setTitle('Push');
    st.addExercises([a.id, b.id]);
    const draft = useRoutineEditor.getState().draft;
    expect(draft?.exercises.length).toBe(2);
    expect(draft?.exercises[0]?.sets.length).toBe(3);
    expect(draft?.exercises[0]?.sets[0]?.targetRepsMin).toBe(8);
    expect(draft?.exercises[0]?.sets[0]?.targetRepsMax).toBe(12);
    expect(draft?.dirty).toBe(true);
  });

  test('updateSet writes range and fixed targets by set id', () => {
    const { db, a, b } = setup();
    const st = useRoutineEditor.getState();
    st.load(db, null);
    st.addExercises([a.id, b.id]);
    const draft = useRoutineEditor.getState().draft;
    const first = draft?.exercises[0];
    const rangeId = first?.sets[0]?.id as string;
    const fixedId = first?.sets[1]?.id as string;
    st.updateSet(first?.localId as string, rangeId, { targetRepsMin: 8, targetRepsMax: 12, targetWeightKg: null });
    st.updateSet(first?.localId as string, fixedId, { targetRepsMin: 5, targetRepsMax: 5, targetWeightKg: 60 });
    const after = useRoutineEditor.getState().draft?.exercises[0];
    expect(after?.sets[0]?.targetRepsMax).toBe(12);
    expect(after?.sets[1]?.targetWeightKg).toBe(60);
    expect(after?.sets[1]?.targetRepsMin).toBe(5);
  });

  test('removeSet keeps at least one set and re-indexes positions', () => {
    const { db, a } = setup();
    const st = useRoutineEditor.getState();
    st.load(db, null);
    st.addExercises([a.id]);
    const first = useRoutineEditor.getState().draft?.exercises[0];
    const doomed = first?.sets[0]?.id as string;
    st.removeSet(first?.localId as string, doomed);
    const after = useRoutineEditor.getState().draft?.exercises[0];
    expect(after?.sets.length).toBe(2);
    expect(after?.sets.map((s) => s.position)).toEqual([0, 1]);
  });

  test('reorder and superset group blocks', () => {
    const { db, a, b } = setup();
    const st = useRoutineEditor.getState();
    st.load(db, null);
    st.addExercises([a.id, b.id]);
    const ids = (useRoutineEditor.getState().draft?.exercises ?? []).map((e) => e.localId);
    st.reorder([ids[1] as string, ids[0] as string]);
    expect(useRoutineEditor.getState().draft?.exercises[0]?.exerciseId).toBe(b.id);
    st.setSuperset(ids, 1);
    expect(useRoutineEditor.getState().draft?.exercises.every((e) => e.supersetGroup === 1)).toBe(true);
    const reordered = (useRoutineEditor.getState().draft?.exercises ?? []).map((e) => e.localId);
    st.setSuperset([reordered[0] as string], null);
    expect(useRoutineEditor.getState().draft?.exercises[0]?.supersetGroup).toBeNull();
  });

  test('save persists targets and reload round-trips them', () => {
    const { db, a, b } = setup();
    const st = useRoutineEditor.getState();
    st.load(db, null);
    st.setTitle('Push A');
    st.addExercises([a.id, b.id]);
    const first = useRoutineEditor.getState().draft?.exercises[0];
    const fixedId = first?.sets[0]?.id as string;
    st.updateSet(first?.localId as string, fixedId, { targetRepsMin: 5, targetRepsMax: 5, targetWeightKg: 60 });
    const id = st.save(db);
    const tree = getRoutine(db, id);
    expect(tree?.exercises.length).toBe(2);
    expect(tree?.exercises[0]?.sets[0]?.targetWeightKg).toBe(60);
    expect(tree?.exercises[0]?.sets[0]?.targetRepsMin).toBe(5);
    st.load(db, id);
    expect(useRoutineEditor.getState().draft?.title).toBe('Push A');
    expect(useRoutineEditor.getState().draft?.dirty).toBe(false);
  });
});
