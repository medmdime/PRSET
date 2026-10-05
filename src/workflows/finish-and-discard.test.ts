// Journey — ending a session: « Terminer » with sets left unvalidated, the
// dialog, the summary, the save; and « Abandonner ». What must be true: the
// summary opens once however the button is pressed, "validate all" validates
// before the summary and the workout is saved once; a discarded session is
// kept on disk as deleted, never in the history, and leaves no state behind.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { advance, releaseClock, resetWorld, T0, world } from './harness';

const { createRoutine, setRoutineExercises } = await import('@/db/repo/routines');
const { getActiveWorkout, getWorkout, listWorkouts } = await import('@/db/repo/workouts');
const { listRecords } = await import('@/db/repo/records');
const { totals } = await import('@/db/repo/stats');
const { __resetFinishFlowForTests, isSummaryOpen, runFinishFlow, setSummaryMounted } = await import('@/lib/finish-flow');
type UnvalidatedChoice = import('@/lib/finish-flow').UnvalidatedChoice;

const BENCH = 'developpe-couche-barre';
const DIPS = 'dips';
const SQUAT = 'squat-barre';

beforeEach(async () => {
  await resetWorld();
  __resetFinishFlowForTests();
});
afterAll(releaseClock);

/** A "Push" routine: bench 3 × 8 at 60 kg, dips 2 × 8–12. Five sets, none filled in. */
function createPush(): string {
  const routine = createRoutine(world.db, { title: 'Push' });
  setRoutineExercises(world.db, routine.id, [
    {
      exerciseId: BENCH,
      position: 0,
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

/** The screen side of the flow, faked: the dialog answers `choice`, the navigation is counted. */
function screen(choice: UnvalidatedChoice) {
  const seen = { asked: [] as number[], summaries: 0 };
  return {
    seen,
    deps: {
      ask: async (count: number) => {
        seen.asked.push(count);
        return choice;
      },
      openSummary: () => {
        seen.summaries += 1;
      },
    },
  };
}

/** Every row of a table, deleted ones included — what is really on disk. */
function rowsOnDisk(table: 'workouts' | 'workout_sets'): { id: string; deleted_at: number | null }[] {
  const client = (world.db as unknown as { $client: { query: (q: string) => { all: () => { id: string; deleted_at: number | null }[] } } }).$client;
  return client.query(`SELECT id, deleted_at FROM "${table}"`).all();
}

const allSets = () => world.workout()!.exercises.flatMap((e) => e.sets);

describe('finishing with unvalidated sets', () => {
  test('"validate all" validates before the summary, opens it once, and one workout is saved', async () => {
    await world.act().startFromRoutine(createPush());
    const workoutId = world.workout()!.id;
    // One set typed and validated, one typed only; the three others show their targets.
    const bench = world.workout()!.exercises[0]!;
    await world.act().toggleSet(bench.sets[0]!.id, { weightKg: 62.5, reps: 8 });
    await world.act().updateSet(bench.sets[1]!.id, { weightKg: 62.5, reps: 7 });
    advance({ minutes: 30 });

    const { seen, deps } = screen('validateAll');
    expect(await runFinishFlow(deps)).toBe('opened');

    // Asked once, about the four sets that are not validated; one summary.
    expect(seen.asked).toEqual([4]);
    expect(seen.summaries).toBe(1);
    // The session already shows them validated: the summary previews what will be saved.
    expect(allSets().map((s) => [s.weightKg, s.reps, s.completed])).toEqual([
      [62.5, 8, true],
      [62.5, 7, true],
      [60, 8, true],
      [null, 8, true],
      [null, 8, true],
    ]);
    expect(world.act().summaryDraft).not.toBeNull();
    // Still the active workout: nothing is finished until the summary is saved.
    expect(getActiveWorkout(world.db)!.id).toBe(workoutId);
    expect(getWorkout(world.db, workoutId)!.status).toBe('active');
    expect(totals(world.db).workouts).toBe(0);

    // « Enregistrer », pressed twice in the same frame (header button and dock button).
    const [first, second] = await Promise.all([world.act().finish(), world.act().finish()]);
    expect(second).toBe(first);
    expect(first.workout.id).toBe(workoutId);

    expect(world.workout()).toBeNull();
    expect(getActiveWorkout(world.db)).toBeNull();
    expect(listWorkouts(world.db).map((w) => w.id)).toEqual([workoutId]);
    expect(totals(world.db).workouts).toBe(1);
    const saved = getWorkout(world.db, workoutId)!;
    expect(saved.endedAt).toBe(T0 + 30 * 60_000);
    expect(saved.exercises.flatMap((e) => e.sets).every((s) => s.completed)).toBe(true);
    expect(saved.setCount).toBe(5);
  });

  test('pressing « Terminer » again while the dialog is up does nothing', async () => {
    await world.act().startFromRoutine(createPush());
    const seen = { asked: 0, summaries: 0 };
    let answer: (choice: UnvalidatedChoice) => void = () => {};
    const deps = {
      ask: (_count: number) => {
        seen.asked += 1;
        return new Promise<UnvalidatedChoice>((resolve) => {
          answer = resolve;
        });
      },
      openSummary: () => {
        seen.summaries += 1;
      },
    };

    const first = runFinishFlow(deps);
    // Three more presses while the first one waits (for its dialog, then on it).
    const extra = [runFinishFlow(deps), runFinishFlow(deps), runFinishFlow(deps)];
    expect(await Promise.all(extra)).toEqual(['ignored', 'ignored', 'ignored']);
    while (seen.asked === 0) await Promise.resolve();
    answer('validateAll');

    expect(await first).toBe('opened');
    expect(seen.asked).toBe(1);
    expect(seen.summaries).toBe(1);
  });

  test('while the summary is open, « Terminer » does not open another one', async () => {
    await world.act().startFromRoutine(createPush());
    const { seen, deps } = screen('validateAll');
    expect(await runFinishFlow(deps)).toBe('opened');

    // Asked for, not mounted yet: already counted as open.
    expect(isSummaryOpen()).toBe(true);
    expect(await runFinishFlow(deps)).toBe('ignored');
    // The screen is there.
    setSummaryMounted(true);
    advance({ minutes: 5 });
    expect(await runFinishFlow(deps)).toBe('ignored');
    expect(seen.summaries).toBe(1);

    // Back from the summary to the session: « Terminer » works again, and
    // does not ask a second time — the sets were validated the first time.
    setSummaryMounted(false);
    expect(await runFinishFlow(deps)).toBe('opened');
    expect(seen.asked).toEqual([5]);
    expect(seen.summaries).toBe(2);
  });

  test('a summary that never appears does not lock « Terminer » for good', async () => {
    await world.act().startFromRoutine(createPush());
    const { seen, deps } = screen('validateAll');
    expect(await runFinishFlow(deps)).toBe('opened');
    // The screen never reported in (navigation refused): after a moment the button works again.
    advance({ seconds: 2 });
    expect(isSummaryOpen()).toBe(false);
    expect(await runFinishFlow(deps)).toBe('opened');
    expect(seen.summaries).toBe(2);
  });

  test('"continue the workout" changes nothing and opens nothing', async () => {
    await world.act().startFromRoutine(createPush());
    const { seen, deps } = screen('continue');
    expect(await runFinishFlow(deps)).toBe('cancelled');
    expect(seen.asked).toEqual([5]);
    expect(seen.summaries).toBe(0);
    expect(allSets().every((s) => !s.completed)).toBe(true);
    expect(world.act().summaryDraft).toBeNull();
    // And the button is free again.
    expect(await runFinishFlow(deps)).toBe('cancelled');
  });

  test('"remove them" keeps the rows until the save, then drops them', async () => {
    await world.act().startFromRoutine(createPush());
    const workoutId = world.workout()!.id;
    await world.act().toggleSet(world.workout()!.exercises[0]!.sets[0]!.id, { weightKg: 60, reps: 8 });

    const { seen, deps } = screen('removeThem');
    expect(await runFinishFlow(deps)).toBe('opened');
    expect(seen.asked).toEqual([4]);
    // Going back from the summary would still show the five rows.
    expect(allSets()).toHaveLength(5);

    await world.act().finish();
    const saved = getWorkout(world.db, workoutId)!;
    expect(saved.exercises.flatMap((e) => e.sets).map((s) => [s.weightKg, s.reps, s.completed])).toEqual([[60, 8, true]]);
    // Dropped is not erased: the four rows are still on disk, marked deleted.
    const disk = rowsOnDisk('workout_sets');
    expect(disk).toHaveLength(5);
    expect(disk.filter((r) => r.deleted_at != null)).toHaveLength(4);
  });

  test('blank rows are not "unvalidated sets": they are not counted, and not saved', async () => {
    // An empty workout has no target and, the first time, no previous performance.
    await world.act().startEmpty();
    await world.act().addExercises([BENCH, SQUAT]);
    const workoutId = world.workout()!.id;
    const bench = world.workout()!.exercises[0]!;
    await world.act().toggleSet(bench.sets[0]!.id, { weightKg: 50, reps: 10 });
    await world.act().addSet(bench.id);
    // Second bench row: typed, not validated. Squat row: never touched.
    await world.act().updateSet(world.workout()!.exercises[0]!.sets[1]!.id, { weightKg: 55, reps: 8 });
    expect(await world.act().countUnvalidated()).toBe(1);

    // Validate the typed one by hand: only the blank squat row is left.
    await world.act().toggleSet(world.workout()!.exercises[0]!.sets[1]!.id);
    expect(await world.act().countUnvalidated()).toBe(0);

    const { seen, deps } = screen('continue');
    expect(await runFinishFlow(deps)).toBe('opened');
    // No dialog for a row with nothing in it.
    expect(seen.asked).toEqual([]);
    expect(seen.summaries).toBe(1);

    await world.act().finish();
    const saved = getWorkout(world.db, workoutId)!;
    expect(saved.exercises[0]!.sets).toHaveLength(2);
    expect(saved.exercises[1]!.sets).toHaveLength(0);
    expect(saved.setCount).toBe(2);
  });

  test('"validate all" removes a row that has nothing to validate', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH, SQUAT]);
    await world.act().updateSet(world.workout()!.exercises[0]!.sets[0]!.id, { weightKg: 50, reps: 10 });

    const { seen, deps } = screen('validateAll');
    expect(await runFinishFlow(deps)).toBe('opened');
    expect(seen.asked).toEqual([1]);
    expect(world.workout()!.exercises.map((e) => e.sets.map((s) => [s.weightKg, s.reps, s.completed]))).toEqual([[[50, 10, true]], []]);
  });

  test('without a workout the flow does nothing', async () => {
    const { seen, deps } = screen('validateAll');
    expect(await runFinishFlow(deps)).toBe('ignored');
    expect(seen).toEqual({ asked: [], summaries: 0 });
  });

  test('editing a saved workout: "validate all" works on the draft, nothing is written before the save', async () => {
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    await world.act().toggleSet(world.workout()!.exercises[0]!.sets[0]!.id, { weightKg: 60, reps: 10 });
    const { workout: saved } = await world.act().finish();

    await world.act().loadForEdit(saved.id);
    const block = world.workout()!.exercises[0]!;
    await world.act().addSet(block.id);
    await world.act().updateSet(world.workout()!.exercises[0]!.sets[1]!.id, { weightKg: 65, reps: 6 });

    const { seen, deps } = screen('validateAll');
    expect(await runFinishFlow(deps)).toBe('opened');
    expect(seen.asked).toEqual([1]);
    expect(world.workout()!.exercises[0]!.sets.map((s) => [s.weightKg, s.reps, s.completed])).toEqual([
      [60, 10, true],
      [65, 6, true],
    ]);
    // The draft is in memory: the stored workout still has its one set.
    expect(getWorkout(world.db, saved.id)!.exercises[0]!.sets).toHaveLength(1);

    await world.act().saveEdit();
    expect(getWorkout(world.db, saved.id)!.exercises[0]!.sets.map((s) => [s.weightKg, s.reps, s.completed])).toEqual([
      [60, 10, true],
      [65, 6, true],
    ]);
  });
});

describe('discarding a session', () => {
  test('abandon: nothing in the history, the rows kept as deleted, no state left behind', async () => {
    await world.act().startFromRoutine(createPush());
    const workoutId = world.workout()!.id;
    const bench = world.workout()!.exercises[0]!;
    await world.act().toggleSet(bench.sets[0]!.id, { weightKg: 100, reps: 5 });
    await world.timer().onSetCompleted(bench.id, 1);
    // The summary had been opened, then left.
    const { deps } = screen('removeThem');
    await runFinishFlow(deps);
    expect(world.act().summaryDraft).not.toBeNull();
    expect(world.act().finishOptions).not.toBeNull();

    await world.act().abandon();

    // No session, in memory or on disk.
    expect(world.workout()).toBeNull();
    expect(getActiveWorkout(world.db)).toBeNull();
    expect(world.act().mode).toBe('live');
    expect(world.act().summaryDraft).toBeNull();
    expect(world.act().finishOptions).toBeNull();
    expect(world.act().targets).toEqual({});
    expect(world.timer().active).toBeNull();
    // Not in the history, no record, no totals.
    expect(listWorkouts(world.db)).toHaveLength(0);
    expect(listRecords(world.db, { exerciseId: BENCH })).toHaveLength(0);
    expect(totals(world.db).workouts).toBe(0);
    // Soft delete: the workout and its five sets are still on disk, marked deleted.
    expect(rowsOnDisk('workouts')).toEqual([{ id: workoutId, deleted_at: expect.any(Number) as unknown as number }]);
    const sets = rowsOnDisk('workout_sets');
    expect(sets).toHaveLength(5);
    expect(sets.every((r) => r.deleted_at != null)).toBe(true);

    // Abandoning twice (menu, then the button at the end of the list) is harmless.
    await world.act().abandon();
    expect(rowsOnDisk('workouts')).toHaveLength(1);

    // And the next session starts clean.
    await world.act().startEmpty();
    expect(world.act().mode).toBe('live');
    expect(world.workout()!.id).not.toBe(workoutId);
  });

  test('abandoning a past workout does not leave the next one in past mode', async () => {
    await world.act().startPast({ title: 'Hier', startedAt: T0 - 24 * 3600_000 });
    expect(world.act().mode).toBe('past');
    await world.act().abandon();
    expect(world.act().mode).toBe('live');
  });
});

describe('logging a past workout', () => {
  test('the workout is saved at the chosen date, one hour long unless changed', async () => {
    const chosen = new Date(2026, 0, 2, 7, 30, 0).getTime(); // three days before T0
    await world.act().startPast({ title: 'Séance passée', startedAt: chosen });
    const workoutId = world.workout()!.id;
    expect(world.act().mode).toBe('past');
    expect(world.workout()!.startedAt).toBe(chosen);

    await world.act().addExercises([BENCH]);
    await world.act().toggleSet(world.workout()!.exercises[0]!.sets[0]!.id, { weightKg: 60, reps: 10 });

    const { deps } = screen('validateAll');
    expect(await runFinishFlow(deps)).toBe('opened');
    // The summary proposes the chosen start and an end one hour later — not "now".
    expect(world.act().summaryDraft!.startedAt).toBe(chosen);
    expect(world.act().summaryDraft!.endedAt).toBe(chosen + 3_600_000);

    const { workout: saved } = await world.act().finish();
    expect(saved.id).toBe(workoutId);
    expect(saved.startedAt).toBe(chosen);
    expect(saved.endedAt).toBe(chosen + 3_600_000);
    expect(world.act().mode).toBe('live');
    expect(listWorkouts(world.db).map((w) => [w.id, w.startedAt])).toEqual([[workoutId, chosen]]);
    expect(totals(world.db).durationS).toBe(3600);
  });

  test('a past workout that started less than an hour ago never ends in the future', async () => {
    await world.act().startPast({ title: 'Ce matin', startedAt: T0 - 20 * 60_000 });
    world.act().prepareSummary();
    expect(world.act().summaryDraft!.endedAt).toBe(T0);
  });
});
