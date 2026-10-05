import { useMemo, useSyncExternalStore } from 'react';
import { getTableName } from 'drizzle-orm';
import { getLocales } from 'expo-localization';
import { addDatabaseChangeListener } from 'expo-sqlite';

import { db } from '@/db/client';
import { exercises, workouts, type Exercise } from '@/db/schema';
import { buildIndex, coerceCatalogLocale, type CatalogLocale } from '@/catalog/index';
import type { ExerciseView } from '@/catalog/types';
import { listCustomExercises, usageStats } from '@/db/repo/exercises';
import { useLocale } from '@/lib/locale';

/**
 * Device catalogue locale (H-011): the device language when it is one of the ten
 * catalogue languages (fr/en/es/it/tr/ru/zh/hi/pl/ko), else the app UI locale.
 * The UI strings stay FR/EN — only catalogue names/steps follow this locale.
 * (`useLocale()` re-renders with the UI language; the device locale itself never
 * changes at runtime.)
 */
export function useCatalogLocale(): CatalogLocale {
  const appLocale = useLocale();
  return useMemo(() => {
    let tag: string | null = null;
    try {
      tag = getLocales()?.[0]?.languageTag ?? getLocales()?.[0]?.languageCode ?? null;
    } catch {
      tag = null;
    }
    return coerceCatalogLocale(tag, appLocale);
  }, [appLocale]);
}

/**
 * One value read from a table, shared by every screen and kept between
 * mounts. It is read synchronously the first time, re-read when the table
 * changes (one read per burst of changes), and keeps its identity when the
 * new read is equal — so a screen that mounts or comes back gets the same
 * object and nothing downstream recomputes.
 */
function createTableStore<T>(tableName: string, read: () => T, same: (a: T, b: T) => boolean) {
  let current: { value: T } | null = null;
  let stale = true;
  let subscription: { remove: () => void } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const listeners = new Set<() => void>();

  const load = (): boolean => {
    const next = read();
    stale = false;
    if (current && same(current.value, next)) return false;
    current = { value: next };
    return true;
  };

  return {
    get(): T {
      if (stale || !current) load();
      return (current as { value: T }).value;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      subscription ??= addDatabaseChangeListener((event) => {
        if (event.tableName !== tableName || timer) return;
        // A transaction reports every row: read once, after the burst.
        timer = setTimeout(() => {
          timer = null;
          if (load()) listeners.forEach((l) => l());
        }, 0);
      });
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        subscription?.remove();
        subscription = null;
        if (timer) clearTimeout(timer);
        timer = null;
        // Nobody listens any more: the next reader checks the table again.
        stale = true;
      };
    },
  };
}

const customExercises = createTableStore<Exercise[]>(
  getTableName(exercises),
  () => {
    try {
      return listCustomExercises(db, { includeArchived: true }) as Exercise[];
    } catch {
      return [];
    }
  },
  (a, b) => a.length === b.length && JSON.stringify(a) === JSON.stringify(b),
);

type Usage = { frequency: Record<string, number>; recency: Record<string, number> };

function sameRecord(a: Record<string, number>, b: Record<string, number>): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k]);
}

const usage = createTableStore<Usage>(
  getTableName(workouts),
  () => {
    try {
      return usageStats(db);
    } catch {
      return { frequency: {}, recency: {} };
    }
  },
  (a, b) => sameRecord(a.frequency, b.frequency) && sameRecord(a.recency, b.recency),
);

let lastIndex: { rows: Exercise[]; locale: CatalogLocale; index: ExerciseView[] } | null = null;

/** The unified index for these rows and locale; rebuilt only when one of them changes. */
function indexFor(rows: Exercise[], locale: CatalogLocale): ExerciseView[] {
  if (lastIndex && lastIndex.rows === rows && lastIndex.locale === locale) return lastIndex.index;
  const index = buildIndex(rows, locale);
  lastIndex = { rows, locale, index };
  return index;
}

/**
 * Catalogue ∪ custom exercises. The index is shared by every caller and is
 * ready on the first render: the same array comes back until a custom
 * exercise changes, so lists built from it are not rebuilt on mount or focus.
 */
export function useExerciseIndex() {
  const locale = useCatalogLocale();
  const rows = useSyncExternalStore(customExercises.subscribe, customExercises.get);
  return useMemo(() => ({ index: indexFor(rows, locale), isReady: true }), [rows, locale]);
}

/** Usage of each exercise in completed workouts (Fréquents / Récents); same object until it changes. */
export function useUsageStats(): Usage {
  return useSyncExternalStore(usage.subscribe, usage.get);
}
