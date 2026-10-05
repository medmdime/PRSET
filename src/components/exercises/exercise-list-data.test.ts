import { describe, expect, test } from 'bun:test';

import type { ExerciseView } from '@/catalog/types';

import { buildExerciseListItems, exerciseSortKey, sectionLetter, sortAlpha, sortByUsage } from './exercise-list-data';

function view(id: string, name: string): ExerciseView {
  return {
    id,
    name,
    nameEn: null,
    measureType: 'weight_reps',
    primaryMuscle: 'chest',
    secondaryMuscles: [],
    equipment: 'barbell',
    barKg: null,
    isCustom: false,
    archived: false,
    media: null,
    i18n: { names: {}, steps: {} },
    q: '',
    qx: '',
  } as unknown as ExerciseView;
}

describe('exerciseSortKey / sectionLetter', () => {
  test('accents are dropped and case ignored', () => {
    expect(exerciseSortKey('  Écarté couché')).toBe('ecarte couche');
    expect(sectionLetter('Écarté couché')).toBe('E');
    expect(sectionLetter('abdos')).toBe('A');
  });

  test('digits, symbols and empty names fall under #', () => {
    expect(sectionLetter('21s biceps')).toBe('#');
    expect(sectionLetter('(test)')).toBe('#');
    expect(sectionLetter('')).toBe('#');
  });
});

describe('sortAlpha', () => {
  test('sorts without accents and keeps the source order on ties', () => {
    const index = [view('1', 'Squat'), view('2', 'écarté'), view('3', 'Dips'), view('4', 'Ecarte')];
    expect(sortAlpha(index).map((v) => v.id)).toEqual(['3', '2', '4', '1']);
  });

  test('does not mutate the index and reuses the result for the same index', () => {
    const index = [view('1', 'B'), view('2', 'A')];
    const sorted = sortAlpha(index);
    expect(index.map((v) => v.id)).toEqual(['1', '2']);
    expect(sortAlpha(index)).toBe(sorted);
  });
});

describe('sortByUsage', () => {
  test('highest score first, unknown ids last in their incoming order', () => {
    const views = [view('a', 'A'), view('b', 'B'), view('c', 'C'), view('d', 'D')];
    expect(sortByUsage(views, { c: 5, b: 2 }).map((v) => v.id)).toEqual(['c', 'b', 'a', 'd']);
  });
});

describe('buildExerciseListItems', () => {
  const sorted = [view('1', 'Abdos'), view('2', 'Ässis'), view('3', 'Banc')];

  test('flat when not sectioned', () => {
    expect(buildExerciseListItems(sorted, false).map((i) => i.key)).toEqual(['1', '2', '3']);
  });

  test('one letter header per run of names', () => {
    const items = buildExerciseListItems(sorted, true);
    expect(items.map((i) => (i.type === 'header' ? `[${i.letter}]` : i.view.id))).toEqual(['[A]', '1', '2', '[B]', '3']);
  });

  test('keys stay unique when a letter comes back', () => {
    const items = buildExerciseListItems([view('1', 'A'), view('2', 'B'), view('3', 'A')], true);
    const keys = items.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
