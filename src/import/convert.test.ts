// Converter + runner tests on a real database (ticket T-071, criteria 4-6).
// Uses `createTestDb` + `insertCompletedWorkout`: trees land in History with
// `importSource` set and `visibility: 'private'`, records are recomputed,
// manual mappings persist in `imports.mappings`, and a second run of the
// same fixture imports nothing (dedupe via `importedWorkoutExists`).

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildIndex } from '@/catalog/index';
import { createTestDb } from '@/db/test-db';
import { createCustomExercise, listCustomExercises } from '@/db/repo/exercises';
import { listImportMappings } from '@/db/repo/imports';
import { insertCompletedWorkout, listWorkouts } from '@/db/repo/workouts';
import { personalRecords } from '@/db/schema';
import { eq } from 'drizzle-orm';

import { toWorkoutTrees } from './convert';
import { parseHevy } from './hevy';
import { proposeMappings } from './mapping';
import { runImport } from './runner';
import type { MappingDecisions } from './types';

const csv = readFileSync(join(import.meta.dir, '__fixtures__', 'hevy-3-workouts.csv'), 'utf8');

function setup() {
  const db = createTestDb();
  const index = buildIndex([]);
  const parsed = parseHevy(csv);
  const { auto } = proposeMappings(parsed.foreignNames, index);
  const custom = createCustomExercise(db, {
    name: 'Sandbag Carry',
    measureType: 'duration',
    primaryMuscle: 'corps_entier',
    equipment: 'autre',
  });
  const decisions: MappingDecisions = { ...auto, 'Sandbag Carry': custom.id };
  return { db, parsed, decisions, sandbagId: custom.id };
}

describe('toWorkoutTrees', () => {
  test('3 trees, private, attributed, positions 1..n in file order', () => {
    const { parsed, decisions, sandbagId } = setup();
    const trees = toWorkoutTrees(parsed, decisions);
    expect(trees).toHaveLength(3);
    expect(trees.map((t) => t.workout.title)).toEqual(['Push Day', 'Pull Day', 'Leg Day']);
    for (const t of trees) {
      expect(t.workout.importSource).toBe('hevy');
      expect(t.workout.visibility).toBe('private');
    }
    const push = trees[0]!;
    expect(push.exercises.map((e) => e.exerciseId)).toEqual([
      'developpe-couche-barre',
      'developpe-incline-halteres',
      'woodchop-poulie',
      sandbagId,
    ]);
    expect(push.exercises[0]!.sets.map((s) => s.position)).toEqual([0, 1, 2, 3]);
    expect(push.exercises[0]!.sets.map((s) => s.setType)).toEqual(['W', 'N', 'N', 'F']);
    expect(push.exercises[0]!.sets.every((s) => s.completed)).toBe(true);
    // Superset groups survive the conversion (Pull Day pair).
    const pull = trees[1]!;
    expect(pull.exercises.map((e) => e.supersetGroup)).toEqual([null, null, 1, 1]);
  });

  test('unresolved names are skipped; a fully unmapped workout is dropped', () => {
    const { parsed } = setup();
    expect(toWorkoutTrees(parsed, {})).toEqual([]);
    const partial: MappingDecisions = { 'Bench Press (Barbell)': 'developpe-couche-barre' };
    const trees = toWorkoutTrees(parsed, partial);
    expect(trees).toHaveLength(1);
    expect(trees[0]!.exercises).toHaveLength(1);
  });

  test('insertCompletedWorkout stores a tree as completed/private with aggregates', () => {
    const db = createTestDb();
    const parsed = parseHevy(csv);
    const trees = toWorkoutTrees(parsed, { 'Bench Press (Barbell)': 'developpe-couche-barre' });
    const saved = insertCompletedWorkout(db, trees[0]!);
    expect(saved.status).toBe('completed');
    expect(saved.visibility).toBe('private');
    expect(saved.importSource).toBe('hevy');
    // W 60×10 excluded: 80×8 + 80×7 + 80×5.
    expect(saved.volumeKg).toBe(1600);
    expect(saved.setCount).toBe(3);
  });
});

describe('runImport end to end', () => {
  test('imports once, recomputes records, notifies, dedupes the second run', async () => {
    const { db, parsed, decisions, sandbagId } = setup();
    const trees = toWorkoutTrees(parsed, decisions);
    const seen: { title: string; body: string }[] = [];

    const first = await runImport(db, {
      trees,
      source: 'hevy',
      fileName: 'hevy-3-workouts.csv',
      mappings: Object.fromEntries(Object.entries(decisions).filter(([, v]) => typeof v === 'string')) as Record<string, string>,
      notify: { title: 'Import terminé', body: (n) => `${n} séances importées` },
      notifyFn: async (title, body) => {
        seen.push({ title, body });
      },
    });
    expect(first.imported).toBe(3);
    expect(first.skipped).toBe(0);
    expect(seen).toEqual([{ title: 'Import terminé', body: '3 séances importées' }]);

    // History shows completed private imports with cached aggregates.
    const history = listWorkouts(db);
    expect(history).toHaveLength(3);
    for (const w of history) {
      expect(w.status).toBe('completed');
      expect(w.visibility).toBe('private');
      expect(w.importSource).toBe('hevy');
    }
    const push = history.find((w) => w.title === 'Push Day')!;
    // Bench 80×8 + 80×7 + 80×5, incline 24×10 + 24×9 + 20×12, woodchop 15×12 ×2.
    expect(push.volumeKg).toBe(1600 + 696 + 360);
    expect(push.setCount).toBe(10);

    // Records reflect the import (bench max_weight 80).
    const prs = db.select().from(personalRecords).where(eq(personalRecords.exerciseId, 'developpe-couche-barre')).all();
    expect(prs.length).toBeGreaterThan(0);
    expect(prs.some((r) => r.kind === 'max_weight' && r.value === 80)).toBe(true);

    // Manual mappings persist and are reused as a first lookup (the screen
    // rebuilds the unified index with custom exercises, so the id resolves).
    const prior = listImportMappings(db);
    expect(prior['Sandbag Carry']).toBe(sandbagId);
    const again = proposeMappings(parsed.foreignNames, buildIndex(listCustomExercises(db)), prior);
    expect(again.ambiguous.map((a) => a.name)).toEqual([]);

    // Re-importing the same file imports nothing.
    const second = await runImport(db, { trees, source: 'hevy', notifyFn: async () => {} });
    expect(second.imported).toBe(0);
    expect(second.skipped).toBe(3);
    expect(listWorkouts(db)).toHaveLength(3);
  });

  test('progress callbacks fire per chunk', async () => {
    const { db, parsed, decisions } = setup();
    const progress: [number, number][] = [];
    await runImport(db, {
      trees: toWorkoutTrees(parsed, decisions),
      source: 'hevy',
      onProgress: (done, total) => progress.push([done, total]),
      notifyFn: async () => {},
    });
    expect(progress).toEqual([[3, 3]]);
  });
});
