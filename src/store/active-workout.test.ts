// H-015: deleting an exercise or a set inside a session must not crash.
// Store-level regression tests: removing the exercise that owns the focused
// field, the exercise with a running rest timer, the last set of an exercise
// (removeSet), and a set/exercise while a debounced write is pending — none
// may throw, and the DB state matches after flush. Pure-TS suite: the store
// resolves its database through `__setStoreDbForTests` (same pattern as
// `__setSyncDeps`) because `@/db/client` is native-only; the rest timer is a
// minimal zustand fake (the real one needs notifications) asserting `skip()`
// is invoked exactly when its exercise is removed.

import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { create } from 'zustand';

mock.module('react-native', () => ({
  Platform: { OS: 'ios' },
  AppState: { addEventListener: () => ({ remove: () => {} }) },
}));
mock.module('expo-localization', () => ({ getLocales: () => [{ languageCode: 'fr' }] }));

interface FakeTimerState {
  active: {
    endsAt: number;
    totalS: number;
    workoutExerciseId: string;
    exerciseId: string;
    setNumber: number;
    notifId: string | null;
    startedAt: number;
  } | null;
  skip: () => Promise<void>;
}

mock.module('@/store/timer', () => ({
  useTimer: create<FakeTimerState>((set) => ({
    active: null,
    skip: async () => set({ active: null }),
  })),
}));

const { createTestDb } = await import('@/db/test-db');
const testDb = createTestDb();

const { createCustomExercise } = await import('@/db/repo/exercises');
const { abandonWorkout, getActiveWorkout } = await import('@/db/repo/workouts');
const { initI18n } = await import('@/i18n');

initI18n('fr');

const { __setStoreDbForTests, flushPendingSetWrites, useActiveWorkout } = await import('./active-workout');
const { useLoggerUi } = await import('@/store/logger-ui');
const { useTimer } = await import('@/store/timer');

beforeEach(async () => {
  __setStoreDbForTests(testDb);
  await flushPendingSetWrites();
  const live = getActiveWorkout(testDb);
  if (live) abandonWorkout(testDb, live.id);
  useActiveWorkout.setState({
    workout: null,
    mode: 'live',
    editWorkoutId: null,
    frozenDurationS: 0,
    targets: {},
    restOverrides: {},
    summaryDraft: null,
    finishOptions: null,
    lastRemovedExerciseId: null,
  });
  useLoggerUi.setState({ focusedField: null, draft: '', supersetPick: null });
  useTimer.setState({ active: null });
});

afterEach(() => {
  __setStoreDbForTests(null);
});

async function startTwoExerciseSession() {
  const a = createCustomExercise(testDb, { name: 'Bench H015', measureType: 'weight_reps', primaryMuscle: 'pectoraux', equipment: 'barre' });
  const b = createCustomExercise(testDb, { name: 'Squat H015', measureType: 'weight_reps', primaryMuscle: 'quadriceps', equipment: 'barre' });
  await useActiveWorkout.getState().startEmpty();
  await useActiveWorkout.getState().addExercises([a.id, b.id]);
  const w = useActiveWorkout.getState().workout;
  if (!w) throw new Error('No workout started');
  return { w };
}

