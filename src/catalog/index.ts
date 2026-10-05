// Catalogue access + the unified exercise index (catalogue ∪ custom) — spec 15.8.
// The catalogue is a static JSON import, loaded once and kept in memory.

import type { Exercise } from '@/db/schema';
import { normalize, search as rank, type RankOptions } from '@/domain/search';

import catalogJson from './catalog.json';
import type { Catalog, CatalogExercise, DatasetLocale, ExerciseView } from './types';
import { DATASET_LOCALES } from './types';

export const catalog = catalogJson as unknown as Catalog;

/** Every language the catalogue can display: UI locales fr/en + dataset locales (H-011). */
export type CatalogLocale = 'fr' | 'en' | DatasetLocale;

/**
 * Coerce a device language tag (expo-localization `languageCode`, e.g. "es",
 * "zh-Hans") to a catalogue locale; anything outside the ten languages falls
 * back to the app locale passed in (fr/en UI).
 */
export function coerceCatalogLocale(tag: string | null | undefined, fallback: 'fr' | 'en'): CatalogLocale {
  const code = (tag ?? '').toLowerCase().split(/[-_]/)[0];
  if (code === 'fr' || code === 'en') return code;
  if ((DATASET_LOCALES as readonly string[]).includes(code)) return code as DatasetLocale;
  return fallback;
}

/**
 * Localised exercise name (H-011 §4): the dataset name for es/it/tr/ru/zh/hi/pl/ko
 * when present, else en/fr as before. The dataset names are English-only today,
 * so those locales fall back to en/fr until the dataset ships translations.
 */
export function exerciseName(view: ExerciseView, locale: CatalogLocale): string {
  if (locale !== 'fr' && locale !== 'en') {
    const name = view.i18n.names[locale];
    if (name) return name;
    return view.nameEn ?? view.name;
  }
  return locale === 'en' ? (view.nameEn ?? view.name) : view.name;
}

/**
 * Localised instruction steps (H-011 §4): the dataset `instruction_steps` when
 * the device locale matches and the entry has them, else the FR/EN steps.
 */
export function localizedSteps(
  raw: CatalogExercise | undefined,
  locale: CatalogLocale,
  appLocale: 'fr' | 'en',
): string[] | null {
  if (raw && locale !== 'fr' && locale !== 'en') {
    const ds = raw.i18n.steps[locale];
    if (ds && ds.length > 0) return ds;
  }
  if (!raw?.steps) return null;
  const fb = raw.steps[appLocale] ?? raw.steps.fr;
  return fb.length > 0 ? fb : null;
}

const byId = new Map<string, CatalogExercise>(catalog.exercises.map((e) => [e.id, e]));

export const getCatalogExercise = (id: string): CatalogExercise | undefined => byId.get(id);

export function catalogToView(e: CatalogExercise, locale: CatalogLocale = 'fr'): ExerciseView {
  const base: ExerciseView = {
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
    i18n: e.i18n,
    q: e.q,
    qx: e.qx,
  };
  if (locale !== 'fr' && locale !== 'en') {
    const name = e.i18n.names[locale];
    if (name) base.name = name;
  }
  return base;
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
    i18n: { names: {}, steps: {} },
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
export function buildIndex(custom: Exercise[], locale: CatalogLocale = 'fr'): ExerciseView[] {
  const customViews = custom.filter((e) => e.deletedAt == null && e.archivedAt == null).map(customToView);
  return [...customViews, ...catalogViews(locale)];
}

const viewsByLocale = new Map<CatalogLocale, readonly ExerciseView[]>();

/**
 * The catalogue as views, built once per locale. The catalogue never changes
 * at runtime, so every index shares the same view objects: a list row keeps
 * its identity from one render to the next and memoised rows stay still.
 */
export function catalogViews(locale: CatalogLocale = 'fr'): readonly ExerciseView[] {
  let views = viewsByLocale.get(locale);
  if (!views) {
    views = catalog.exercises.map((e) => catalogToView(e, locale));
    viewsByLocale.set(locale, views);
  }
  return views;
}

export function searchIndex(index: ExerciseView[], query: string, opts: Omit<RankOptions, 'customIds'> = {}): ExerciseView[] {
  const customIds = new Set(index.filter((e) => e.isCustom).map((e) => e.id));
  return rank(index, query, { ...opts, customIds });
}

/** Resolve any exercise id (catalogue or custom, even archived) for display. */
export function resolveExercise(id: string, custom: Exercise[], locale: CatalogLocale = 'fr'): ExerciseView | null {
  const c = byId.get(id);
  if (c) return catalogToView(c, locale);
  const u = custom.find((e) => e.id === id);
  return u ? customToView(u) : null;
}
