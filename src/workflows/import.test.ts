// Journey 7 — moving in from another app: a Hevy or Strong CSV export becomes
// history, records included, and importing the same file twice changes nothing.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { releaseClock, resetWorld, world } from './harness';

const { buildIndex } = await import('@/catalog/index');
const { createCustomExercise, listCustomExercises } = await import('@/db/repo/exercises');
const { getLastImport, listImportMappings } = await import('@/db/repo/imports');
const { getBests } = await import('@/db/repo/records');
const { totals } = await import('@/db/repo/stats');
const { getWorkout, listWorkouts } = await import('@/db/repo/workouts');
const { lbToKg } = await import('@/domain/calc');
const { toWorkoutTrees } = await import('@/import/convert');
const { detectSourceFromText } = await import('@/import/detect');
const { parseHevy } = await import('@/import/hevy');
const { guessMeasureType, proposeMappings } = await import('@/import/mapping');
const { runImport } = await import('@/import/runner');
const { parseStrong } = await import('@/import/strong');

const fixture = (name: string) => readFileSync(join(import.meta.dir, '..', 'import', '__fixtures__', name), 'utf8');
const HEVY = fixture('hevy-3-workouts.csv');
const STRONG = fixture('strong-3-workouts.csv');

beforeEach(resetWorld);
afterAll(releaseClock);

/**
 * What the import wizard does: detect the source, parse, map the names it
 * recognises, create a custom exercise for each one it does not, import.
 */
async function importCsv(csv: string, fileName: string) {
  const source = detectSourceFromText(csv)!;
  const parsed = source === 'hevy' ? parseHevy(csv) : parseStrong(csv);
  const index = buildIndex(listCustomExercises(world.db), 'fr');
  const proposed = proposeMappings(parsed.foreignNames, index, listImportMappings(world.db));

  const mappings: Record<string, string> = { ...proposed.auto };
  for (const { name } of proposed.ambiguous) {
    const foreign = parsed.workouts.flatMap((w) => w.exercises).find((e) => e.foreignName === name)!;
    mappings[name] = createCustomExercise(world.db, {
      name,
      measureType: guessMeasureType(foreign),
      primaryMuscle: 'pectoraux',
      equipment: 'autre',
    }).id;
  }

  const notified: string[] = [];
  const result = await runImport(world.db, {
    trees: toWorkoutTrees(parsed, mappings),
    source,
    fileName,
    mappings,
    notify: { title: 'Import', body: (n) => `${n}` },
    notifyFn: async (_title, body) => {
      notified.push(body);
    },
  });
  return { parsed, proposed, mappings, result, notified };
}

describe('import a Hevy export', () => {
  test('three workouts land in the history with their sets, types and records', async () => {
    const { parsed, result, notified } = await importCsv(HEVY, 'hevy.csv');

    expect(parsed.warnings).toEqual([]);
    expect(result.imported).toBe(3);
    expect(result.skipped).toBe(0);
    expect(notified).toEqual(['3']);

    const history = listWorkouts(world.db);
    expect(history).toHaveLength(3);
    expect(history.every((w) => w.status === 'completed' && w.importSource === 'hevy' && w.visibility === 'private')).toBe(true);
    expect(totals(world.db).workouts).toBe(3);

    const push = getWorkout(world.db, history.find((w) => w.title === 'Push Day')!.id)!;
    const bench = push.exercises[0]!;
    expect(bench.sets.map((s) => [s.setType, s.weightKg, s.reps])).toEqual([
      ['W', 60, 10],
      ['N', 80, 8],
      ['N', 80, 7],
      ['F', 80, 5],
    ]);
    // The warm-up does not count: best weight is a working set.
    expect(getBests(world.db, bench.exerciseId).maxWeightKg).toBe(80);
  });

  test('importing the same file again adds nothing', async () => {
    await importCsv(HEVY, 'hevy.csv');
    const before = totals(world.db);

    const { result } = await importCsv(HEVY, 'hevy.csv');

    expect(result.imported).toBe(0);
    expect(result.skipped).toBe(3);
    expect(totals(world.db)).toEqual(before);
    expect(listWorkouts(world.db)).toHaveLength(3);
  });

  test('names decided once are reused: no second custom exercise for the same name', async () => {
    const first = await importCsv(HEVY, 'hevy.csv');
    const customsAfterFirst = listCustomExercises(world.db).length;
    expect(getLastImport(world.db)!.workoutCount).toBe(3);

    const second = await importCsv(HEVY, 'hevy.csv');

    expect(second.proposed.ambiguous).toEqual([]);
    expect(second.mappings).toEqual(first.mappings);
    expect(listCustomExercises(world.db)).toHaveLength(customsAfterFirst);
  });
});

describe('import a Strong export', () => {
  test('pounds become kilograms and set letters become set types', async () => {
    const { parsed, result } = await importCsv(STRONG, 'strong.csv');

    expect(parsed.source).toBe('strong');
    expect(result.imported).toBe(3);

    const push = getWorkout(world.db, listWorkouts(world.db).find((w) => w.title === 'Push Day')!.id)!;
    const sets = push.exercises[0]!.sets;
    expect(sets.map((s) => s.setType)).toEqual(['W', 'N', 'N', 'D']);
    expect(sets[1]!.weightKg).toBeCloseTo(lbToKg(185), 6);
    expect(sets[1]!.reps).toBe(8);
    // "1h 12m" in the file: the end is the start plus the duration.
    expect(push.endedAt! - push.startedAt).toBe(72 * 60_000);
  });

  test('a Hevy file and a Strong file of the same sessions are separate sources, both kept', async () => {
    await importCsv(HEVY, 'hevy.csv');
    const { result } = await importCsv(STRONG, 'strong.csv');
    expect(result.imported).toBe(3);
    expect(listWorkouts(world.db)).toHaveLength(6);
  });
});

describe('import alongside own history', () => {
  test('an import does not touch a workout logged in the app, and a live session survives it', async () => {
    await world.act().startEmpty();
    await world.act().addExercises(['developpe-couche-barre']);
    await world.act().toggleSet(world.workout()!.exercises[0]!.sets[0]!.id, { weightKg: 100, reps: 3 });
    const liveId = world.workout()!.id;

    await importCsv(HEVY, 'hevy.csv');

    expect(world.workout()!.id).toBe(liveId);
    await world.act().finish();
    expect(listWorkouts(world.db)).toHaveLength(4);
    expect(getBests(world.db, 'developpe-couche-barre').maxWeightKg).toBe(100);
  });

  test('an unreadable file is refused before anything is written', async () => {
    expect(detectSourceFromText('name,value\nfoo,1\n')).toBeNull();
    expect(listWorkouts(world.db)).toHaveLength(0);
  });
});
