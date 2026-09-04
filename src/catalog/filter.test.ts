import { describe, expect, test } from 'bun:test';

import { applyFilters } from './filter';
import type { ExerciseView } from './types';

function view(over: Partial<ExerciseView>): ExerciseView {
  return {
    id: over.id ?? 'id',
    name: over.name ?? 'Test',
    nameEn: over.nameEn ?? null,
    measureType: over.measureType ?? 'weight_reps',
    primaryMuscle: over.primaryMuscle ?? 'pectoraux',
    secondaryMuscles: over.secondaryMuscles ?? [],
    equipment: over.equipment ?? 'barre',
    barKg: over.barKg ?? null,
    isCustom: over.isCustom ?? false,
    archived: over.archived ?? false,
    media: over.media ?? null,
    i18n: over.i18n ?? { names: {}, steps: {} },
    q: over.q ?? 'test',
    qx: over.qx ?? 'test',
  };
}

describe('applyFilters', () => {
  test('muscle filter', () => {
    const idx = [view({ primaryMuscle: 'pectoraux' }), view({ primaryMuscle: 'dos' })];
    expect(applyFilters(idx, new Set(['pectoraux']), new Set()).length).toBe(1);
  });
  test('equipment filter', () => {
    const idx = [view({ equipment: 'barre' }), view({ equipment: 'halteres' })];
    expect(applyFilters(idx, new Set(), new Set(['barre'])).length).toBe(1);
  });
  test('combined', () => {
    const idx = [view({ primaryMuscle: 'pectoraux', equipment: 'barre' }), view({ primaryMuscle: 'pectoraux', equipment: 'halteres' })];
    expect(applyFilters(idx, new Set(['pectoraux']), new Set(['barre'])).length).toBe(1);
  });
  test('Tous clears', () => {
    const idx = [view({}), view({})];
    expect(applyFilters(idx, new Set(), new Set()).length).toBe(2);
  });
});