describe('H-015 delete paths', () => {
  test('removeExercise on the exercise owning the focused field blurs focus and matches DB', async () => {
    const { w } = await startTwoExerciseSession();
    const doomed = w.exercises[0]!;
    const setId = doomed.sets[0]!.id;
    useLoggerUi.getState().setFocus({ setId, field: 'weight' });
    expect(useLoggerUi.getState().focusedField?.setId).toBe(setId);
    await useActiveWorkout.getState().removeExercise(doomed.id);
    expect(useLoggerUi.getState().focusedField).toBeNull();
    const after = useActiveWorkout.getState().workout!;
    expect(after.exercises.some((e) => e.id === doomed.id)).toBe(false);
    const dbTree = getActiveWorkout(testDb)!;
    expect(dbTree.exercises.map((e) => e.id)).toEqual(after.exercises.map((e) => e.id));
  });

  test('removeExercise on the exercise with a running rest timer ends that timer only', async () => {
    const { w } = await startTwoExerciseSession();
    const doomed = w.exercises[0]!;
    const other = w.exercises[1]!;
    useTimer.setState({
      active: {
        endsAt: Date.now() + 60_000,
        totalS: 90,
        workoutExerciseId: doomed.id,
        exerciseId: doomed.exerciseId,
        setNumber: 1,
        notifId: null,
        startedAt: Date.now(),
      },
    });
    await useActiveWorkout.getState().removeExercise(doomed.id);
    expect(useTimer.getState().active).toBeNull();
    useTimer.setState({
      active: {
        endsAt: Date.now() + 60_000,
        totalS: 90,
        workoutExerciseId: other.id,
        exerciseId: other.exerciseId,
        setNumber: 1,
        notifId: null,
        startedAt: Date.now(),
      },
    });
    // Removing an already-gone id is a no-op that must not touch the timer.
    await useActiveWorkout.getState().removeExercise(doomed.id);
    expect(useTimer.getState().active?.workoutExerciseId).toBe(other.id);
  });

  test('removeSet deleting the last set of an exercise leaves an empty block without throwing', async () => {
    const { w } = await startTwoExerciseSession();
    const block = w.exercises[0]!;
    expect(block.sets.length).toBe(1);
    await useActiveWorkout.getState().deleteSet(block.sets[0]!.id);
    const after = useActiveWorkout.getState().workout!;
    expect(after.exercises.find((e) => e.id === block.id)?.sets.length).toBe(0);
    await useActiveWorkout.getState().addSet(block.id);
    const grown = useActiveWorkout.getState().workout!;
    expect(grown.exercises.find((e) => e.id === block.id)?.sets.length).toBe(1);
    const dbTree = getActiveWorkout(testDb)!;
    expect(dbTree.exercises.find((e) => e.id === block.id)?.sets.length).toBe(1);
  });

  test('removeSet while a debounced write is pending discards it and DB matches after flush', async () => {
    const { w } = await startTwoExerciseSession();
    const blockId = w.exercises[0]!.id;
    const targetId = w.exercises[0]!.sets[0]!.id;
    await useActiveWorkout.getState().updateSet(targetId, { weightKg: 80 });
    await useActiveWorkout.getState().deleteSet(targetId);
    await flushPendingSetWrites();
    const after = useActiveWorkout.getState().workout!;
    expect(after.exercises.find((e) => e.id === blockId)?.sets.some((s) => s.id === targetId)).toBe(false);
    const dbTree = getActiveWorkout(testDb)!;
    expect(dbTree.exercises.find((e) => e.id === blockId)?.sets.some((s) => s.id === targetId)).toBe(false);
  });

  test('removeExercise while a debounced write is pending drops the queued write', async () => {
    const { w } = await startTwoExerciseSession();
    const doomed = w.exercises[0]!;
    await useActiveWorkout.getState().updateSet(doomed.sets[0]!.id, { reps: 10 });
    await useActiveWorkout.getState().removeExercise(doomed.id);
    await flushPendingSetWrites();
    const after = useActiveWorkout.getState().workout!;
    const dbTree = getActiveWorkout(testDb)!;
    expect(after.exercises.some((e) => e.id === doomed.id)).toBe(false);
    expect(dbTree.exercises.map((e) => e.id)).toEqual(after.exercises.map((e) => e.id));
  });

  test('removeSet on the focused set blurs focus; removeExercise trims the superset pick', async () => {
    const { w } = await startTwoExerciseSession();
    const first = w.exercises[0]!;
    const second = w.exercises[1]!;
    useLoggerUi.getState().setFocus({ setId: first.sets[0]!.id, field: 'reps' });
    await useActiveWorkout.getState().deleteSet(first.sets[0]!.id);
    expect(useLoggerUi.getState().focusedField).toBeNull();
    useLoggerUi.getState().startSupersetPick(first.id);
    useLoggerUi.getState().toggleSupersetPick(second.id);
    await useActiveWorkout.getState().removeExercise(second.id);
    expect(useLoggerUi.getState().supersetPick).toEqual({ sourceId: first.id, selected: [] });
    await useActiveWorkout.getState().removeExercise(first.id);
    expect(useLoggerUi.getState().supersetPick).toBeNull();
  });
});
