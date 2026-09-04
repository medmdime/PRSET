// Mapping tests on the unified catalogue index (ticket T-071, criteria 1+6).
//
// Drift note (2026-09-04, verified against src/catalog/catalog.json): the
// ticket text assumes "Bench Press" is ambiguous and "Cable Woodchopper" is
// unknown, but T-044 shipped exact aliases for both — `developpe-couche-barre`
// lists "bench press" in its `a` variants and `woodchop-poulie` lists
// "cable woodchopper". With the specified algorithm (`autoMap`, same
// normalisation as the search) both therefore auto-map, correctly: removing
// those aliases would degrade search for real users, so the fixtures use
// genuinely unmapped names instead — "Sandbag Carry" (no candidate at all)
// and "Front Squat" (two same-tier candidates). The structure the ticket
// wants — one unresolved name plus one ambiguous name — is asserted below
// with those names.

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildIndex } from '@/catalog/index';
import type { ExerciseView } from '@/catalog/types';

import { parseHevy } from './hevy';
import { guessMeasureType, proposeMappings, visibleChips } from './mapping';
import { parseStrong } from './strong';
import type { ImportedExercise } from './types';

const index = buildIndex([]);
const hevyNames = parseHevy(readFileSync(join(import.meta.dir, '__fixtures__', 'hevy-3-workouts.csv'), 'utf8')).foreignNames;
const strongNames = parseStrong(readFileSync(join(import.meta.dir, '__fixtures__', 'strong-3-workouts.csv'), 'utf8')).foreignNames;

describe('proposeMappings on fixtures', () => {
  test('hevy: 10 auto, exactly one unresolved name (Sandbag Carry, no suggestions)', () => {
    const { auto, ambiguous } = proposeMappings(hevyNames, index);
    expect(auto['Bench Press (Barbell)']).toBe('developpe-couche-barre');
    expect(auto['Cable Woodchopper']).toBe('woodchop-poulie');
    expect(auto['Running (Treadmill)']).toBe('course-tapis');
    expect(Object.keys(auto)).toHaveLength(10);
    expect(ambiguous.map((a) => a.name)).toEqual(['Sandbag Carry']);
    expect(ambiguous[0]!.suggestions).toEqual([]);
  });

  test('strong: 7 auto, exactly one ambiguous name (Front Squat, 2 suggestions)', () => {
    const { auto, ambiguous } = proposeMappings(strongNames, index);
    expect(auto['Bench Press (Barbell)']).toBe('developpe-couche-barre');
    expect(Object.keys(auto)).toHaveLength(7);
    expect(ambiguous.map((a) => a.name)).toEqual(['Front Squat']);
    const suggestions = ambiguous[0]!.suggestions.map((s) => s.id).sort();
    expect(suggestions).toEqual(['extra-squat-avant-barre', 'squat-avant']);
  });

  test('combined: one unresolved plus one ambiguous, nothing else manual', () => {
    const { auto, ambiguous } = proposeMappings([...hevyNames, ...strongNames], index);
    expect(ambiguous.map((a) => a.name).sort()).toEqual(['Front Squat', 'Sandbag Carry']);
    expect(auto['Sandbag Carry']).toBeUndefined();
    expect(auto['Front Squat']).toBeUndefined();
  });

  test('duplicate foreign names are proposed once', () => {
    const { auto, ambiguous } = proposeMappings(['Sandbag Carry', 'Sandbag Carry'], index);
    expect(ambiguous).toHaveLength(1);
    expect(auto).toEqual({});
  });
});

describe('prior mappings (imports.mappings reuse, criterion 6)', () => {
  test('a decided mapping wins as a first lookup', () => {
    const { auto, ambiguous } = proposeMappings(['Sandbag Carry'], index, { 'Sandbag Carry': 'squat-barre' });
    expect(auto['Sandbag Carry']).toBe('squat-barre');
    expect(ambiguous).toEqual([]);
  });

  test('a stale prior id falls through to the normal rule', () => {
    const { auto, ambiguous } = proposeMappings(['Sandbag Carry'], index, { 'Sandbag Carry': 'deleted-id' });
    expect(auto).toEqual({});
    expect(ambiguous.map((a) => a.name)).toEqual(['Sandbag Carry']);
  });
});

describe('ambiguity rule on a synthetic index', () => {
  const tiny = [
    { id: 'a', q: 'foo bar', qx: 'x|y' },
    { id: 'b', q: 'foo baz', qx: 'x|z' },
  ] as ExerciseView[];

  test('same-tier tie → ambiguous with both suggestions', () => {
    const { auto, ambiguous } = proposeMappings(['foo'], tiny);
    expect(auto).toEqual({});
    expect(ambiguous).toHaveLength(1);
    expect(ambiguous[0]!.suggestions.map((s) => s.id).sort()).toEqual(['a', 'b']);
  });

  test('single confident match → auto', () => {
    const { auto, ambiguous } = proposeMappings(['foo bar'], tiny);
    expect(auto).toEqual({ 'foo bar': 'a' });
    expect(ambiguous).toEqual([]);
  });
});

describe('visibleChips (I4 chips under the suggestion line)', () => {
  const suggestions = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  test('excludes the chosen suggestion and caps at 2', () => {
    expect(visibleChips(suggestions, 'a').map((s) => s.id)).toEqual(['b', 'c']);
    expect(visibleChips(suggestions, null).map((s) => s.id)).toEqual(['a', 'b']);
    expect(visibleChips(suggestions, 'z').map((s) => s.id)).toEqual(['a', 'b']);
    expect(visibleChips([], 'a')).toEqual([]);
  });
});

describe('guessMeasureType', () => {
  const ex = (sets: ImportedExercise['sets']): ImportedExercise => ({ foreignName: 'X', note: null, supersetGroup: null, sets });
  const empty = { setType: 'N' as const, weightKg: null, reps: null, durationS: null, distanceM: null, rpe: null };
  test('distance → cardio, duration → duration, unloaded → reps, loaded → weight_reps', () => {
    expect(guessMeasureType(ex([{ ...empty, distanceM: 2000, durationS: 600 }]))).toBe('cardio');
    expect(guessMeasureType(ex([{ ...empty, durationS: 60 }]))).toBe('duration');
    expect(guessMeasureType(ex([{ ...empty, reps: 10 }]))).toBe('reps');
    expect(guessMeasureType(ex([{ ...empty, weightKg: 80, reps: 8 }]))).toBe('weight_reps');
  });
});
