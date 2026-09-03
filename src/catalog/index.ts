// Catalogue access + the unified exercise index (catalogue ∪ custom) — spec 15.8.
// The catalogue is a static JSON import, loaded once and kept in memory.

import type { Exercise } from '@/db/schema';
import { normalize, search as rank, type RankOptions } from '@/domain/search';

import catalogJson from './catalog.json';
import type { Catalog, CatalogExercise, ExerciseView } from './types';

export const catalog = catalogJson as unknown as Catalog;

const byId = new Map<string, CatalogExercise>(catalog.exercises.map((e) => [e.id, e]));

export const getCatalogExercise = (id: string): CatalogExercise | undefined => byId.get(id);

export function catalogToView(e: CatalogExercise, locale: 'fr' | 'en' = 'fr'): ExerciseView {
  return {
    id: e.id,
    name: locale === 'en' ? e.en : e.fr,
    nameEn: e.en,
    measureType: e.t,
    primaryMuscle: e.m,
    secondaryMuscles: e.s,
    equipment: e.e,
    barKg: e.bar,
    isCustom: false,
    archived: false,
    media: e.media,
    q: e.q,
    qx: e.qx,
  };
}

export function customToView(e: Exercise): ExerciseView {
  return {
    id: e.id,
    name: e.name,
    nameEn: e.nameEn,
    measureType: e.measureType,
    primaryMuscle: e.primaryMuscle,
    secondaryMuscles: e.secondaryMuscles,
    equipment: e.equipment,
    barKg: e.barKg,
    isCustom: true,
    archived: e.archivedAt != null,
    media: e.mediaUri,
    q: [...new Set(normalize(`${e.name} ${e.nameEn ?? ''}`).split(' '))].join(' '),
    qx: [normalize(e.name), e.nameEn ? normalize(e.nameEn) : ''].filter(Boolean).join('|'),
  };
}

/**
 * Build the unified index. Custom exercises come first so that a custom
 * exercise ranks before a catalogue homonym at equal tier. Archived custom
 * exercises are excluded from the index but remain resolvable via
 * `resolveExercise` (history must keep its names).
 */
export function buildIndex(custom: Exercise[], locale: 'fr' | 'en' = 'fr'): ExerciseView[] {
  const customViews = custom.filter((e) => e.deletedAt == null && e.archivedAt == null).map(customToView);
  return [...customViews, ...catalog.exercises.map((e) => catalogToView(e, locale))];
}

export function searchIndex(index: ExerciseView[], query: string, opts: Omit<RankOptions, 'customIds'> = {}): ExerciseView[] {
  const customIds = new Set(index.filter((e) => e.isCustom).map((e) => e.id));
  return rank(index, query, { ...opts, customIds });
}

/** Resolve any exercise id (catalogue or custom, even archived) for display. */
export function resolveExercise(id: string, custom: Exercise[], locale: 'fr' | 'en' = 'fr'): ExerciseView | null {
  const c = byId.get(id);
  if (c) return catalogToView(c, locale);
  const u = custom.find((e) => e.id === id);
  return u ? customToView(u) : null;
}
